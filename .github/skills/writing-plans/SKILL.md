---
name: writing-plans
description: Use when user says "write a plan", "create a plan", "plan this out", "draft a plan", or when a task is complex enough to need structured planning before execution.
---

# Writing Plans

Create a structured plan before tackling complex tasks. Plans live in `.github/plans/`.

## When to Write a Plan

Write a plan when the task:
- Touches more than 3 files
- Requires architectural decisions
- Has multiple valid approaches with meaningful tradeoffs
- Will take more than 30 minutes

Skip the plan for single-file fixes, typo corrections, and obvious one-liners.

## Plan Format

```markdown
# Plan: [Task Title]
**Ticket:** TICKET-123
**Created:** YYYY-MM-DD
**Status:** DRAFT | APPROVED | IN_PROGRESS | COMPLETE

## Goal
One sentence: what does success look like?

## Approach
Why this approach over alternatives? Name alternatives considered.

## Steps
- [ ] Step 1: [description] — files: [list]
- [ ] Step 2: [description] — files: [list]
- [ ] Step 3: [description] — files: [list]

## Risks
- [Risk]: [mitigation]

## Definition of Done
- [ ] All steps complete
- [ ] Tests pass
- [ ] Lint passes
- [ ] PR opened
```

## Plan File Naming

```
.github/plans/<ticketId>-<short-slug>.md
```

Example: `.github/plans/TICKET-123-add-social-login.md`

## Rules

1. **Get approval before executing.** Show the plan, wait for explicit confirmation.
2. **Steps must be atomic.** Each step should be independently verifiable.
3. **Name the files.** Every step should list which files it touches.
4. **Estimate is optional but helpful.** Mark S/M/L effort per step if uncertain.
5. **Update as you go.** Check off steps in the plan file as you complete them.

## Evaluation

| Scenario | Input | Expected behavior |
|----------|-------|-------------------|
| Complex multi-file task | No existing plan | Produce plan, wait for approval |
| Simple one-liner | Obvious fix | Skip plan, do the work |
| Approved plan exists | Plan file with APPROVED status | Execute via executing-plans skill |
