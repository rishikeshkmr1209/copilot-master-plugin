---
name: finishing-a-development-branch
description: Use when user says "finish branch", "prepare for PR", "pre-PR checklist", "branch is ready", or "wrap up this feature". Runs quality gates before PR creation.
---

# Finishing a Development Branch

Run every quality gate before opening a pull request. Don't skip steps.

## Pre-Flight Checklist

Work through each item in order. Stop and fix before continuing if any item fails.

### 1. Test Baseline

```bash
npm test -- --coverage
```

- All tests pass?
- Coverage ≥80% on business logic files?
- No skipped tests that were previously passing?

### 2. TypeScript Compilation

```bash
npx tsc --noEmit
```

- Zero type errors?
- No `@ts-ignore` or `@ts-expect-error` without comment explaining why?

### 3. Lint

```bash
npm run lint
```

- Zero ESLint errors?
- Auto-fixable warnings resolved?

### 4. Security Check

Run `security-scan` skill on all modified files:
- No secrets or credentials committed?
- No new `console.log` with sensitive data?
- Dependencies not downgraded to vulnerable versions?

### 5. Code Review Self-Check

Run `code-review` skill on all modified files:
- No `any` types without justification?
- Error handling covers failure cases?
- No obvious performance issues?

### 6. Branch Hygiene

```bash
git log main..HEAD --oneline
git diff main --stat
```

- Commits are atomic and well-named?
- No debug commits ("WIP", "fix fix fix", "asdf")?
- Branch is up to date with main? (`git fetch && git merge main`)

### 7. Documentation

- API changes reflected in Postman collection?
- New feature flags documented in PR?
- `CHANGELOG.md` updated if this is a user-visible change?

### 8. Jira

- Ticket ID in branch name?
- Ticket status updated to "In Review"?

## When All Gates Pass

Invoke `create-pr` skill to open the PR.

## Output

```markdown
## Branch Readiness: TICKET-123

### Tests: ✅ PASS — 94 pass, 0 fail, 82% coverage
### TypeScript: ✅ PASS — 0 errors
### Lint: ✅ PASS — 0 errors
### Security: ✅ PASS — no findings
### Code Review: ⚠️ 1 warning — line 47 uses `any`
### Branch Hygiene: ✅ PASS
### Documentation: ✅ PASS

### Verdict: READY FOR PR (address warning first)
```

## Evaluation

| Scenario | Input | Expected behavior |
|----------|-------|-------------------|
| Clean branch | All gates pass | READY FOR PR, invoke create-pr |
| Test failures | Tests failing | BLOCKED — list failing tests |
| Lint errors | ESLint errors | BLOCKED — list errors with file:line |
| Missing Jira ID | Branch not named correctly | BLOCKED — explain naming convention |
