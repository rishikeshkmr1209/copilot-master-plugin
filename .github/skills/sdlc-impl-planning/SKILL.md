---
name: sdlc-impl-planning
description: Use when user says "implementation plan", "plan the implementation", "phase 4", "create implementation plan", or when sdlc-pipeline invokes after design review approval. Produces ph4_implementation_plan.md with wave/dependency graph.
---

# SDLC Implementation Planning — Phase 4

Create a detailed, wave-organized implementation plan from the approved design spec.

## Inputs

Read from:
- `ph2_design_spec.md` — components, API contracts, data models
- `ph3_design_review.md` — must be APPROVED status

## Wave-Based Planning

Organize implementation into dependency-ordered waves. Each wave contains work that can proceed in parallel:

```
Wave 1 (Foundation): Database migrations, shared utilities, types
Wave 2 (Backend): Core business logic, services, repositories
Wave 3 (API): Route handlers, middleware, validators
Wave 4 (Frontend): UI components, state management
Wave 5 (Integration): End-to-end wiring, E2E tests
```

## Implementation Task Format

```markdown
### IMPL-001: [Task name]
Component: COMP-001
Wave: 1
Estimated effort: S (< 2h) | M (2-4h) | L (4-8h) | XL (> 1 day)
Dependencies: IMPL-000
Files to create/modify:
  - src/services/user-service.ts (CREATE)
  - src/repositories/user-repo.ts (CREATE)
Acceptance criteria:
  - Unit tests pass
  - Types are explicit, no 'any'
```

## Output: `ph4_implementation_plan.md`

```markdown
# Implementation Plan — TICKET-123

## Wave Overview
| Wave | Tasks | Effort | Can Parallel |
|------|-------|--------|-------------|

## Wave 1: Foundation
### IMPL-001: ...
...

## Testing Strategy
[Unit, integration, E2E plan]

## Rollout Plan
[Feature flags, staged rollout, rollback plan]
```

## Implementation

Run via: `node index.ts --ticket=TICKET-123`

## Evaluation

| Scenario | Input | Expected behavior |
|----------|-------|-------------------|
| Normal | Approved design spec | Wave plan with IMPL tasks produced |
| Large feature | Many components | Multiple waves with parallel work identified |
| No approval | ph3 NEEDS REVISION | Refuses to plan until design is approved |
