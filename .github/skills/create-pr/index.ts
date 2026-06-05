/**
 * Create PR Skill — index.ts
 *
 * Validates pre-flight conditions and creates a GitHub PR using the gh CLI.
 * Run via: node index.ts [--ticket=TICKET-123] [--title="Short description"] [--draft]
 */

import { execSync } from 'child_process';

interface PrOptions {
  ticketId?: string;
  title?: string;
  draft?: boolean;
  base?: string;
}

function git(cmd: string): string {
  try {
    return execSync(`git ${cmd}`, {
      encoding: 'utf8',
      stdio: 'pipe',
      shell: process.platform === 'win32' ? 'cmd.exe' : '/bin/sh',
    }).trim();
  } catch {
    return '';
  }
}

function isGitRepository(): boolean {
  return Boolean(git('rev-parse --is-inside-work-tree'));
}

function preflight(): { ok: boolean; errors: string[] } {
  const errors: string[] = [];

  if (!isGitRepository()) {
    return { ok: false, errors: ['No Git repository detected in the current workspace.'] };
  }

  const branch = git('rev-parse --abbrev-ref HEAD');
  if (['main', 'master', 'develop'].includes(branch)) {
    errors.push(`Cannot create PR from protected branch '${branch}' — switch to a feature branch`);
  }

  const uncommitted = git('status --porcelain');
  if (uncommitted) {
    errors.push('Uncommitted changes detected — commit or stash before creating PR');
  }

  const upstream = git('rev-parse --abbrev-ref @{u}');
  if (!upstream) {
    errors.push('Branch has no upstream — push with: git push -u origin HEAD');
  }

  return { ok: errors.length === 0, errors };
}

function buildPrBody(ticketId: string, commits: string): string {
  return [
    '## Summary',
    `- <!-- describe what changed and why -->`,
    '',
    '## Changes',
    commits
      .split('\n')
      .filter(Boolean)
      .map(c => `- ${c}`)
      .join('\n'),
    '',
    '## Test Plan',
    '- [ ] Unit tests pass: `npm test`',
    '- [ ] TypeScript compiles: `npx tsc --noEmit`',
    '- [ ] ESLint passes: `npx eslint .`',
    '- [ ] Manual testing: <!-- describe steps -->',
    '',
    '## Jira',
    ticketId ? `[${ticketId}](https://your-jira.atlassian.net/browse/${ticketId})` : '<!-- link Jira ticket -->',
    '',
    '---',
    '🤖 Generated with GitHub Copilot Agent Mode',
  ].join('\n');
}

function createPr(opts: PrOptions): void {
  const { ok, errors } = preflight();
  if (!opts.ticketId) {
    console.error('ERROR: Jira ticket ID is required. Use --ticket=TICKET-123');
    process.exit(1);
  }

  if (!isGitRepository()) {
    const title = opts.title
      ? `${opts.ticketId}: ${opts.title}`
      : `${opts.ticketId}: <!-- add short description -->`;

    const body = buildPrBody(opts.ticketId, 'No git commits available to summarize.');
    console.log('No Git repository detected. Skipping actual PR creation.');
    console.log('---');
    console.log(`Title: ${title}`);
    console.log('Body:');
    console.log(body);
    process.exit(0);
  }

  if (!ok) {
    console.error('Pre-flight checks failed:');
    errors.forEach(e => console.error(`  ✗ ${e}`));
    process.exit(1);
  }

  const commits = git('log main..HEAD --oneline');
  const title = opts.title
    ? `${opts.ticketId}: ${opts.title}`
    : `${opts.ticketId}: <!-- add short description -->`;

  const body = buildPrBody(opts.ticketId, commits);

  const draftFlag = opts.draft !== false ? '--draft' : '';
  const base = opts.base ?? 'main';

  const cmd = `gh pr create --title "${title}" --body "${body.replace(/"/g, '\\"')}" --base ${base} ${draftFlag}`.trim();

  console.log('Creating PR...');
  console.log(`Title: ${title}`);
  try {
    const result = execSync(cmd, { encoding: 'utf8' });
    console.log(result);
  } catch (err) {
    console.error('Failed to create PR:', (err as Error).message);
    process.exit(1);
  }
}

// CLI argument parsing
const args = process.argv.slice(2);
const opts: PrOptions = { draft: true };
for (const arg of args) {
  if (arg.startsWith('--ticket=')) opts.ticketId = arg.slice('--ticket='.length);
  if (arg.startsWith('--title=')) opts.title = arg.slice('--title='.length);
  if (arg === '--no-draft') opts.draft = false;
  if (arg.startsWith('--base=')) opts.base = arg.slice('--base='.length);
}

if (process.argv.length > 2) {
  createPr(opts);
}

export { createPr, preflight, buildPrBody };
