---
name: sdlc-requirements
description: Use when user says "requirements phase", "analyze requirements", "write requirements", "phase 1", "problem spec", "what are the requirements", or when sdlc-pipeline invokes. Produces ph1_problem_spec.md from Jira ticket or inline description.
---

# SDLC Requirements — Phase 1

## Prime Directive

**Ask 10 questions before writing 1 requirement.** Never write a problem spec without completing the interrogation phase first.

## Interrogation Rules (max 2 rounds)

Before writing any requirements, ask the user these questions (adapt to context):

1. What is the core user problem being solved? (not the technical solution)
2. Who are the primary users? What are their jobs-to-be-done?
3. What does success look like? How will we measure it?
4. What are the explicit non-goals? What are we NOT building?
5. What are the constraints (time, budget, tech, compliance)?
6. What integrations or dependencies does this touch?
7. What is the failure mode? What happens when this breaks?
8. What data flows in and out? Any PII or sensitive data?
9. Are there regulatory/compliance requirements?
10. What existing systems does this replace or extend?

## Output: `ph1_problem_spec.md`

```markdown
# Problem Spec — TICKET-123

## Problem Statement
[Clear description of the problem, not the solution]

## Users & Context
[Who is affected and how they currently work]

## Functional Requirements
[FR-001] ...
[FR-002] ...

## Non-Functional Requirements
[NFR-001] Performance: ...
[NFR-002] Security: ...

## Non-Goals
- [What we explicitly are NOT building]

## Constraints
- [Technical, regulatory, time constraints]

## Success Criteria
- [Measurable outcomes]

## Open Questions
- [Unresolved items for stakeholder input]
```

## Quality Gates

Before finalizing the spec:
- [ ] At least 5 functional requirements documented
- [ ] Non-goals explicitly stated
- [ ] Success criteria are measurable
- [ ] All open questions listed
- [ ] No technical implementation details in requirements
- [ ] Acceptance criteria for each requirement

## Implementation

Run via: `node index.ts --ticket=TICKET-123`

## Evaluation

| Scenario | Input | Expected behavior |
|----------|-------|-------------------|
| Normal flow | Jira ticket provided | Interrogation, then spec written |
| Ambiguous request | Vague feature request | Asks all 10 questions before writing |
| Complete spec | All info provided | Writes spec directly without re-asking |
| Missing ticket | No Jira ID | Asks for ticket before proceeding |
