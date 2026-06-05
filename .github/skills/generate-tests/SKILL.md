---
name: generate-tests
description: Use when user says "write tests", "generate tests", "add unit tests", "create test file", "test this function", "TDD", "add coverage", or "write playwright tests". Generates Jest unit tests and Playwright E2E tests for JS/TS code.
---

# Generate Tests Skill

Generate comprehensive Jest unit tests and Playwright E2E tests for JavaScript/TypeScript code.

## TDD Iron Law

**NEVER generate passing tests against unwritten code.** If production code doesn't exist yet, write failing tests first (Mode B).

## Two Modes

### Mode A — Test-After (existing code)
1. Read the source file to understand the API surface
2. Identify all exported functions, classes, and edge cases
3. Generate tests using the AAA (Arrange, Act, Assert) pattern
4. Mock external dependencies at appropriate boundaries
5. Target ≥80% branch coverage on business logic

### Mode B — TDD/Test-First
1. Read the requirements/spec
2. Generate failing tests that describe intended behavior
3. Stub the implementation file with `throw new Error('not implemented')`
4. Tests should fail when run — that's the point

## Jest Unit Test Template

```typescript
import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';
import { functionUnderTest } from '../src/module';

describe('FunctionName', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should [expected behavior] when [condition]', () => {
    // Arrange
    const input = /* ... */;

    // Act
    const result = functionUnderTest(input);

    // Assert
    expect(result).toEqual(/* expected */);
  });

  it('should throw [error] when [invalid condition]', () => {
    expect(() => functionUnderTest(invalidInput)).toThrow(ExpectedError);
  });
});
```

## Playwright E2E Test Template

```typescript
import { test, expect, Page } from '@playwright/test';

test.describe('Feature Name', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/feature-url');
  });

  test('should [user story]', async ({ page }) => {
    // Act
    await page.getByRole('button', { name: 'Submit' }).click();

    // Assert
    await expect(page.getByText('Success')).toBeVisible();
  });
});
```

## Mocking Strategy

- Mock at the module boundary (HTTP clients, DB, external services)
- Use `jest.mock()` for CommonJS; `vi.mock()` for Vitest
- Prefer dependency injection over `jest.spyOn` for complex dependencies
- Never mock the code under test itself

## Coverage Targets

- Business logic: ≥80% branch coverage
- Happy path: always tested
- Error paths: all thrown errors tested
- Edge cases: empty inputs, null values, boundary conditions

## Implementation

Run via: `node index.ts <source-file-path>`

## Evaluation

| Scenario | Input | Expected behavior |
|----------|-------|-------------------|
| Mode A | "write tests for userService.ts" | Jest tests generated, all exports covered |
| Mode B | "TDD — write tests for a payment validator" | Failing tests generated first |
| E2E request | "write playwright tests for checkout flow" | Page Object Model pattern used |
| No implementation | Generates tests for function that doesn't exist | Writes failing tests (TDD mode) |
