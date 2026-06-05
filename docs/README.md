# Copilot Master Plugin

A comprehensive GitHub Copilot Agent Mode plugin providing SDLC automation, security scanning, code review, and developer workflow skills for TypeScript/Node.js projects on AWS.

## What This Provides

### 17 Agent Skills (`.github/skills/`)

| Skill | Phase | Description |
|-------|-------|-------------|
| `sdlc-pipeline` | Orchestrator | Full SDLC pipeline orchestration (10 phases) |
| `jira-classification` | Phase 0 | Classify ticket type, initialize pipeline state |
| `sdlc-requirements` | Phase 1 | Requirements elicitation → `ph1_problem_spec.md` |
| `sdlc-architecture` | Phase 2 | Component design, API contracts, ADRs → `ph2_design_spec.md` |
| `sdlc-design-review` | Phase 3 | Design review gate → `ph3_design_review.md` |
| `sdlc-qa-test-generation` | Phase 3b | QA test plan → `ph3b_qa_test_plan.md` |
| `sdlc-impl-planning` | Phase 4 | Wave-based impl plan → `ph4_implementation_plan.md` |
| `sdlc-verify` | Phase 8 | Requirements coverage verification |
| `sdlc-risk` | Phase 9 | Adversarial risk analysis, ship/no-ship |
| `sdlc-checkpoint` | State | Pipeline state management and resumption |
| `code-review` | Quality | 11-point code quality analysis |
| `security-scan` | Security | OWASP Top 10 + AWS security review |
| `generate-tests` | Testing | Jest unit tests + Playwright E2E generation |
| `create-pr` | Delivery | Pre-flight checked PR creation via `gh` CLI |
| `systematic-debugging` | Debug | 4-phase root cause investigation |
| `finishing-a-development-branch` | Quality | Pre-PR quality gate checklist |
| `writing-plans` | Planning | Structured plan creation in `.github/plans/` |
| `executing-plans` | Planning | Step-by-step plan execution |
| `session-learnings` | Meta | Capture session patterns into `copilot-instructions.md` |
| `build-codebase-index` | Exploration | Build `.copilot/codebase-index/` for fast navigation |

### 6 Custom Agents (`agents/`)

| Agent | Role |
|-------|------|
| `code-reviewer` | Deep TypeScript/JS code quality analysis (read-only) |
| `security-auditor` | OWASP + AWS security review (read-only) |
| `test-engineer` | Jest + Playwright test generation |
| `pr-manager` | Full PR lifecycle via `gh` CLI |
| `architect` | Architecture reviews + ADRs (read-only) |
| `devops-engineer` | GitHub Actions + CDK/SAM infrastructure |

### 7 Hooks (`hooks/`)

| Hook | Event | Purpose |
|------|-------|---------|
| `scan-prompt.ts` | UserPromptSubmit | Block prompts with secrets/PII/credentials |
| `guard-destructive-commands.ts` | PreToolUse | Block `rm -rf` on critical paths, mkfs, dd |
| `guard-env-files.ts` | PreToolUse | Block access to `.env` files |
| `eslint-on-save.ts` | PostToolUse | Auto-fix ESLint on file writes |
| `context-monitor.ts` | PostToolUse | Warn at 65%/75% context usage |
| `notify-bell.ts` | Stop | Audio notification on session end |
| `session-learnings-check.ts` | Stop | Nudge to save session learnings |

## Quick Start

### 1. Install

```bash
git clone https://github.com/your-org/copilot-master-plugin.git
cd copilot-master-plugin
npm install
```

### 2. Initialize a project

```bash
bash scripts/setup-project.sh /path/to/your/project
```

### 3. Validate skills

```bash
npm run validate
```

### 4. Start using in VS Code

Open VS Code with the GitHub Copilot extension. Skills auto-discover from `.github/skills/`.

In Copilot Chat, use natural language:
- "Start SDLC pipeline for TICKET-123"
- "Run code review on src/services/user-service.ts"
- "Debug this test failure"
- "Prepare this branch for PR"

## Requirements

- Node.js 20+
- GitHub Copilot subscription (Business or Enterprise for Agent Mode)
- VS Code with GitHub Copilot extension
- `gh` CLI (for PR management skills)
- AWS CLI (optional, for AWS-related skills)

## Project Structure

```
copilot-master-plugin/
├── .github/
│   ├── skills/           # 17 Agent Skills
│   │   └── <name>/
│   │       ├── SKILL.md  # Skill definition + instructions
│   │       └── index.ts  # TypeScript implementation
│   └── plans/            # Generated plan files (gitignored)
├── agents/               # 6 Custom Agent definitions
├── hooks/                # 7 TypeScript lifecycle hooks
│   └── hooks.json        # Hook wiring
├── config/
│   ├── phase-artifact-map.json
│   └── jira-execution-phases.json
├── scripts/
│   ├── setup-project.sh
│   └── validate-skills.ts
├── docs/                 # Documentation
├── templates/            # Skill and agent templates
├── copilot-instructions.md
├── package.json
└── tsconfig.json
```

## Documentation

- [ONBOARDING.md](ONBOARDING.md) — Get started in 15 minutes
- [MIGRATION.md](MIGRATION.md) — Migrate from Claude Code
- [HOOKS.md](HOOKS.md) — Hook system reference
- [STANDARDS.md](STANDARDS.md) — TypeScript/JS coding standards
- [ARCHITECTURE.md](ARCHITECTURE.md) — System design and decisions
- [SECURITY-REVIEW.md](SECURITY-REVIEW.md) — Security practices
- [WIKI.md](WIKI.md) — Extended reference

## Contributing

See [CONTRIBUTING.md](../CONTRIBUTING.md).
