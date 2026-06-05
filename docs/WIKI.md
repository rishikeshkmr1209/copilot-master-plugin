# Wiki — Extended Reference

## Skill Invocation Phrases

Natural language phrases that activate each skill:

| Skill | Trigger Phrases |
|-------|----------------|
| `sdlc-pipeline` | "start pipeline", "run SDLC", "full pipeline for TICKET-X" |
| `jira-classification` | "classify ticket", "phase 0", "initialize pipeline" |
| `sdlc-requirements` | "elicit requirements", "phase 1", "write problem spec" |
| `sdlc-architecture` | "design this", "architecture for", "phase 2" |
| `sdlc-design-review` | "review design", "phase 3", "design review" |
| `sdlc-qa-test-generation` | "generate test plan", "QA tests", "phase 3b" |
| `sdlc-impl-planning` | "implementation plan", "plan the implementation", "phase 4" |
| `sdlc-verify` | "verify implementation", "phase 8", "check implementation" |
| `sdlc-risk` | "risk assessment", "phase 9", "ship or no-ship" |
| `sdlc-checkpoint` | "save checkpoint", "where are we", "show pipeline state" |
| `code-review` | "code review", "review this file", "review my changes" |
| `security-scan` | "security scan", "security audit", "check for vulnerabilities" |
| `generate-tests` | "generate tests", "write tests for", "add test coverage" |
| `create-pr` | "create PR", "open PR", "submit for review" |
| `systematic-debugging` | "debug this", "root cause", "why is this failing" |
| `finishing-a-development-branch` | "finish branch", "prepare for PR", "pre-PR checklist" |
| `writing-plans` | "write a plan", "plan this out", "draft a plan" |
| `executing-plans` | "execute the plan", "run the plan", "implement the plan" |
| `session-learnings` | "save learnings", "remember this", "update instructions" |
| `build-codebase-index` | "build codebase index", "index the codebase", "refresh the index" |

## SDLC Phase Artifact Quick Reference

| Phase | Artifact | Status Values |
|-------|---------|--------------|
| 0 | `ph0_ticket_classification.md` | (informational) |
| 1 | `ph1_problem_spec.md` | COMPLETE / NEEDS REVISION |
| 2 | `ph2_design_spec.md` | COMPLETE / NEEDS REVISION |
| 3 | `ph3_design_review.md` | APPROVED / NEEDS REVISION |
| 3b | `ph3b_qa_test_plan.md` | COMPLETE |
| 4 | `ph4_implementation_plan.md` | COMPLETE |
| 8 | `ph8_verification_report.md` | PASS / FAIL / PARTIAL |
| 9 | `ph9_risk_assessment.md` | SHIP / NO-SHIP / SHIP WITH CONDITIONS |
| 10 | `ph10_pr_description.md` | (output only) |

## Custom Agent Quick Reference

### When to use which agent

| Scenario | Agent |
|---------|-------|
| Review a PR before merging | `code-reviewer` |
| Check for security vulnerabilities | `security-auditor` |
| Write tests for a new module | `test-engineer` |
| Create, update, or merge a PR | `pr-manager` |
| Evaluate a design before building | `architect` |
| Fix a broken CI pipeline | `devops-engineer` |

### Invoke via Copilot Chat

```
@code-reviewer Please review src/services/payment-service.ts
@security-auditor Run a full security audit on the auth module
@test-engineer Generate Jest tests for src/utils/validators.ts
@pr-manager Create a PR for the current branch
@architect Review the design spec at docs/artifacts/TICKET-123/ph2_design_spec.md
@devops-engineer The deploy workflow is failing — investigate
```

## Troubleshooting

### "Skill not found" or skill doesn't activate

1. Verify `SKILL.md` exists in `.github/skills/<name>/SKILL.md`
2. Check YAML frontmatter is valid (no tabs, correct indentation)
3. Ensure the `description` field contains phrases the user is likely to say
4. Restart VS Code / reload Copilot extension

### Hook blocked a legitimate prompt

The `scan-prompt.ts` hook uses entropy detection that can false-positive on:
- Long base64-encoded strings (UUIDs, encoded images)
- Cryptographic test vectors in code snippets
- Random-looking tokens in example code

Workarounds:
- Set `PROMPT_SCANNER_MODE=audit` temporarily to diagnose
- Add a specific allowlist pattern if the false positive is systematic

### Pipeline state is corrupt

```bash
# Inspect the state file
cat docs/artifacts/TICKET-123/.state/pipeline_state_TICKET-123.json

# Reset to a known phase
node .github/skills/sdlc-checkpoint/index.ts --ticket=TICKET-123 init
```

### ESLint hook not running

1. Verify ESLint is in `node_modules/.bin/eslint` (run `npm install`)
2. The hook walks up to find `.eslintrc.*` — ensure ESLint is configured in the project root
3. Check `hooks/hooks.json` has the `PostToolUse` entry for `eslint-on-save.ts`

## Glossary

| Term | Definition |
|------|-----------|
| Skill | A `.github/skills/<name>/SKILL.md` file that Copilot uses as instructions |
| Agent | A custom Copilot persona defined in `agents/<name>.md` |
| Hook | A TypeScript script invoked by Copilot lifecycle events |
| Pipeline | The 10-phase SDLC workflow orchestrated by `sdlc-pipeline` |
| Wave | A group of implementation tasks that can proceed in parallel |
| Gates mode | Pipeline variant that requires explicit approval at each phase |
| Artifact | A phase-output `.md` file stored under `docs/artifacts/<ticketId>/` |
| State file | `pipeline_state_<ticketId>.json` tracking pipeline progress |
