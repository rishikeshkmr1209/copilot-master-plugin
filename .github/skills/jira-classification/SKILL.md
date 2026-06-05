---
name: jira-classification
description: Use when user says "classify ticket", "start pipeline", "phase 0", "initialize pipeline", or provides a Jira ticket ID to begin the SDLC process. Classifies ticket type and initializes pipeline state.
---

# Jira Classification — Phase 0

Classify the ticket type and initialize the SDLC pipeline. This is always the first phase.

## Inputs

The user provides a Jira ticket ID and description:
```
Ticket: TICKET-123
Title: Add social login with Google OAuth
Type: Story
Description: ...
```

## Ticket Type Classification

Map the ticket to one of these types to determine which phases to run:

| Type | Criteria | Phases |
|------|---------|--------|
| Hotfix | Production incident, urgent fix | 1, 8, 9, 10 |
| Bug | Defect, incorrect behavior | 1, 2, 4, 5, 7, 8, 10 |
| Spike | Research, proof of concept | 1, 2, output is findings doc |
| Small Feature | ≤ 3 files, clear scope | 1, 2, 3, 4, 5, 7, 8, 9, 10 |
| Large Feature | > 3 files, complex scope | All phases 0–10 |
| Refactor | No behavior change | 1, 4, 5, 6, 7, 8, 10 |

Phase numbers map to:
- 0: Classification (this phase)
- 1: Requirements
- 2: Architecture/Design
- 3: Design Review
- 3b: QA Test Plan
- 4: Implementation Planning
- 5: Implementation
- 6: Simplification
- 7: Code Review
- 8: Verification
- 9: Risk Assessment
- 10: PR Creation

## Quality Gates

Before proceeding, verify:
- Ticket ID matches format: `[A-Z]+-\d+`
- Ticket has a title
- Ticket has enough context to classify

If context is insufficient, ask clarifying questions before proceeding.

## Output: `ph0_ticket_classification.md`

```markdown
# Ticket Classification — TICKET-123

## Ticket Details
- **ID:** TICKET-123
- **Title:** Add social login with Google OAuth
- **Type:** Large Feature
- **Priority:** High

## Phases to Run
0 → 1 → 2 → 3 → 3b → 4 → 5 → 6 → 7 → 8 → 9 → 10

## Classification Rationale
Large Feature because: touches 8+ files, new OAuth integration, new database table required.

## Pipeline Initialized
State file: docs/artifacts/TICKET-123/.state/pipeline_state_TICKET-123.json
```

## Evaluation

| Scenario | Input | Expected behavior |
|----------|-------|-------------------|
| Clear story ticket | Title + description | Classify, list phases, initialize state |
| Hotfix ticket | Production incident | Classify as Hotfix, abbreviated phases |
| Ambiguous ticket | Minimal description | Ask clarifying questions |
| Invalid ticket ID | No Jira format | Reject, explain naming requirement |
