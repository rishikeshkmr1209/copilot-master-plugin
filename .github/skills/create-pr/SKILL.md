---
name: create-pr
description: Use when user says "create a PR", "open a pull request", "make a PR", "submit a pull request", "create pull request", or "open PR". Manages the full GitHub PR lifecycle using the gh CLI.
---

# Create PR Skill

Create a well-formed GitHub pull request following project standards.

## Pre-flight Checklist

Before creating the PR, verify:

- [ ] Current branch is NOT `main` or `master`
- [ ] All changes are committed
- [ ] Branch is pushed to remote
- [ ] A Jira ticket ID exists for this change
- [ ] Tests pass (`npm test`)
- [ ] TypeScript compiles (`npx tsc --noEmit`)
- [ ] ESLint passes (`npx eslint .`)

## Required: Jira Ticket ID

**Never create a PR without a Jira ticket ID.** Ask the user if not provided.

PR title format: `<TICKET-ID>: Short description` (e.g., `TICKET-1234: Add user authentication`)

## Git Log Analysis

Before writing the PR description, read:
1. `git log main..HEAD --oneline` — all commits on this branch
2. `git diff main...HEAD` — all changes relative to main

## PR Description Template

```markdown
## Summary
- [bullet: what changed and why]
- [bullet: key technical decisions]

## Changes
- `file.ts` — [what changed]
- `other-file.ts` — [what changed]

## Test Plan
- [ ] Unit tests pass: `npm test`
- [ ] TypeScript compiles: `npx tsc --noEmit`
- [ ] ESLint passes: `npx eslint .`
- [ ] Manual testing steps: [describe]

## Jira
[TICKET-ID](https://your-jira.atlassian.net/browse/TICKET-ID)

---
🤖 Generated with GitHub Copilot Agent Mode
```

## gh CLI Command

```bash
gh pr create \
  --title "TICKET-1234: Short description" \
  --body "$(cat <<'EOF'
## Summary
...
EOF
)" \
  --base main \
  --draft
```

## Implementation

Run via: `node index.ts`

## Evaluation

| Scenario | Input | Expected behavior |
|----------|-------|-------------------|
| No ticket | "create PR" without Jira ID | Asks for Jira ticket ID before proceeding |
| On main | Branch is main | Refuses, asks to switch branches |
| Clean branch | All checks pass | PR created with proper description |
| Failing tests | npm test fails | Warns user before creating PR |
