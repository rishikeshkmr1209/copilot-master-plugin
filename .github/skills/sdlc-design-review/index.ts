/**
 * SDLC Design Review — Phase 3 index.ts
 */

import * as fs from 'fs';
import * as path from 'path';

function scaffoldDesignReview(ticketId: string, artifactDir: string): void {
  const ph2Path = path.join(artifactDir, 'ph2_design_spec.md');
  if (!fs.existsSync(ph2Path)) {
    console.error('ERROR: ph2_design_spec.md not found. Run sdlc-architecture first.');
    process.exit(1);
  }

  const outPath = path.join(artifactDir, 'ph3_design_review.md');
  const template = [
    `# Design Review — ${ticketId}`,
    '',
    '## Decision: NEEDS REVISION',
    '',
    '## Findings',
    '',
    '### Blockers (must fix before proceeding)',
    '- ',
    '',
    '### Concerns (should address)',
    '- ',
    '',
    '### Suggestions (optional)',
    '- ',
    '',
    '## Next Steps',
    '<!-- APPROVED: Proceed to implementation planning | NEEDS REVISION: Address blockers -->',
    '',
  ].join('\n');

  fs.writeFileSync(outPath, template);
  console.log(`Design review scaffolded: ${outPath}`);
}

const args = process.argv.slice(2);
const ticketArg = args.find(a => a.startsWith('--ticket='));
if (ticketArg) {
  const ticketId = ticketArg.slice('--ticket='.length);
  scaffoldDesignReview(ticketId, path.join(process.cwd(), 'docs', 'artifacts', ticketId));
}

export { scaffoldDesignReview };
