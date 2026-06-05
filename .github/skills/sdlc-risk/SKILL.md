---
name: sdlc-risk
description: Use when user says "risk assessment", "assess risk", "phase 9", "ship or no-ship", or when sdlc-pipeline invokes after verification passes. Produces adversarial risk analysis with ship/no-ship recommendation.
---

# SDLC Risk Assessment — Phase 9

Produce an adversarial risk analysis before shipping. Challenge every assumption.

## Inputs

Read from:
- `ph1_problem_spec.md` — requirements and constraints
- `ph2_design_spec.md` — architecture, API contracts, data models
- `ph8_verification_report.md` — must be PASS or PARTIAL status

## Risk Analysis Framework

### 1. Security Risks
Adversarially probe each surface:
- Authentication bypass paths
- Authorization privilege escalation
- Injection vectors (SQL, command, LDAP, template)
- Data exposure (logging PII, error messages leaking internals)
- Dependency vulnerabilities (check npm audit output)

### 2. Operational Risks
- What breaks if this fails at 3am?
- Database migration rollback feasibility
- Feature flag kill switch tested?
- Dependent services — are they resilient to our failure?
- Alert/monitor coverage: is oncall paged on the right signals?

### 3. Data Risks
- Schema changes — backward compatible with running instances?
- PII introduced — consent flow in place?
- Data loss scenarios — are writes idempotent?
- Volume estimates — can the database handle projected load?

### 4. Business Continuity
- Revenue-impacting path affected?
- Can this be rolled back within SLA?
- Customer-visible error messages appropriate?
- Support runbook updated?

## Risk Severity Levels

| Severity | Definition | Ship Blocker |
|----------|-----------|--------------|
| CRITICAL | Likely exploit / data loss / outage | Yes |
| HIGH     | Exploitable but requires effort | Yes |
| MEDIUM   | Degraded experience, recoverable | No (with mitigation) |
| LOW      | Cosmetic or theoretical | No |

## Output: `ph9_risk_assessment.md`

```markdown
# Risk Assessment — TICKET-123

## Recommendation: SHIP | NO-SHIP | SHIP WITH CONDITIONS

## Risk Summary
| Risk | Severity | Likelihood | Mitigation | Residual |
|------|----------|-----------|-----------|---------|
| SQL injection in search endpoint | HIGH | Low | Parameterized queries | LOW |

## Security Risks
[Detailed findings]

## Operational Risks
[Detailed findings]

## Data Risks
[Detailed findings]

## Conditions (if SHIP WITH CONDITIONS)
- [ ] Condition 1
- [ ] Condition 2

## Sign-off Required
- [ ] Security team reviewed HIGH+ risks
- [ ] Oncall briefed on rollback procedure
```

## Evaluation

| Scenario | Input | Expected behavior |
|----------|-------|-------------------|
| Clean implementation | No HIGH/CRITICAL risks | SHIP recommendation |
| Unmitigated HIGH risk | Security gap found | NO-SHIP with specific gap |
| Mitigable risks | MEDIUM risks with clear fixes | SHIP WITH CONDITIONS |
| Verification failed | ph8 FAIL status | Refuses to assess |
