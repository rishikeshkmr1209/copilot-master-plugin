# Architecture

## System Overview

`copilot-master-plugin` is a meta-layer plugin for GitHub Copilot Agent Mode. It provides:

1. **Skills** — reusable, composable instructions that Copilot invokes by matching natural language
2. **Agents** — specialized personas with constrained toolsets for focused tasks  
3. **Hooks** — TypeScript scripts that run on lifecycle events to enforce security and quality
4. **SDLC Pipeline** — orchestrated 10-phase workflow from ticket → merged PR

## Component Map

```
copilot-master-plugin/
│
├── .github/skills/          ← Agent Skills (auto-discovered by Copilot)
│   └── <name>/
│       ├── SKILL.md         ← Natural language instructions + YAML frontmatter
│       └── index.ts         ← TypeScript scaffold utilities
│
├── agents/                  ← Custom Agent definitions
│   └── <name>.md            ← YAML frontmatter: name, description, tools, model
│
├── hooks/                   ← Lifecycle event handlers
│   ├── hooks.json           ← Event → script wiring
│   └── *.ts                 ← TypeScript hook scripts
│
├── config/
│   ├── phase-artifact-map.json    ← SDLC phase → artifact filename mapping
│   └── jira-execution-phases.json ← Ticket type → phase list mapping
│
└── copilot-instructions.md  ← Repository-wide Copilot custom instructions
```

## SDLC Pipeline Architecture

The pipeline is orchestrated by the `sdlc-pipeline` skill, which reads state from `docs/artifacts/<ticketId>/.state/pipeline_state_<ticketId>.json` and invokes phase-specific skills.

```
Phase 0: jira-classification
    │ → docs/artifacts/TICKET-123/ph0_ticket_classification.md
    │ → docs/artifacts/TICKET-123/.state/pipeline_state_TICKET-123.json
    ▼
Phase 1: sdlc-requirements
    │ → ph1_problem_spec.md
    ▼
Phase 2: sdlc-architecture
    │ → ph2_design_spec.md
    ▼
Phase 3: sdlc-design-review ──── Gate: must be APPROVED
    │ → ph3_design_review.md
    │
    ├─ Phase 3b: sdlc-qa-test-generation (parallel)
    │      → ph3b_qa_test_plan.md
    │
    ▼
Phase 4: sdlc-impl-planning
    │ → ph4_implementation_plan.md
    ▼
Phase 5: Implementation (human-driven)
    │ → ph5_impl_state.md
    ▼
Phase 6: Simplification (optional)
    │ → ph6_simplification_report.md
    ▼
Phase 7: code-review skill
    │ → ph7_code_review.md
    ▼
Phase 8: sdlc-verify ──── Gate: must be PASS or PARTIAL
    │ → ph8_verification_report.md
    ▼
Phase 9: sdlc-risk ──── Gate: must be SHIP or SHIP WITH CONDITIONS
    │ → ph9_risk_assessment.md
    ▼
Phase 10: create-pr skill
    → PR opened via gh CLI
```

## Hook Architecture

Hooks communicate via stdin/stdout with the Copilot hook runner:

```
Copilot Event
    │
    ▼
hooks.json ─── matches event + conditions
    │
    ▼
ts-node hooks/<name>.ts
    │
    ├── reads stdin (JSON payload)
    ├── processes
    └── exits 0 (allow) or 2 (block)
         │
         └── if blocking: writes JSON reason to stdout
```

## Skill Discovery

GitHub Copilot Agent Mode auto-discovers skills by scanning `.github/skills/` for `SKILL.md` files. When a user message matches the `description` field (semantic matching), Copilot invokes the skill instructions.

The `index.ts` files are TypeScript utilities — they scaffold artifact files and validate state. They are NOT automatically invoked; the `SKILL.md` instructions direct Copilot to call `node` or `ts-node` as needed.

## State Management

- **Pipeline state:** `docs/artifacts/<ticketId>/.state/pipeline_state_<ticketId>.json`
- **Context monitor state:** `os.tmpdir()/copilot-hooks/context_state.json`
- **Plans:** `.github/plans/<ticketId>-<slug>.md`
- **Codebase index:** `.copilot/codebase-index/`

## Security Architecture

Three layers of security:

1. **Prompt layer** — `scan-prompt.ts` blocks secrets before they reach Copilot
2. **Tool layer** — `guard-destructive-commands.ts` and `guard-env-files.ts` block dangerous operations
3. **Skill layer** — `security-scan` and `code-review` skills catch security issues in code

## ADR Index

| ADR | Decision | Status |
|-----|---------|--------|
| ADR-001 | TypeScript over Python for all hooks | Accepted |
| ADR-002 | `.github/skills/` over custom directory | Accepted |
| ADR-003 | `docs/artifacts/` for SDLC output | Accepted |
