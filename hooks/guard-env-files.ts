#!/usr/bin/env ts-node
/**
 * .env File Guard — Copilot Agent Mode PreToolUse Hook
 *
 * Prevents Copilot from reading, writing, editing, or executing commands
 * that access .env files. These files contain secrets and should never
 * be read by the agent.
 *
 * Covers: Read, Edit, Write, Bash, Glob tools.
 *
 * Exit codes:
 *   0 — allow
 *   2 — block (stdout fed back to Copilot as context)
 */

import * as path from 'path';

const ENV_FILE_RE = /(?:^|\/)\.env(?:\.[a-zA-Z0-9_.-]+)?$/;
const ENV_IN_CMD_RE = /(?:^|\s|=|'|"|<|>|\||\(|`)(?:[^\s'"<>|&;()`]*\/)?\.env(?:\.[a-zA-Z0-9_.-]+)?(?:\s|$|'|"|<|>|[|;]|&|\)|`)/;

const READ_COMMANDS = [
  /\bcat\b/, /\bless\b/, /\bmore\b/, /\bhead\b/, /\btail\b/,
  /\bbat\b/, /\bnl\b/, /\bod\b/, /\bxxd\b/, /\bstrings\b/,
  /\bsed\b/, /\bawk\b/, /\bperl\b/, /\bsource\b/, /\.\s/,
  /\bgrep\b/, /\begrep\b/, /\bfgrep\b/, /\brg\b/, /\bag\b/,
  /\bsort\b/, /\buniq\b/, /\bwc\b/, /\bcut\b/,
  /\bcp\b/, /\bmv\b/, /\brsync\b/,
  /\bvi\b/, /\bvim\b/, /\bnvim\b/, /\bnano\b/, /\bemacs\b/,
  /\bpython3?\b/, /\bnode\b/, /\bruby\b/,
  /\bexport\b/, /\benv\b/, /\bxargs\b/, /\btee\b/,
  /\bjq\b/, /\byq\b/, /\bcurl\b/, /\bscp\b/, /\bsftp\b/,
  /\bdocker\b/, /\bpodman\b/, /\bkubectl\b/,
];

const REDIRECT_PATTERNS = [
  /\(\s*[^\s]*\/)?\.env(?:\.(?:local|prod|production|dev|development|test|staging))?$/,
  /<\s*(?:[^\s]*\/)?\.env/,
  /\.env\s*\|/,
  /\$\(.*\.env.*\)/,
  /`[^`]*\.env[^`]*`/,
];

function isEnvFilepath(filePath: string): boolean {
  if (!filePath) return false;
  const base = path.basename(filePath.replace(/\/$/, ''));
  if (/\.env\.(?:example|sample|template)$/i.test(base)) return false;
  return ENV_FILE_RE.test('/' + base);
}

function blockAccess(reason: string, tool: string, detail = ''): void {
  let msg = `BLOCKED by .env File Guard\nReason : ${reason}\nTool   : ${tool}\n`;
  if (detail) msg += `Detail : ${JSON.stringify(detail)}\n`;
  msg += `\n.env files contain secrets and must not be accessed by Copilot.\n` +
    `If you need environment variable values, ask the user to provide\n` +
    `specific (non-secret) values, or read .env.example instead.`;
  process.stdout.write(msg + '\n');
  process.exit(2);
}

function checkFileTool(toolName: string, toolInput: Record<string, unknown>): void {
  const filePath = typeof toolInput['file_path'] === 'string' ? toolInput['file_path'] : '';
  if (isEnvFilepath(filePath)) {
    blockAccess(`direct ${toolName} of .env file`, toolName, filePath);
  }
}

function checkBash(toolInput: Record<string, unknown>): void {
  const command = typeof toolInput['command'] === 'string' ? toolInput['command'] : '';
  if (!command) return;

  const hasEnvRef = ENV_IN_CMD_RE.test(command) ||
    /\.env(?:\.[a-zA-Z0-9_.-]+)?(?:\s|$|'|"|;|&|\|)/.test(command);
  if (!hasEnvRef) return;

  const stripped = command.trim();
  if (stripped.startsWith('#')) return;
  if (/^\s*git\s+(?:commit|log|tag|show|shortlog|whatchanged)\b/.test(stripped)) return;

  // Check command substitution
  if (/\$\([^)]*\.env(?:\.[a-zA-Z0-9_.-]+)?[^)]*\)/.test(command)) {
    blockAccess('command substitution accessing .env file', 'Bash', command);
  }
  if (/`[^`]*\.env(?:\.[a-zA-Z0-9_.-]+)?[^`]*`/.test(command)) {
    blockAccess('backtick substitution accessing .env file', 'Bash', command);
  }

  // Check redirections/pipes
  if (/<\s*(?:[^\s]*\/)?\.env/.test(command) || /\.env\s*\|/.test(command)) {
    blockAccess('shell redirect/pipe accessing .env file', 'Bash', command);
  }

  // Allow echo/printf with .env in string
  if (/^\s*(?:echo|printf)\s+['"].*\.env.*['"]\s*$/.test(command)) return;

  // Allow ls/stat/test (existence check, not content read)
  if (/^\s*(?:ls|stat|test)\b/.test(stripped)) return;

  // Allow .env.example operations
  if (/\.env\.(?:example|sample|template)\b/i.test(command) && !/\.env(?!\.[a-zA-Z])/.test(command)) return;

  // Check read commands
  for (const cmdPattern of READ_COMMANDS) {
    if (cmdPattern.test(command)) {
      blockAccess('command accessing .env file contents', 'Bash', command);
    }
  }

  blockAccess('.env file referenced in command', 'Bash', command);
}

function checkGlob(toolInput: Record<string, unknown>): void {
  const pattern = typeof toolInput['pattern'] === 'string' ? toolInput['pattern'] : '';
  if (!pattern) return;
  if (/(?:^|\*\*\/?).env(?:\.\*|\.[a-zA-Z]+)?$/.test(pattern)) {
    blockAccess('glob pattern targeting .env files', 'Glob', pattern);
  }
}

async function main(): Promise<void> {
  let raw = '';
  for await (const chunk of process.stdin) raw += chunk;

  let data: Record<string, unknown>;
  try {
    data = JSON.parse(raw) as Record<string, unknown>;
  } catch {
    process.exit(0);
  }

  const toolName = typeof data['tool_name'] === 'string' ? data['tool_name'] : '';
  const toolInput = (data['tool_input'] as Record<string, unknown>) ?? {};

  if (['Read', 'Edit', 'Write'].includes(toolName)) {
    checkFileTool(toolName, toolInput);
  } else if (toolName === 'Bash') {
    checkBash(toolInput);
  } else if (toolName === 'Glob') {
    checkGlob(toolInput);
  }

  process.exit(0);
}

main().catch(() => process.exit(0));
