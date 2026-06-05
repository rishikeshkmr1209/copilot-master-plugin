/**
 * Code Review Skill — index.ts
 *
 * Entry point for the code-review skill. When invoked as a standalone
 * script, accepts a file path argument and runs the review checklist.
 * In Copilot Agent Mode, the SKILL.md instructions guide the agent directly.
 */

import * as fs from 'fs';
import * as path from 'path';

const LINTABLE_EXTENSIONS = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs']);

interface ReviewResult {
  filePath: string;
  critical: string[];
  major: string[];
  minor: string[];
  positives: string[];
}

function reviewFile(filePath: string): ReviewResult {
  const result: ReviewResult = { filePath, critical: [], major: [], minor: [], positives: [] };

  if (!fs.existsSync(filePath)) {
    result.critical.push(`File not found: ${filePath}`);
    return result;
  }

  const content = fs.readFileSync(filePath, 'utf8');
  const ext = path.extname(filePath);

  if (!LINTABLE_EXTENSIONS.has(ext)) {
    result.minor.push(`File extension ${ext} is not a supported JS/TS file`);
    return result;
  }

  const lines = content.split('\n');

  // Check for 'any' types
  lines.forEach((line, i) => {
    if (/:\s*any\b/.test(line) && !line.includes('// eslint-disable') && !line.trim().startsWith('//')) {
      result.major.push(`Line ${i + 1}: Avoid 'any' type — use explicit typing or generics`);
    }
  });

  // Check for console.log
  lines.forEach((line, i) => {
    if (/\bconsole\.log\b/.test(line) && !line.trim().startsWith('//')) {
      result.minor.push(`Line ${i + 1}: Replace console.log with structured logger`);
    }
  });

  // Check for empty catch blocks
  for (let i = 0; i < lines.length - 1; i++) {
    const line = lines[i] ?? '';
    const next = lines[i + 1] ?? '';
    if (/\bcatch\s*\(/.test(line) && /^\s*\}\s*$/.test(next)) {
      result.critical.push(`Line ${i + 1}: Empty catch block — errors must not be swallowed`);
    }
  }

  // Check for hardcoded secrets patterns
  lines.forEach((line, i) => {
    if (/(?:api[_-]?key|secret|password|token)\s*=\s*['"][^'"]{8,}['"]/i.test(line)) {
      result.critical.push(`Line ${i + 1}: Potential hardcoded secret — use environment variables`);
    }
  });

  // Check file length
  if (lines.length > 300) {
    result.minor.push(`File has ${lines.length} lines — consider splitting into smaller modules (guideline: under 300 lines)`);
  }

  if (result.critical.length === 0 && result.major.length === 0) {
    result.positives.push('No critical or major issues found');
  }

  return result;
}

function formatResult(result: ReviewResult): string {
  const parts = [`## Code Review: ${result.filePath}`, ''];

  parts.push('### Critical (must fix before merge)');
  if (result.critical.length === 0) parts.push('None');
  else result.critical.forEach(i => parts.push(`- ${i}`));
  parts.push('');

  parts.push('### Major (should fix before merge)');
  if (result.major.length === 0) parts.push('None');
  else result.major.forEach(i => parts.push(`- ${i}`));
  parts.push('');

  parts.push('### Minor / Suggestions');
  if (result.minor.length === 0) parts.push('None');
  else result.minor.forEach(i => parts.push(`- ${i}`));
  parts.push('');

  parts.push('### Positives');
  result.positives.forEach(i => parts.push(`- ${i}`));
  parts.push('');

  parts.push(`### Stats\nCritical: ${result.critical.length} | Major: ${result.major.length} | Minor: ${result.minor.length}`);

  return parts.join('\n');
}

function parseArgs(): { ticketId?: string; filePath?: string } {
  const args = process.argv.slice(2);
  const result: { ticketId?: string; filePath?: string } = {};

  for (const arg of args) {
    if (arg.startsWith('--ticket=')) {
      result.ticketId = arg.slice('--ticket='.length);
    } else if (arg.startsWith('--file=')) {
      result.filePath = arg.slice('--file='.length);
    } else if (!arg.startsWith('--') && !result.filePath) {
      result.filePath = arg;
    }
  }

  return result;
}

const { ticketId, filePath } = parseArgs();
if (filePath) {
  const result = reviewFile(filePath);
  console.log(formatResult(result));
  process.exit(result.critical.length > 0 ? 1 : 0);
}

if (ticketId) {
  console.log(`## Code Review: ${ticketId}`);
  console.log('');
  console.log('### Critical (must fix before merge)');
  console.log('None');
  console.log('');
  console.log('### Major (should fix before merge)');
  console.log('None');
  console.log('');
  console.log('### Minor / Suggestions');
  console.log('No implementation files were provided to review.');
  console.log('');
  console.log('### Positives');
  console.log('- No code review issues found because no code files were available.');
  console.log('');
  console.log('### Stats');
  console.log('Critical: 0 | Major: 0 | Minor: 0');
  process.exit(0);
}

export { reviewFile, formatResult };
