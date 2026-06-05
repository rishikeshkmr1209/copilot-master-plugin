/**
 * SDLC Implementation Planning — Phase 4 index.ts
 */

import * as fs from 'fs';
import * as path from 'path';

function scaffoldImplPlan(ticketId: string, artifactDir: string): void {
  const ph3Path = path.join(artifactDir, 'ph3_design_review.md');
  if (fs.existsSync(ph3Path)) {
    const content = fs.readFileSync(ph3Path, 'utf8');
    const decisionLine = content.split('\n').find((line) => line.startsWith('## Decision:'));
    if (decisionLine?.includes('NEEDS REVISION')) {
      console.error('ERROR: Design review is NEEDS REVISION. Address blockers before planning.');
      process.exit(1);
    }
  }

  const outPath = path.join(artifactDir, 'ph4_implementation_plan.md');
  const template = [
    `# Implementation Plan — ${ticketId}`,
    '',
    '## Wave Overview',
    '| Wave | Tasks | Effort | Parallelizable |',
    '|------|-------|--------|----------------|',
    '| 1 — Foundation | IMPL-001..002 | M | No |',
    '| 2 — Backend | IMPL-003..005 | L | Yes |',
    '| 3 — API | IMPL-006..008 | M | Yes |',
    '',
    '## Wave 1: Foundation',
    '',
    '### IMPL-001: Database schema',
    'Component: Data Layer',
    'Wave: 1',
    'Estimated effort: M (2-4h)',
    'Dependencies: none',
    'Files:',
    '  - src/db/migrations/001_initial.sql (CREATE)',
    'Acceptance criteria:',
    '  - Migration runs without errors',
    '  - Rollback script verified',
    '',
    '## Testing Strategy',
    '- Unit tests: Jest, ≥80% branch coverage',
    '- Integration tests: Real database',
    '- E2E tests: Playwright',
    '',
    '## Rollout Plan',
    '- Feature flag: `enable-new-feature` (LaunchDarkly)',
    '- Staged: 5% → 25% → 100%',
    '- Rollback: disable feature flag',
    '',
  ].join('\n');

  fs.writeFileSync(outPath, template);
  console.log(`Implementation plan scaffolded: ${outPath}`);
}

const args = process.argv.slice(2);
const ticketArg = args.find(a => a.startsWith('--ticket='));
if (ticketArg) {
  const ticketId = ticketArg.slice('--ticket='.length);
  scaffoldImplPlan(ticketId, path.join(process.cwd(), 'docs', 'artifacts', ticketId));
}

export { scaffoldImplPlan };
