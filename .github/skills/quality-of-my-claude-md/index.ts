/**
 * Quality-of-my-CLAUDE.md Skill — index.ts
 *
 * Minimal CLI stub for the context file audit skill.
 */

import * as fs from 'fs';
import * as path from 'path';

interface AuditOptions {
  mode: 'quick' | 'deep' | 'benchmark';
}

function parseArgs(argv: string[]): AuditOptions {
  const opts: AuditOptions = { mode: 'quick' };
  for (const arg of argv) {
    if (arg === '--deep') opts.mode = 'deep';
    if (arg === '--benchmark') opts.mode = 'benchmark';
    if (arg === '--quick') opts.mode = 'quick';
  }
  return opts;
}

function locateContextFiles(root: string): string[] {
  const matches: string[] = [];
  const candidates = ['CLAUDE.md', 'agents.md', 'AGENTS.md', '.github/copilot-instructions.md', '.cursorrules', '.windsurfrules'];
  for (const candidate of candidates) {
    const full = path.join(root, candidate);
    if (fs.existsSync(full)) matches.push(full);
  }
  return matches;
}

function run(opts: AuditOptions): void {
  const root = process.cwd();
  const files = locateContextFiles(root);

  console.log('Quality-of-my-CLAUDE.md Audit');
  console.log('Mode:', opts.mode);
  console.log('Detected context files:');
  if (files.length === 0) {
    console.log('  None found.');
    console.log('Ask the user whether they want a starter CLAUDE.md for this project.');
    return;
  }
  for (const file of files) {
    console.log('  -', file);
  }
  console.log('This stub reports the discovered context files and does not perform a full audit.');
}

const args = process.argv.slice(2);
if (args.includes('--help') || args.includes('-h')) {
  console.log('Usage: npx ts-node --transpile-only index.ts [--quick|--deep|--benchmark]');
  process.exit(0);
}

run(parseArgs(args));

export { run };
