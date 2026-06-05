#!/usr/bin/env ts-node
/**
 * Context Monitor Hook — Copilot Agent Mode PostToolUse Hook
 *
 * Monitors context window consumption by parsing the session transcript.
 * Emits warnings when context usage exceeds configured thresholds.
 *
 * Thresholds:
 *   65%: WARN     — consider compressing artifacts or delegating to subagents
 *   75%: CRITICAL — compress immediately or risk output quality degradation
 *
 * Hook contract:
 *   - Receives JSON on stdin
 *   - Exits 0 always (monitoring only, never blocks)
 *   - Prints warnings to stderr
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

const WARN_THRESHOLD = parseFloat(process.env['CONTEXT_WARN_PCT'] ?? '65');
const CRITICAL_THRESHOLD = parseFloat(process.env['CONTEXT_CRITICAL_PCT'] ?? '75');
const CHECK_INTERVAL = parseInt(process.env['CONTEXT_CHECK_INTERVAL'] ?? '5', 10);
const MAX_CONTEXT_TOKENS = parseInt(process.env['CONTEXT_WINDOW_SIZE'] ?? '200000', 10);
const MAX_TRANSCRIPT_SIZE = 50 * 1024 * 1024;

const STATE_DIR = path.join(os.tmpdir(), 'copilot-hooks');
const STATE_FILE = path.join(STATE_DIR, '.context-monitor-state.json');

interface State {
  call_count: number;
  last_session: string | null;
}

interface UsageEntry {
  input_tokens: number;
  output_tokens: number;
  cache_read_input_tokens?: number;
  cache_creation_input_tokens?: number;
}

function loadState(): State {
  try {
    return JSON.parse(fs.readFileSync(STATE_FILE, 'utf8')) as State;
  } catch {
    return { call_count: 0, last_session: null };
  }
}

function saveState(state: State): void {
  try {
    fs.mkdirSync(STATE_DIR, { recursive: true });
    fs.writeFileSync(STATE_FILE, JSON.stringify(state));
  } catch {
    // non-critical
  }
}

function estimateContextUsage(transcriptPath: string): number | null {
  if (!transcriptPath || !fs.existsSync(transcriptPath)) return null;

  let fileSize: number;
  try {
    fileSize = fs.statSync(transcriptPath).size;
    if (fileSize > MAX_TRANSCRIPT_SIZE) return null;
  } catch {
    return null;
  }

  let lastUsage: UsageEntry | null = null;

  try {
    const fd = fs.openSync(transcriptPath, 'r');
    const readSize = Math.min(fileSize, 65536);
    const offset = Math.max(0, fileSize - readSize);
    const buf = Buffer.alloc(readSize);
    fs.readSync(fd, buf, 0, readSize, offset);
    fs.closeSync(fd);

    const lines = buf.toString('utf8').split('\n');
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      try {
        const entry = JSON.parse(trimmed) as Record<string, unknown>;
        const usage =
          (entry['usage'] as UsageEntry | undefined) ??
          ((entry['message'] as Record<string, unknown> | undefined)?.['usage'] as UsageEntry | undefined);
        if (usage && typeof usage === 'object' && 'input_tokens' in usage) {
          lastUsage = usage;
        }
      } catch {
        // ignore malformed lines
      }
    }
  } catch {
    return null;
  }

  if (!lastUsage) return null;

  const totalUsed =
    (lastUsage.input_tokens ?? 0) +
    (lastUsage.cache_read_input_tokens ?? 0) +
    (lastUsage.cache_creation_input_tokens ?? 0);

  if (totalUsed === 0) return null;
  return Math.min((totalUsed / MAX_CONTEXT_TOKENS) * 100, 100);
}

async function main(): Promise<void> {
  let raw = '';
  for await (const chunk of process.stdin) raw += chunk;

  let hookInput: Record<string, unknown>;
  try {
    hookInput = JSON.parse(raw) as Record<string, unknown>;
  } catch {
    process.exit(0);
  }

  const sessionId = typeof hookInput['session_id'] === 'string' ? hookInput['session_id'] : '';
  const transcriptPath = typeof hookInput['transcript_path'] === 'string' ? hookInput['transcript_path'] : '';

  const state = loadState();

  if (state.last_session !== sessionId) {
    state.call_count = 0;
    state.last_session = sessionId;
  }

  state.call_count += 1;

  if (state.call_count % CHECK_INTERVAL !== 0) {
    saveState(state);
    process.exit(0);
  }

  saveState(state);

  const pct = estimateContextUsage(transcriptPath);
  if (pct === null) process.exit(0);

  if (pct >= CRITICAL_THRESHOLD) {
    process.stderr.write(
      `CONTEXT CRITICAL (${pct.toFixed(0)}%): Context window is ${pct.toFixed(0)}% consumed. ` +
      `Quality degradation is likely. Consider:\n` +
      `  - Delegate remaining work to subagents\n` +
      `  - Compress artifact-digest.md and re-read instead of full artifacts\n` +
      `  - Save checkpoint and resume in a fresh session\n`
    );
  } else if (pct >= WARN_THRESHOLD) {
    process.stderr.write(
      `CONTEXT WARNING (${pct.toFixed(0)}%): Context window is ${pct.toFixed(0)}% consumed. ` +
      `Consider compressing artifacts or delegating to subagents.\n`
    );
  }

  process.exit(0);
}

main().catch(() => process.exit(0));
