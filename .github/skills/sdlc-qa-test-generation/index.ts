/**
 * SDLC QA Test Generation — Phase 3b index.ts
 */

import * as fs from 'fs';
import * as path from 'path';

function scaffoldQaTestPlan(ticketId: string, artifactDir: string): void {
  const ph1Path = path.join(artifactDir, 'ph1_problem_spec.md');
  const ph2Path = path.join(artifactDir, 'ph2_design_spec.md');

  if (!fs.existsSync(ph1Path) || !fs.existsSync(ph2Path)) {
    console.error('ERROR: ph1_problem_spec.md and ph2_design_spec.md required. Run prior phases first.');
    process.exit(1);
  }

  const outPath = path.join(artifactDir, 'ph3b_qa_test_plan.md');
  const template = [
    `# QA Test Plan — ${ticketId}`,
    '',
    '## Test Coverage Matrix',
    '| Requirement | Test Cases | Automated | Manual |',
    '|-------------|-----------|-----------|--------|',
    '| [FR-001]    | TC-001..003 | Yes     | No     |',
    '',
    '## Test Cases',
    '',
    '### TC-001: Happy path',
    'Type: Integration',
    'Given: Valid authenticated user',
    'When: User performs the main action',
    'Then: Expected outcome occurs',
    'Priority: Critical',
    'Automated: Yes',
    '',
    '### TC-002: Auth failure',
    'Type: Security',
    'Given: Unauthenticated request',
    'When: User attempts to access protected resource',
    'Then: 401 Unauthorized returned',
    'Priority: Critical',
    'Automated: Yes',
    '',
    '### TC-003: Validation failure',
    'Type: API',
    'Given: Invalid input data',
    'When: User submits form/request',
    'Then: 400 with field-level error details',
    'Priority: High',
    'Automated: Yes',
    '',
  ].join('\n');

  fs.writeFileSync(outPath, template);
  console.log(`QA test plan scaffolded: ${outPath}`);
}

const args = process.argv.slice(2);
const ticketArg = args.find(a => a.startsWith('--ticket='));
if (ticketArg) {
  const ticketId = ticketArg.slice('--ticket='.length);
  scaffoldQaTestPlan(ticketId, path.join(process.cwd(), 'docs', 'artifacts', ticketId));
}

export { scaffoldQaTestPlan };
