# Contributing

## Adding a New Skill

1. Create a directory: `.github/skills/<skill-name>/`
2. Create `SKILL.md` — use `templates/skill-template/SKILL.md` as your starting point
3. Create `index.ts` — use `templates/skill-template/index.ts` as your starting point
4. Run `npm run validate` — must pass before opening a PR

### SKILL.md requirements

- YAML frontmatter with `name` (must match directory name) and `description`
- `## Evaluation` section with at least 3 test scenarios
- Trigger phrases in `description` that a developer would naturally say
- Output format documented with example

### index.ts requirements

- No `any` types
- At least one `export` statement
- `--ticket=` argument handling if it produces SDLC artifacts
- Creates output under `docs/artifacts/<ticketId>/` only (never other paths)

## Adding a New Agent

1. Create `agents/<name>.md` — use `templates/agent-template.md` as your starting point
2. YAML frontmatter: `name`, `description`, `tools`, `model: inherit`
3. Tools list must be minimal — request only what the agent genuinely needs

## Modifying Hooks

Hooks are security-critical. Any change to `hooks/scan-prompt.ts` or `guard-*.ts` requires:
1. Describe the threat being addressed or false positive being fixed
2. Add a test case to the PR description demonstrating the change
3. Ensure exit codes remain correct: `0` = allow, `2` = block

## PR Requirements

- Branch name: `TICKET-NNN-short-description`
- PR title: `TICKET-NNN: Short description`
- PR body must include Jira ticket link
- `npm run validate` passing
- `npm test` passing
- No new `any` types without justification

## Local Development

```bash
npm install
npm run validate    # validate all skills
npm test           # run Jest tests
npm run lint       # run ESLint
npm run build      # compile TypeScript
```
