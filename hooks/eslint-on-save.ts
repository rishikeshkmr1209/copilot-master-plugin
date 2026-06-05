#!/usr/bin/env ts-node
/**
 * ESLint On-Save Hook — Copilot Agent Mode PostToolUse Hook
 *
 * Runs `eslint --fix` on any JS/TS file immediately after Copilot writes
 * or edits it. Auto-fixable issues are corrected silently. Errors that
 * remain after --fix are printed to stdout so Copilot corrects the code
 * before finishing.
 *
 * Supported tools: Write, Edit
 * Supported extensions: .js .ts .jsx .tsx .mjs .cjs .mts .cts
 *
 * Exit codes:
 *   0 — file is clean (or not lintable), proceed normally
 *   2 — lint errors remain after --fix; output is fed back to Copilot
 */

import * as fs from 'fs';
import * as path from 'path';
import { execSync, spawnSync } from 'child_process';

const LINTABLE_EXTENSIONS = new Set(['.js', '.ts', '.jsx', '.tsx', '.mjs', '.cjs', '.mts', '.cts']);

function findEslint(filePath: string): string[] | null {
  let dir = path.dirname(filePath);
  const root = path.parse(dir).root;

  while (dir !== root) {
    const localBin = path.join(dir, 'node_modules', '.bin', 'eslint');
    if (fs.existsSync(localBin)) return [localBin];

    const pkg = path.join(dir, 'package.json');
    if (fs.existsSync(pkg)) {
      try {
        const pkgData = JSON.parse(fs.readFileSync(pkg, 'utf8')) as {
          devDependencies?: Record<string, string>;
          dependencies?: Record<string, string>;
        };
        const deps = { ...pkgData.devDependencies, ...pkgData.dependencies };
        if ('eslint' in deps) return ['npx', '--yes', 'eslint'];
      } catch {
        // ignore
      }
    }

    if (fs.existsSync(path.join(dir, '.git'))) break;
    dir = path.dirname(dir);
  }

  try {
    const result = spawnSync('which', ['eslint'], { encoding: 'utf8', timeout: 5000 });
    if (result.status === 0 && result.stdout.trim()) return ['eslint'];
  } catch {
    // ignore
  }

  return null;
}

function runEslint(eslintCmd: string[], filePath: string): [boolean, string] {
  const cwd = path.dirname(filePath);

  // Pass 1: auto-fix
  try {
    spawnSync(eslintCmd[0] ?? 'eslint', [...eslintCmd.slice(1), '--fix', filePath], {
      cwd,
      timeout: 60000,
      stdio: 'pipe',
    });
  } catch {
    return [false, ''];
  }

  // Pass 2: report remaining errors
  try {
    const check = spawnSync(eslintCmd[0] ?? 'eslint', [...eslintCmd.slice(1), '--format', 'compact', filePath], {
      cwd,
      timeout: 60000,
      stdio: 'pipe',
      encoding: 'utf8',
    });

    if (check.status === 0) return [false, ''];

    const output = ((check.stdout as string | null) ?? (check.stderr as string | null) ?? '').trim();
    return [Boolean(output), output];
  } catch {
    return [false, ''];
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

  if (!['Write', 'Edit'].includes(data['tool_name'] as string)) process.exit(0);

  const toolInput = data['tool_input'] as Record<string, unknown> | undefined;
  const rawPath = typeof toolInput?.['file_path'] === 'string' ? toolInput['file_path'] : '';
  if (!rawPath) process.exit(0);

  const filePath = path.resolve(rawPath);
  if (!LINTABLE_EXTENSIONS.has(path.extname(filePath))) process.exit(0);
  if (!fs.existsSync(filePath)) process.exit(0);

  const eslintCmd = findEslint(filePath);
  if (!eslintCmd) process.exit(0);

  const [hasErrors, errorOutput] = runEslint(eslintCmd, filePath);
  if (!hasErrors) process.exit(0);

  process.stdout.write(
    `ESLint: errors remain in ${filePath} after auto-fix.\n` +
    `Fix the following issues before finishing:\n\n` +
    `${errorOutput}\n`
  );
  process.exit(2);
}

main().catch(() => process.exit(0));
