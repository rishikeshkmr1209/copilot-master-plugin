# Migration Guide: Claude Code → GitHub Copilot Agent Mode

This guide covers migrating from a `claude-pdlc-orchestrator` / Claude Code setup to `copilot-master-plugin`.

## Mapping: Old → New

| Old (Claude Code) | New (Copilot Agent Mode) |
|-------------------|--------------------------|
| `.claude/` directory | Removed entirely |
| `CLAUDE.md` | `copilot-instructions.md` |
| `.claude/skills/` | `.github/skills/` |
| `SKILL.md` with Claude format | `SKILL.md` with Copilot frontmatter |
| `.mcp.json` at root | `.vscode/mcp.json` |
| `/plugin marketplace add` | `git clone` + `npm install` |
| `.claude/settings.json` | Removed — Copilot auto-discovers |
| Python hooks (`.py`) | TypeScript hooks (`.ts`) |
| `hooks/notify-bell.sh` | `hooks/notify-bell.ts` |
| Claude branding | GitHub Copilot branding |
| `claude-master-plugin/` | `copilot-master-plugin/` |
| `.claude/codebase-index/` | `.copilot/codebase-index/` |

## Step-by-Step Migration

### 1. Remove Claude artifacts

```bash
# Use trash, not rm -rf
trash .claude/
trash CLAUDE.md
```

### 2. Run setup

```bash
bash /path/to/copilot-master-plugin/scripts/setup-project.sh .
```

### 3. Migrate CLAUDE.md content

Open your old `CLAUDE.md` and the new `copilot-instructions.md`. 

Copy over:
- Project identity (service name, team, Jira prefix, stack)
- Project-specific behavioral rules NOT already in `copilot-instructions.md`
- Custom conventions for your team

Do NOT copy:
- Generic rules already present in `copilot-instructions.md` (they're duplicated)
- References to `.claude/` paths
- Claude-specific syntax or slash commands

### 4. Replace Python hooks

If your project had custom Python hooks, convert them to TypeScript following the patterns in `hooks/`:

| Python pattern | TypeScript equivalent |
|----------------|----------------------|
| `import sys; sys.exit(2)` | `process.exit(2)` |
| `sys.stdin.read()` | `for await (const chunk of process.stdin)` |
| `json.loads(data)` | `JSON.parse(data)` |
| `print(...)` | `console.log(...)` |
| `os.environ.get('VAR')` | `process.env['VAR']` |

### 5. Update `.gitignore`

Remove any `.claude/` entries. The setup script adds the correct Copilot-era ignores.

### 6. Update `hooks.json`

Old format:
```json
{ "event": "UserPromptSubmit", "command": "python3 ${CLAUDE_PLUGIN_ROOT}/hooks/scan-prompt.py" }
```

New format:
```json
{ "event": "UserPromptSubmit", "script": "hooks/scan-prompt.ts" }
```

### 7. Validate

```bash
npm run validate
```

## SDLC Artifact Compatibility

Existing SDLC artifacts under `docs/artifacts/<ticketId>/` are **fully compatible** — the file names and formats are unchanged:
- `ph1_problem_spec.md`, `ph2_design_spec.md`, etc.

State files move from `.claude/checkpoints/` to `docs/artifacts/<ticketId>/.state/`:
- Old: `.claude/checkpoints/pipeline_state_TICKET-123.json`
- New: `docs/artifacts/TICKET-123/.state/pipeline_state_TICKET-123.json`

## FAQ

**Q: Do I need to redo my existing SDLC artifacts?**
No. Phase artifact `.md` files are format-compatible.

**Q: Do my existing tests still work?**
Yes. No test code changes are required.

**Q: What about the Playwright MCP server?**
Move `.mcp.json` contents into `.vscode/mcp.json` under the `servers` key.

**Q: Does Copilot Agent Mode work offline?**
No. Copilot requires network access. Claude Code had some offline capability for file operations.
