---
name: executing-plans
description: Use when user says "execute the plan", "run the plan", "start the plan", "implement the plan", or "continue the plan". Executes steps from a .github/plans/ file.
---

# Executing Plans

Execute an approved plan from `.github/plans/` step by step. Never skip ahead.

## Pre-Execution Check

Before starting:
1. Read the plan file — verify status is APPROVED (not DRAFT)
2. Run the test suite — record baseline pass/fail counts
3. Confirm which step to start from (default: first unchecked step)

## Execution Rules

1. **One step at a time.** Complete each step fully before moving to the next.
2. **Test after every file change.** Don't batch changes across steps without testing.
3. **Update the plan file.** Check off `- [ ]` to `- [x]` as each step completes.
4. **Stop on failure.** If a step fails, stop and report — don't continue to the next step.
5. **Report progress.** After each step, state what was done and what's next.

## Execution Loop

For each unchecked step:
1. Read the step description and file list
2. Make the changes
3. Run tests — if failing, stop and report
4. Run lint — if errors, fix before continuing
5. Check off the step in the plan file
6. Report: "Step N complete. Next: Step N+1"

## Plan Completion

When all steps are checked off:
1. Run full test suite and lint one final time
2. Update plan status from IN_PROGRESS to COMPLETE
3. Offer to invoke `finishing-a-development-branch` or `create-pr`

## Handling Blocked Steps

If a step cannot be completed as written:
- Stop immediately
- Explain the blocker clearly
- Propose a plan amendment
- Wait for user to update and re-approve the plan before continuing

## Output Format

```
Executing plan: TICKET-123-add-social-login.md
Status: IN_PROGRESS (step 2 of 5)

▶ Step 2: Add OAuth provider config — files: [src/auth/providers.ts]
  ✅ Changes applied
  ✅ Tests pass (47 pass, 0 fail)
  ✅ Lint clean
  ✅ Step 2 marked complete

Next: Step 3 — Add callback route handler
```

## Evaluation

| Scenario | Input | Expected behavior |
|----------|-------|-------------------|
| Normal execution | Approved plan | Steps run in order, each verified |
| Step fails | Test failure | Stop, report failure, don't continue |
| Plan is DRAFT | Not yet approved | Refuse, ask user to approve first |
| Blocker found | Step impossible as written | Stop, explain, propose amendment |
