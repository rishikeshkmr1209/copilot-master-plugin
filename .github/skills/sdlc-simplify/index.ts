/**
 * SDLC Simplify Skill — index.ts
 *
 * Finds changed files from the implementation phase and prints a simplification
 * review checklist for the developer.
 */

import * as path from 'path';
import { execSync } from 'child_process';

const IGNORED_PATTERNS = ['.lock', '.snap', '.md', 'dist/', 'build/', '.next/', 'node_modules/'];

function isGitRepository(): boolean {
  try {
    execSync('git rev-parse --is-inside-work-tree', { stdio: 'ignore', shell: true });
    return true;
  } catch {
    return false;
  }
}

function getChangedFiles(): string[] {
  if (!isGitRepository()) {
    return [];
  }

  const commands = ['git diff --name-only HEAD~1', 'git diff --name-only --cached'];

  for (const command of commands) {
    try {
      const output = execSync(command, { encoding: 'utf8', shell: true }).trim();
      if (!output) continue;
      return output
        .split(/\r?\n/)
        .map(line => line.trim())
        .filter(line => line !== '' && !IGNORED_PATTERNS.some(pattern => line.includes(pattern)));
    } catch {
      continue;
    }
  }

  return [];
}

function formatFileList(files: string[]): string {
  if (files.length === 0) return 'No changed files detected.';
  return files.map(file => `- ${file}`).join('\n');
}

function run(): void {
  const files = getChangedFiles();
  console.log('SDLC Simplify — Changed files checklist');
  console.log('---------------------------------------');
  console.log(formatFileList(files));
  console.log('');
  console.log('Review guidance:');
  console.log('- Prefer small edits and preserve behavior');
  console.log('- Remove dead code, duplicates, and overly complex control flow');
  console.log('- Avoid broad rewrites; keep existing structure unless clarity improves');
  console.log('- If a change is risky, document it and skip rather than over-engineering');
}

if (process.argv.includes('--help') || process.argv.includes('-h')) {
  console.log('Usage: npx ts-node --transpile-only index.ts');
  process.exit(0);
}

run();

export { run };
