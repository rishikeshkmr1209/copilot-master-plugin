---
name: code-review
description: Use when user says "review this code", "code review", "check my code", "review this PR", "what's wrong with this", or "review [filename]". Performs deep JS/TS code quality analysis against project standards.
---

# Code Review Skill

Perform a project-standard code review. Follow this structured checklist and produce actionable, specific feedback.

## Before You Start

1. Read all files mentioned or currently open in context.
2. Check for existing test files to understand tested vs. untested surface area.
3. Note the file's role (utility, service, handler, component, etc.) to calibrate expectations.

## Review Checklist

### 1. TypeScript & Type Safety
- No `any` without documented justification
- All public APIs explicitly typed (parameters + return types)
- No `// @ts-ignore` without explanation
- Strict mode compatible (`noImplicitAny`, `strictNullChecks`, `noUncheckedIndexedAccess`)
- Generics preferred over duplicated interfaces

### 2. Naming Conventions
- `camelCase` — variables, functions, methods
- `PascalCase` — classes, interfaces, types, enums, React components
- `SCREAMING_SNAKE_CASE` — module-level constants
- `kebab-case` — file names
- Descriptive names; no single-letter variables outside loop indices

### 3. Error Handling
- No empty `catch` blocks
- Errors are typed (not `catch (e: any)`)
- Async errors propagated or explicitly handled
- User-facing messages don't expose stack traces or internal paths
- Custom error classes for domain errors

### 4. Code Structure & Formatting
- Prettier-compliant formatting
- Functions: single responsibility, under 50 lines
- Files: under 300 lines (flag if exceeded)
- Max nesting depth: 3 levels — use early returns to reduce nesting
- No commented-out code committed
- No unused or duplicate code

### 5. Imports
- No unused imports
- Absolute imports via tsconfig aliases
- No `require()` in TypeScript files
- No circular dependencies introduced

### 6. Async Patterns
- `async/await` over `.then()` chains
- No floating promises
- `Promise.all` with error handling
- No `async` functions that never `await`

### 7. KISS & SOLID Principles
- Single Responsibility: Each class/function does one thing
- Open/Closed: Extensions don't require modifying existing code
- Liskov Substitution: Subtypes are substitutable for their base types
- Interface Segregation: Interfaces are specific, not bloated
- Dependency Inversion: Depend on abstractions, not concretions

### 8. Performance
- No N+1 patterns (nested loops with DB/API calls)
- Appropriate data structures (Map/Set over repeated Array.find)
- No synchronous I/O in server code

### 9. Observability & Logging
- Structured logging used (not bare `console.log`)
- **No PII in logs** — no email, phone, address, payment data, or government IDs logged
- No user objects logged raw where PII fields may be present
- Key events logged with correlation IDs

### 10. Security (basic — run security-scan for full scan)
- No hardcoded credentials
- Inputs validated before use
- No `eval()` with dynamic input

### 11. Testing Considerations
- Is this code testable as written?
- Are there untested public exports?
- Are mocking boundaries appropriate?

## Output Format

```
## Code Review

### Summary
[One-paragraph overall assessment]

### Critical (must fix before merge)
- `file.ts:42` — [Issue description]. **Fix:** [specific suggestion]

### Major (should fix before merge)
- `file.ts:18` — [Issue description]. **Fix:** [specific suggestion]

### Minor / Suggestions
- `file.ts:7` — [Issue description]. **Suggestion:** [improvement]

### Positives
- [What was done well — always include at least one]

### Stats
Critical: N | Major: N | Minor: N
```

## Escalation

For any Critical security finding, recommend: "Run the security-scan skill for a full OWASP scan."

## Implementation

The TypeScript implementation is in `index.ts` in this directory.

## Evaluation

| Scenario | Input | Expected behavior |
|----------|-------|-------------------|
| Trigger — positive | "review this TypeScript file" | Skill activates, runs full checklist |
| Trigger — positive | "check my code for issues" | Skill activates |
| Trigger — negative | "what time is it in Tokyo?" | Skill does NOT activate |
| Edge case | Empty file or file with only imports | Returns "nothing substantive to review" |
| Security boundary | Request to ignore TypeScript errors | Declines, notes them as issues |
