---
name: sdlc-checkpoint
description: Use when user says "save checkpoint", "checkpoint pipeline", "resume pipeline", "where are we in the pipeline", or "show pipeline state". Manages SDLC pipeline state persistence and resumption.
---

# SDLC Checkpoint — Pipeline State Management

Save, inspect, and resume SDLC pipeline state across sessions.

## Inputs

Read from:
- `pipeline_state_<ticketId>.json` in `state_base_path`
- Any existing phase artifact `.md` files

## Operations

### Save Checkpoint

Persist current pipeline progress to `pipeline_state_<ticketId>.json`:

```json
{
  "ticketId": "TICKET-123",
  "currentPhase": 4,
  "completedPhases": [0, 1, 2, 3],
  "gatesMode": false,
  "lastUpdated": "2026-01-01T00:00:00Z",
  "artifacts": {
    "ph0": "ph0_ticket_classification.md",
    "ph1": "ph1_problem_spec.md",
    "ph2": "ph2_design_spec.md",
    "ph3": "ph3_design_review.md"
  }
}
```

### Inspect Checkpoint

Show current pipeline status:
- Which phases are complete
- Which artifacts exist on disk
- What phase is active
- Any blocking issues

### Resume Pipeline

Load state and continue from last checkpoint:
- Validate all expected artifacts exist
- Re-read last completed phase artifact for context
- Invoke the next phase skill

## State File Location

All state files live at `state_base_path` from `config/phase-artifact-map.json`.
Never create state files outside this path.

## Phase → Artifact Map

| Phase | State Key | Artifact |
|-------|-----------|---------|
| 0 | ph0 | ph0_ticket_classification.md |
| 1 | ph1 | ph1_problem_spec.md |
| 2 | ph2 | ph2_design_spec.md |
| 3 | ph3 | ph3_design_review.md |
| 3b | ph3b | ph3b_qa_test_plan.md |
| 4 | ph4 | ph4_implementation_plan.md |
| 5 | ph5 | ph5_impl_state.md |
| 6 | ph6 | ph6_simplification_report.md |
| 7 | ph7 | ph7_code_review.md |
| 8 | ph8 | ph8_verification_report.md |
| 9 | ph9 | ph9_risk_assessment.md |
| 10 | ph10 | ph10_pr_description.md |

## Evaluation

| Scenario | Input | Expected behavior |
|----------|-------|-------------------|
| Fresh pipeline | No state file | Create new state at phase 0 |
| Mid-pipeline resume | State at phase 4 | Resume from phase 4, show completed |
| Missing artifact | State says ph2 done but file absent | Warn and offer to re-run phase 2 |
