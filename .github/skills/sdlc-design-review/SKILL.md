---
name: sdlc-design-review
description: Use when user says "review design", "design review", "evaluate architecture", "phase 3", or when sdlc-pipeline invokes after architecture phase. Quality gate to approve or reject the design spec before implementation.
---

# SDLC Design Review — Phase 3

Quality gate for the architecture design. Approve or reject before implementation begins.

## Review Dimensions

### Completeness
- [ ] All functional requirements from ph1 addressed in the design
- [ ] All NFRs addressed (performance, security, scalability)
- [ ] API contracts defined for all endpoints
- [ ] Data models complete with all fields typed
- [ ] Each ADR has minimum 2 alternatives compared

### Technical Quality
- [ ] No monolithic designs — proper separation of concerns
- [ ] Stateless services where possible
- [ ] Database access patterns defined (no N+1 risks)
- [ ] Error handling strategy defined at each boundary
- [ ] No tight coupling between components

### Security
- [ ] Auth/authz design explicitly described
- [ ] PII data flows mapped and protected
- [ ] Secrets management approach defined
- [ ] OWASP Top 10 risks addressed in design

### AWS / Infrastructure
- [ ] Lambda memory/timeout appropriate for expected load
- [ ] IAM roles follow least privilege
- [ ] No hardcoded region or account IDs in design
- [ ] CDK/SAM stack changes identified

## Output: `ph3_design_review.md`

```markdown
# Design Review — TICKET-123

## Decision: APPROVED | NEEDS REVISION

## Findings

### Blockers (must fix before proceeding)
- [COMP-001] Missing error handling in payment service boundary

### Concerns (should address)
- [ADR-001] Recommended alternative not sufficiently compared

### Suggestions (optional improvements)
- Consider event-driven approach for notification service

## Next Steps
[If APPROVED: Proceed to implementation planning]
[If NEEDS REVISION: Address blockers and resubmit]
```

## Implementation

Run via: `node index.ts --ticket=TICKET-123`

## Evaluation

| Scenario | Input | Expected behavior |
|----------|-------|-------------------|
| Good design | Complete, well-reasoned design | APPROVED with minor suggestions |
| Missing auth | No auth design | NEEDS REVISION with blocker |
| Incomplete ADRs | ADRs with 1 alternative | NEEDS REVISION |
| No ph2 | Design spec not found | Asks to run architecture phase first |
