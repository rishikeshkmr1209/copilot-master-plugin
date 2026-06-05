/**
 * Systematic Debugging — index.ts
 * Scaffolds a bug investigation report.
 */

import * as fs from 'fs';
import * as path from 'path';

interface BugReport {
  title: string;
  reproduction: string;
  rootCause: string;
  fix: string;
  verification: string;
  regressionTest: string;
}

function scaffoldBugReport(outputDir: string, bugId: string): void {
  fs.mkdirSync(outputDir, { recursive: true });
  const outPath = path.join(outputDir, `bug_report_${bugId}.md`);

  const template = [
    `## Bug Report: ${bugId}`,
    '',
    '### Reproduction',
    '1. ',
    '2. ',
    '',
    '### Root Cause',
    '<!-- file:line — explain why the bug occurs -->',
    '',
    '### Fix',
    '<!-- Description of the change and why it addresses the root cause -->',
    '',
    '### Verification',
    '<!-- How to confirm the fix works -->',
    '',
    '### Regression Test',
    '```typescript',
    `it('should not regress ${bugId}', () => {`,
    '  // arrange',
    '  // act',
    '  // assert',
    '});',
    '```',
    '',
  ].join('\n');

  fs.writeFileSync(outPath, template);
  console.log(`Bug report scaffolded: ${outPath}`);
}

const args = process.argv.slice(2);
const bugArg = args.find(a => a.startsWith('--bug='));
if (bugArg) {
  const bugId = bugArg.slice('--bug='.length);
  scaffoldBugReport(path.join(process.cwd(), 'docs', 'bugs'), bugId);
}

export { BugReport, scaffoldBugReport };
