---
name: systematic-debugging
description: Use when user says "debug this", "investigate this bug", "root cause analysis", "why is this failing", or "help me debug". Runs a 4-phase root cause investigation.
---

# Systematic Debugging

Investigate bugs with a disciplined 4-phase process. Never skip phases.

## Iron Laws

1. **Reproduce before diagnosing.** If you can't reproduce it, you can't fix it.
2. **One change at a time.** Multiple simultaneous changes make causation impossible to determine.
3. **Evidence over intuition.** Don't trust gut feelings — confirm with data.
4. **Fix the root cause, not the symptom.** A workaround that masks the root cause is a debt bomb.

## Phase 1: Reproduce

Establish a reliable reproduction:
- What exact steps reproduce the bug?
- Does it reproduce locally? In CI? In production only?
- Is it deterministic or intermittent?
- What environment variables, feature flags, or data states are required?

Create the minimal reproduction case. The smallest code path that demonstrates the failure.

## Phase 2: Locate

Narrow the fault to a specific component, function, or line:
- Binary search the call stack — which layer first observes the wrong value?
- Read the error message literally — what file and line does it reference?
- Check git log for recent changes to the affected area
- Grep for related symbols across the codebase

Tools: `Grep`, `Read`, `Glob`, `git log`, `git blame`

## Phase 3: Understand

Before writing any fix, fully understand why the bug exists:
- What invariant is being violated?
- What was the original author's intent?
- Is this a logic error, a type error, a race condition, or a missing guard?
- Are there similar patterns elsewhere that are also broken?
- Could this bug exist in other call sites?

## Phase 4: Fix and Verify

Write the minimum change that addresses the root cause:
- Does it fix the reproduction case?
- Does the existing test suite still pass?
- Write a regression test that would have caught this originally
- Check for similar bugs at related call sites

## Output Format

```markdown
## Bug Report: [short title]

### Reproduction
[Steps to reproduce]

### Root Cause
[Exact file:line and explanation of why the bug occurs]

### Fix
[Description of the change and why it addresses the root cause]

### Verification
[How to confirm the fix works]

### Regression Test
[Test case that would catch this if re-introduced]
```

## Evaluation

| Scenario | Input | Expected behavior |
|----------|-------|-------------------|
| Clear stack trace | Error with line number | Locate in phase 2, explain in phase 3 |
| Intermittent failure | No consistent reproduction | Focus phase 1 on isolating conditions |
| Systemic bug | Pattern across many files | Identify all affected call sites |
