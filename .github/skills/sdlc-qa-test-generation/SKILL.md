---
name: sdlc-qa-test-generation
description: Use when user says "generate QA tests", "create test plan", "qa test generation", "phase 3b", or when sdlc-pipeline invokes alongside design review. Generates ph3b_qa_test_plan.md and optionally creates Jira test issues.
---

# SDLC QA Test Generation — Phase 3b

Generate a comprehensive QA test plan from the problem spec and design spec.

## Inputs

Read from:
- `ph1_problem_spec.md` — functional requirements, success criteria
- `ph2_design_spec.md` — API contracts, components, data models

## Test Categories

### Functional Tests
For each functional requirement in ph1:
- Happy path scenario
- Error/rejection scenarios
- Boundary conditions

### API Tests
For each endpoint in ph2:
- Valid request → expected response
- Invalid auth → 401
- Validation failure → 400 with error details
- Not found → 404
- Internal error → 500 (without leaking internals)

### Integration Tests
- Component interaction boundaries
- Database read/write cycles
- External service mocks and contract tests

### Security Tests
- Auth bypass attempts
- Injection attempts on all user inputs
- PII handling verification
- Rate limiting / DDoS protection

### Performance Tests
- Load test at expected peak traffic
- Response time SLA verification
- Memory leak detection for Lambda functions

## Output: `ph3b_qa_test_plan.md`

```markdown
# QA Test Plan — TICKET-123

## Test Coverage Matrix
| Requirement | Test Cases | Automated | Manual |
|-------------|-----------|-----------|--------|
| [FR-001]    | TC-001..003| Yes       | No     |

## Test Cases

### TC-001: [Test name]
Type: Unit | Integration | E2E | Security | Performance
Given: [preconditions]
When: [action]
Then: [expected outcome]
Priority: Critical | High | Medium | Low
Automated: Yes | No
```

## Jira Integration (optional)

If `--create-jira` flag set, create Jira Test issues linked to the ticket.

## Implementation

Run via: `node index.ts --ticket=TICKET-123`

## Evaluation

| Scenario | Input | Expected behavior |
|----------|-------|-------------------|
| Normal flow | ph1 + ph2 exist | Full test plan generated |
| API-heavy design | Many endpoints in ph2 | API tests for all endpoints |
| Security-sensitive | PII in data model | Security test cases included |
| Missing inputs | No ph1/ph2 | Asks to run prior phases first |
