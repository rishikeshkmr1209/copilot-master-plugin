# Changelog

All notable changes to `copilot-master-plugin` are documented here.

Format: `## [version] — YYYY-MM-DD`

---

## [2.1.1] — 2026-06-05

### Added
- Complete migration from `claude-pdlc-orchestrator` to GitHub Copilot Agent Mode
- 17 Agent Skills in `.github/skills/` with YAML frontmatter + TypeScript `index.ts`
- 6 Custom Agents in `agents/` with tool constraints and specialized instructions
- 7 TypeScript hooks replacing all Python and Bash hooks
- `copilot-instructions.md` replacing `CLAUDE.md`
- `.vscode/mcp.json` for Playwright MCP server
- `scripts/validate-skills.ts` — validates all SKILL.md files
- `scripts/setup-project.sh` — project initialization script
- Full documentation: README, ONBOARDING, MIGRATION, HOOKS, STANDARDS, ARCHITECTURE, SECURITY-REVIEW, WIKI
- Skill and agent templates in `templates/`

### Changed
- All hooks converted from Python/Bash to TypeScript
- Hook runner format updated (no interpreter prefix in `hooks.json`)
- Project root discovery uses Node.js `path.dirname()` loop (was Python3)
- Codebase index path: `.copilot/codebase-index/` (was `.claude/codebase-index/`)
- State files: `docs/artifacts/<id>/.state/` (was `.claude/checkpoints/`)

### Removed
- `.claude/` directory and all contents
- `CLAUDE.md`
- All `.py` hook files
- `notify-bell.sh`
- `.mcp.json` at project root (moved to `.vscode/mcp.json`)
- Claude-specific slash command references

### Security
- `scan-prompt.ts` ports all 60+ regex patterns from `scan-prompt.py`
- Shannon entropy detection ported exactly
- Luhn credit card validation ported exactly
- Cross-platform notification (macOS + Linux + terminal bell fallback)

---

## [2.0.0] — 2025-11-01

Initial release of `claude-pdlc-orchestrator` (predecessor project).

- SDLC pipeline with 10 phases
- 7 Python hooks
- Claude Code skills format
- CLAUDE.md master context file
