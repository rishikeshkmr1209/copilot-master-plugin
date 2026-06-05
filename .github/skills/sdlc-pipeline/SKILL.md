---
name: sdlc-pipeline
description: Use when user says "run sdlc pipeline", "start pipeline", "full feature workflow", "run the pipeline for ticket", "/sdlc", "run all phases", or "execute sdlc". Orchestrates the full SDLC pipeline from requirements through PR creation.
---

# SDLC Pipeline Orchestrator

Orchestrate the complete SDLC pipeline. This skill coordinates all phase skills end-to-end.

## Iron Laws

1. **Never inline phase logic** — delegate to the appropriate phase skill
2. **Every phase ends with STOP** — never auto-advance without approval (in `gates` mode)
3. **Run `date` immediately** after any phase skill returns to timestamp artifacts
4. **Never leave `tokens_used` null** in pipeline state
5. **Never write pipeline state from in-memory copy** — always re-read before writing
6. **Never reformat unchanged code** — targeted edits only

## Usage

```
sdlc-pipeline --ticket=TICKET-123 | --requirement="Your requirement text" [--mode=gates|auto] [--from=<phase>] [--waves] [--rebuild-index]
```

**Options:**
- `--ticket=TICKET-123` — Jira ticket ID
- `--requirement="Your requirement text"` — inline requirement text to bootstrap the pipeline without Jira
- `--mode=gates` — pause for approval after each phase (default)
- `--mode=auto` — run all phases without pausing
- `--from=<phase>` — resume from a specific phase number
- `--waves` — enable parallel wave execution in implementation phase
- `--rebuild-index` — rebuild codebase index before starting

## Phase Sequence

| Phase | Skill | Output |
|-------|-------|--------|
| 0 | jira-classification | `pipeline_state_<ticket>.json`, `artifact-digest.md` |
| 1 | sdlc-requirements | `ph1_problem_spec.md` |
| 2 | sdlc-architecture | `ph2_design_spec.md` |
| 3 | sdlc-design-review | `ph3_design_review.md` |
| 3b | sdlc-qa-test-generation | `ph3b_qa_test_plan.md` |
| 4 | sdlc-impl-planning | `ph4_implementation_plan.md` |
| 5 | Implementation | Code changes |
| 6 | sdlc-simplify | Code cleanup |
| 7 | code-review | Review report |
| 8 | sdlc-verify | `ph8_verification_report.md` |
| 9 | sdlc-risk | `ph9_risk_assessment.md` |
| 10 | create-pr | Pull request |

## Artifact Paths

All artifacts at: `$PROJECT_ROOT/docs/artifacts/<ticketId>/`
State files at: `$PROJECT_ROOT/docs/artifacts/<ticketId>/.state/`

## Gates Mode Flow

```
Phase N runs → artifact written → checkpoint saved → STOP for approval
User approves → Phase N+1 starts
```

## Resume from Checkpoint

If a pipeline was interrupted, resume with:
```
sdlc-pipeline --ticket=TICKET-123 --from=4
```

## Implementation

Run via: `node index.ts --ticket=<ID>`

## Evaluation

| Scenario | Input | Expected behavior |
|----------|-------|-------------------|
| Full run | `--ticket=TICKET-123 --mode=auto` | All phases run in sequence |
| Gates mode | `--ticket=TICKET-123 --mode=gates` | Pauses after each phase |
| Resume | `--ticket=TICKET-123 --from=4` | Starts at phase 4 |
| Requirement only | `--requirement="Build a dark mode toggle for the app"` | Creates a local synthetic ticket and starts the pipeline |
| No ticket | `sdlc-pipeline` without ticket | Prompts for Jira ticket ID or requirement text |
