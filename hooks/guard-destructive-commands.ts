#!/usr/bin/env ts-node
/**
 * Destructive Command Guard — Copilot Agent Mode PreToolUse Hook
 *
 * Intercepts every Bash tool call and blocks commands that could cause
 * irreversible damage to the host machine.
 *
 * Exit codes:
 *   0 — safe, allow tool to proceed
 *   2 — blocked; stdout is fed back to Copilot as context
 */

const CRITICAL_PATHS = [
  '/', '~', '$HOME', '${HOME}',
  '/etc', '/usr', '/bin', '/sbin', '/lib', '/lib64',
  '/boot', '/var', '/private', '/opt',
  '/System', '/Library', '/Applications', '/Volumes',
  '/dev', '/proc', '/sys',
];

const SHELL_SEP = /[;&]|\|\|?|\n/;

function hasRecursiveFlag(args: string): boolean {
  return /(?:^|\s)-[a-zA-Z]*[rR]|--recursive/.test(args);
}

function checkDestructiveRm(command: string): [boolean, string] {
  for (const part of command.split(SHELL_SEP)) {
    let tokens = part.trim().split(/\s+/);
    if (!tokens.length) continue;

    if (tokens[0] && ['sudo', 'doas'].includes(tokens[0]) && tokens.length > 1) {
      tokens = tokens.slice(1);
    }

    if (!tokens[0] || tokens[0] !== 'rm') continue;
    const args = tokens.slice(1).join(' ');
    if (!hasRecursiveFlag(args)) continue;

    for (const path of CRITICAL_PATHS) {
      const pattern = new RegExp(`(?:^|\\s)${path.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:\\s|/|\\*|$)`);
      if (pattern.test(args)) {
        return [true, `recursive rm targeting critical path '${path}'`];
      }
    }
  }
  return [false, ''];
}

const STATIC_RULES: Array<[RegExp, string]> = [
  [/\bmkfs\b/, 'filesystem format command (mkfs)'],
  [/\bdd\b.+of\s*=\s*\/dev\/(disk|sd[a-z]+|nvme|rd\/)/, 'dd writing to a block device'],
  [/\bdiskutil\s+(eraseDisk|eraseVolume|zeroDisk|secureErase|reformat)\b/, 'diskutil destructive operation'],
  [/\bchmod\b.+-R.+777\s+\/(?:\s|$)/, 'chmod -R 777 on filesystem root'],
  [/\bchmod\b.+777\s+(~|\$\{?HOME\}?)(?:\s|$)/, 'chmod 777 on home directory'],
  [/:\s*\(\s*\)\s*\{[^}]*:\s*\|.*:\s*&/, 'fork bomb pattern'],
  [/(?:^|[;&|])\s*>\s*\/etc\/(passwd|shadow|sudoers|hosts|fstab)\b/, 'truncation of critical system file via shell redirection'],
  [/\bshred\b.+\/dev\/(disk|sd[a-z]+|nvme)/, 'shred targeting a block device'],
  [/\bwipefs\b.+\/dev\//, 'wipefs on a block device'],
];

function blockCommand(reason: string, command: string): void {
  process.stdout.write(
    `BLOCKED by Destructive Command Guard\n` +
    `Reason  : ${reason}\n` +
    `Command : ${JSON.stringify(command)}\n\n` +
    `This command could cause irreversible system damage and has been prevented.\n` +
    `If you genuinely need to run this, execute it manually in your own terminal.\n`
  );
  process.exit(2);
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

  if (data['tool_name'] !== 'Bash') process.exit(0);

  const toolInput = data['tool_input'] as Record<string, unknown> | undefined;
  const command = typeof toolInput?.['command'] === 'string' ? toolInput['command'] : '';
  if (!command) process.exit(0);

  const [blocked, reason] = checkDestructiveRm(command);
  if (blocked) blockCommand(reason, command);

  for (const [pattern, description] of STATIC_RULES) {
    if (pattern.test(command)) blockCommand(description, command);
  }

  process.exit(0);
}

main().catch(() => process.exit(0));
