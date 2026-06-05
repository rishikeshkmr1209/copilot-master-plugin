/**
 * SDLC Requirements — Phase 1 index.ts
 * Scaffolds a ph1_problem_spec.md template for a given ticket.
 */

import * as fs from 'fs';
import * as path from 'path';

function scaffoldProblemSpec(ticketId: string, artifactDir: string, requirementText?: string): void {
  fs.mkdirSync(artifactDir, { recursive: true });
  const outPath = path.join(artifactDir, 'ph1_problem_spec.md');

  if (fs.existsSync(outPath)) {
    console.log(`Problem spec already exists: ${outPath}`);
    return;
  }

  const templateLines = [
    `# Problem Spec — ${ticketId}`,
  ];

  if (requirementText) {
    templateLines.push('', '## Original Requirement', requirementText, '');
  }

  templateLines.push(
    '## Problem Statement',
    '<!-- Clear description of the problem, not the solution -->',
    '',
    '## Users & Context',
    '<!-- Who is affected and how they currently work -->',
    '',
    '## Functional Requirements',
    '- [FR-001] ',
    '- [FR-002] ',
    '',
    '## Non-Functional Requirements',
    '- [NFR-001] Performance: ',
    '- [NFR-002] Security: ',
    '',
    '## Non-Goals',
    '- ',
    '',
    '## Constraints',
    '- ',
    '',
    '## Success Criteria',
    '- ',
    '',
    '## Open Questions',
    '- ',
    '',
  );

  fs.writeFileSync(outPath, templateLines.join('\n'));
  console.log(`Problem spec scaffolded: ${outPath}`);
}

const args = process.argv.slice(2);
const ticketArg = args.find(a => a.startsWith('--ticket='));
const requirementArg = args.find(a => a.startsWith('--requirement='));
if (ticketArg) {
  const ticketId = ticketArg.slice('--ticket='.length);
  const requirementText = requirementArg?.slice('--requirement='.length);
  const artifactDir = path.join(process.cwd(), 'docs', 'artifacts', ticketId);
  scaffoldProblemSpec(ticketId, artifactDir, requirementText);
}

export { scaffoldProblemSpec };
