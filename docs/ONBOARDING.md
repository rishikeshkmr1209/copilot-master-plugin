# Onboarding Guide

Get copilot-master-plugin working in your project in 15 minutes.

## Prerequisites

- VS Code with [GitHub Copilot](https://marketplace.visualstudio.com/items?itemName=GitHub.copilot) extension
- GitHub Copilot Business or Enterprise subscription (Agent Mode requires Business+)
- Node.js 20+
- `gh` CLI: `brew install gh` or [install guide](https://cli.github.com/)

## Step 1: Install the Plugin

```bash
git clone https://github.com/your-org/copilot-master-plugin.git
cd copilot-master-plugin
npm install
```

## Step 2: Initialize Your Project

Run the setup script from the plugin directory, pointing to your project:

```bash
bash scripts/setup-project.sh /path/to/your/project
```

This creates:
- `copilot-instructions.md` — fill in your project identity
- `docs/artifacts/` — SDLC artifact output directory
- `.github/plans/` — plan file storage
- `.vscode/mcp.json` — Playwright MCP server
- Updates `.gitignore`

## Step 3: Fill In Project Identity

Open `copilot-instructions.md` in your project and fill in:

```markdown
## Project Identity

- **Service:** my-api
- **Team:** Platform Team
- **Jira Project:** PLAT
- **Stack:** TypeScript, Node.js 20, Express, PostgreSQL
- **AWS Region:** Loaded from env — do NOT hardcode
```

## Step 4: Validate

```bash
npm run validate
```

Expected output: `17 passed, 0 failed`

## Step 5: Open in VS Code

Open your project (not the plugin directory) in VS Code:

```bash
code /path/to/your/project
```

Open Copilot Chat (`Ctrl+Shift+I` / `Cmd+Shift+I`). Make sure Agent Mode is selected.

## Step 6: Test a Skill

Try a simple skill to confirm it's working:

```
@copilot Can you run a code review on src/index.ts?
```

Copilot should invoke the `code-review` skill and produce a structured report.

## Step 7: Start Your First SDLC Pipeline

```
@copilot I have ticket PLAT-456: Add rate limiting to the API. Can you start the SDLC pipeline?
```

Copilot will:
1. Classify the ticket (Phase 0)
2. Begin requirements elicitation (Phase 1)
3. Ask clarifying questions from the 10-question interrogation list

## Common First-Time Issues

### Skills not activating
- Verify `.github/skills/` is in the root of the open workspace, not a subdirectory
- Check the `SKILL.md` frontmatter `description` field matches natural language phrases
- Restart VS Code after adding new skills

### Hooks not running
- Hooks require a hook runner configured — check your VS Code extension settings
- Verify `hooks/hooks.json` is valid JSON: `node -e "require('./hooks/hooks.json')"`

### Playwright MCP not connecting
- Run: `npx @playwright/mcp@latest` manually to verify installation
- Check `.vscode/mcp.json` is in the workspace root

## Next Steps

- Read [HOOKS.md](HOOKS.md) to understand the security hooks
- Read [STANDARDS.md](STANDARDS.md) for TypeScript conventions enforced by the plugin
- Set up the codebase index: `@copilot build the codebase index`
