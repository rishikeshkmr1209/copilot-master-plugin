---
name: sdlc-architecture
description: Use when user says "design architecture", "architect this", "technical design", "create design spec", "phase 2", or when sdlc-pipeline invokes after requirements. Produces ph2_design_spec.md with component designs, API contracts, and ADRs.
---

# SDLC Architecture — Phase 2

## Prime Directive

**Design everything, code nothing.** This phase produces a comprehensive technical design — no implementation code.

## Inputs

Read from `ph1_problem_spec.md`:
- `## Problem Statement`
- `## Functional Requirements`
- `## Non-Functional Requirements`
- `## Constraints`

## Design Artifacts

### Component Design
Assign COMP-### IDs to all components:
```
COMP-001: UserService
  Responsibilities: ...
  Interface: ...
  Dependencies: COMP-002
```

### API Contracts
For each API endpoint:
```
POST /api/v1/resource
  Request: { field: type }
  Response: { field: type }
  Errors: 400, 401, 404, 500
  Auth: Bearer JWT
```

### Data Models
```typescript
interface EntityName {
  id: string; // PK
  createdAt: Date;
  // fields...
}
```

### Architecture Decision Records (ADRs)
Each ADR must have **minimum 2 alternatives** considered:
```
## ADR-001: [Decision title]
Status: Accepted
Context: [Why this decision was needed]
Decision: [What was decided]
Alternatives considered:
  - Option A: [pros/cons]
  - Option B: [pros/cons]
Consequences: [What changes as a result]
```

## Output: `ph2_design_spec.md`

```markdown
# Design Spec — TICKET-123

## Architecture Overview
[High-level diagram in ASCII or Mermaid]

## Components
[COMP-### entries]

## API Contracts
[Endpoint definitions]

## Data Models
[TypeScript interfaces / DB schemas]

## Architecture Decision Records
[ADR-### entries, min 2 per major decision]

## Security Considerations
[Auth, data protection, PII handling]

## Infrastructure
[AWS services, Lambda config, CDK stacks]
```

## Refinement Mode

If `ph3_design_review.md` exists, read it and refine the design spec to address all review findings before returning.

## Implementation

Run via: `node index.ts --ticket=TICKET-123`

## Evaluation

| Scenario | Input | Expected behavior |
|----------|-------|-------------------|
| Normal flow | ph1 spec exists | Design spec produced with COMP IDs, ADRs |
| ADR required | Major tech decision | Min 2 alternatives compared |
| Refinement | Design review exists | Addresses all findings |
| Missing inputs | No ph1 spec | Asks user to run requirements phase first |
