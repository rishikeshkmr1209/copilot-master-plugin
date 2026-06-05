# Hooks Reference

The hook system runs TypeScript scripts in response to Copilot lifecycle events. All hooks are in `hooks/` and wired via `hooks/hooks.json`.

## Hook Events

| Event | When it fires | Exit code contract |
|-------|--------------|-------------------|
| `UserPromptSubmit` | Before Copilot processes a user message | `0` = allow, `2` = block |
| `PreToolUse` | Before a tool call executes | `0` = allow, `2` = block |
| `PostToolUse` | After a tool call completes | `0` = continue, ignored otherwise |
| `Stop` | When a Copilot session ends | Any — informational only |
| `Notification` | On Copilot notifications | Any — informational only |

## Hook Input

Each hook receives a JSON payload on stdin:

```json
{
  "hook_event_name": "UserPromptSubmit",
  "prompt": "the user's message text",
  "tool_name": "Write",
  "tool_input": { "file_path": "...", "content": "..." }
}
```

## Hook Output

To block (exit code 2), write a JSON message to stdout:
```json
{ "decision": "block", "reason": "Prompt contains AWS secret key" }
```

To allow (exit code 0), exit without writing to stdout, or write:
```json
{ "decision": "allow" }
```

## Hook Reference

### `scan-prompt.ts` — Prompt Security Scanner

**Event:** `UserPromptSubmit`
**Purpose:** Block prompts containing API keys, credentials, PII, or suspicious patterns before they reach Copilot.

**Configuration via environment variables:**
- `PROMPT_SCANNER_MODE=standard` (default) — block HIGH/CRITICAL findings
- `PROMPT_SCANNER_MODE=strict` — block MEDIUM+ findings
- `PROMPT_SCANNER_MODE=audit` — log all findings, never block

**Pattern categories detected:**
- AWS: access keys (`AKIA...`), secret keys, session tokens
- Azure: connection strings, storage keys, SAS tokens
- GCP: service account keys, OAuth tokens
- GitHub/GitLab: personal access tokens, deploy keys
- Stripe, Slack, Twilio, Sendgrid, JWT
- Database: PostgreSQL, MySQL, MongoDB connection strings with passwords
- Credit cards: Luhn-validated card numbers
- High-entropy strings: Shannon entropy > 4.5 bits/char in 20+ char strings
- Natural language: "my password is...", "API key is..."

---

### `guard-destructive-commands.ts` — Destructive Command Guard

**Event:** `PreToolUse` (Bash only)
**Purpose:** Block commands that could cause irreversible damage.

**Blocked patterns:**
- `rm -rf` on critical paths (`/`, `~`, `$HOME`, `/etc`, `/usr`, `/var`, `/tmp`, `/boot`)
- `mkfs.*` — filesystem formatting
- `dd if=... of=/dev/...` — raw disk writes
- `diskutil eraseDisk` — macOS disk erase
- `chmod -R 777 /` — recursive world-write on root
- Fork bombs: `:(){ :|:& };:`
- Database truncation: `DROP DATABASE`, `TRUNCATE` on production indicators
- `shred`, `wipefs` on block devices

---

### `guard-env-files.ts` — Environment File Guard

**Event:** `PreToolUse` (Read, Edit, Write, Bash, Glob)
**Purpose:** Prevent reading or modifying `.env` files that might contain secrets.

**Blocked:** Any file matching `.env` pattern (`.env`, `.env.production`, `.env.staging`, etc.)

**Allowed:** `.env.example`, `.env.sample`, `.env.template` — these are safe committed templates.

---

### `eslint-on-save.ts` — ESLint Auto-Fix

**Event:** `PostToolUse` (Write, Edit)
**Purpose:** Run ESLint `--fix` on TypeScript/JavaScript files immediately after they're written.

**Behavior:**
1. Checks if the written file is `.ts`, `.tsx`, `.js`, or `.jsx`
2. Walks up the directory tree to find the ESLint binary
3. Runs `eslint --fix` — auto-fixes what it can
4. Reports remaining errors to stderr

**Does not block** — only informational output.

---

### `context-monitor.ts` — Context Usage Monitor

**Event:** `PostToolUse`
**Purpose:** Warn when Copilot context usage approaches limits.

**Configuration:**
- `CONTEXT_WARN_PCT=65` — first warning threshold
- `CONTEXT_CRITICAL_PCT=75` — critical warning threshold
- `CONTEXT_CHECK_INTERVAL=5` — check every N tool calls

**State stored at:** `os.tmpdir()/copilot-hooks/context_state.json`

---

### `notify-bell.ts` — Session End Notification

**Event:** `Stop`
**Purpose:** Play an audio notification when a Copilot session ends.

**Cross-platform:**
- macOS: `afplay /System/Library/Sounds/Glass.aiff`
- Linux: `paplay` (PulseAudio) or `aplay` (ALSA)
- Fallback: terminal bell (`\u0007`)

---

### `session-learnings-check.ts` — Session Learnings Nudge

**Event:** `Stop`
**Purpose:** Scan the transcript for correction signals and nudge the user to update `copilot-instructions.md`.

**Signal categories detected:**
- Repeated corrections ("don't do that", "I said...")
- Escalation phrases ("I already told you", "again,...")
- Workflow reminders ("remember to always...", "you need to...")
- Tool corrections ("use X instead of Y")

**Output:** Prints a reminder message to stdout if signals detected above threshold.
