/**
 * Writing Plans — index.ts
 * Scaffolds a plan file in .github/plans/.
 */

import * as fs from 'fs';
import * as path from 'path';

function scaffoldPlan(ticketId: string, slug: string, projectRoot: string): void {
  const plansDir = path.join(projectRoot, '.github', 'plans');
  fs.mkdirSync(plansDir, { recursive: true });

  const filename = `${ticketId}-${slug}.md`;
  const outPath = path.join(plansDir, filename);

  if (fs.existsSync(outPath)) {
    console.error(`ERROR: Plan already exists: ${outPath}`);
    process.exit(1);
  }

  const today = new Date().toISOString().slice(0, 10);
  const template = [
    `# Plan: ${slug.replace(/-/g, ' ')}`,
    `**Ticket:** ${ticketId}`,
    `**Created:** ${today}`,
    '**Status:** DRAFT',
    '',
    '## Goal',
    '<!-- One sentence: what does success look like? -->',
    '',
    '## Approach',
    '<!-- Why this approach over alternatives? -->',
    '',
    '## Steps',
    '- [ ] Step 1: — files: []',
    '- [ ] Step 2: — files: []',
    '- [ ] Step 3: — files: []',
    '',
    '## Risks',
    '- [Risk]: [mitigation]',
    '',
    '## Definition of Done',
    '- [ ] All steps complete',
    '- [ ] Tests pass',
    '- [ ] Lint passes',
    '- [ ] PR opened',
    '',
  ].join('\n');

  fs.writeFileSync(outPath, template);
  console.log(`Plan scaffolded: ${outPath}`);
}

const args = process.argv.slice(2);
const ticketArg = args.find(a => a.startsWith('--ticket='));
const slugArg = args.find(a => a.startsWith('--slug='));

if (ticketArg && slugArg) {
  const ticketId = ticketArg.slice('--ticket='.length);
  const slug = slugArg.slice('--slug='.length);
  scaffoldPlan(ticketId, slug, process.cwd());
}

export { scaffoldPlan };
