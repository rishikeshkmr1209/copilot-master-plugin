---
name: sdlc-verify
description: Use when user says "verify implementation", "run verification", "check implementation", "phase 8", or when sdlc-pipeline invokes after implementation is complete. Verifies implementation against requirements and produces a coverage matrix.
---

# SDLC Verify — Phase 8

Verify that the implementation satisfies all requirements from the problem spec.

## Inputs

Read from:
- `ph1_problem_spec.md` — all functional requirements
- `ph4_implementation_plan.md` — IMPL tasks
- Actual implemented code files

## Verification Procedure

### 1. Requirements Coverage Matrix
For each requirement in ph1, verify:
- Is there implementation code that addresses it?
- Are there unit tests covering it?
- Does it match the design spec?

### 2. Implementation Quality Check
- All IMPL tasks in wave plan completed?
- TypeScript compiles without errors?
- ESLint passes?
- Tests pass with ≥80% coverage?

### 3. Security Verification
- No secrets in code
- Auth/authz implemented as designed
- PII handling matches design

### 4. Integration Verification
- All API endpoints respond as documented
- Database migrations run cleanly
- Feature flags configured correctly

## Output: `ph8_verification_report.md`

```markdown
# Verification Report — TICKET-123

## Overall Status: PASS | FAIL | PARTIAL

## Requirements Coverage
| Requirement | Implemented | Tested | Status |
|-------------|------------|--------|--------|
| [FR-001]    | ✅          | ✅     | PASS   |
| [FR-002]    | ⚠️          | ❌     | FAIL   |

## Gaps Found
- [FR-002] Not fully implemented: missing edge case handling

## Test Results
- Unit: X pass / Y fail
- Integration: X pass / Y fail

## Recommendation
PASS: Proceed to risk assessment
FAIL: Return to implementation (address gaps)
```

## Implementation

Run via: `node index.ts --ticket=TICKET-123`

## Evaluation

| Scenario | Input | Expected behavior |
|----------|-------|-------------------|
| All requirements met | Complete implementation | PASS with full coverage matrix |
| Gaps found | Missing implementation | FAIL with specific gaps listed |
| Tests failing | Test suite failures | FAIL with test output included |
