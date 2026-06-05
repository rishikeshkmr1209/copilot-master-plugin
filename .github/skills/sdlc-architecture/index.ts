/**
 * SDLC Architecture — Phase 2 index.ts
 * Scaffolds a ph2_design_spec.md template.
 */

import * as fs from 'fs';
import * as path from 'path';

function scaffoldDesignSpec(ticketId: string, artifactDir: string): void {
  fs.mkdirSync(artifactDir, { recursive: true });
  const outPath = path.join(artifactDir, 'ph2_design_spec.md');

  const ph1Path = path.join(artifactDir, 'ph1_problem_spec.md');
  if (!fs.existsSync(ph1Path)) {
    console.error('ERROR: ph1_problem_spec.md not found. Run sdlc-requirements first.');
    process.exit(1);
  }

  if (fs.existsSync(outPath)) {
    console.log(`Design spec already exists: ${outPath}`);
    return;
  }

  const template = [
    `# Design Spec — ${ticketId}`,
    '',
    '## Architecture Overview',
    '<!-- High-level component diagram (ASCII or Mermaid) -->',
    '',
    '## Components',
    '### COMP-001: ',
    '- Responsibilities: ',
    '- Interface: ',
    '- Dependencies: ',
    '',
    '## API Contracts',
    '### POST /api/v1/',
    '```',
    'Request: {  }',
    'Response: {  }',
    'Errors: 400, 401, 404, 500',
    'Auth: Bearer JWT',
    '```',
    '',
    '## Data Models',
    '```typescript',
    'interface Entity {',
    '  id: string;',
    '  createdAt: Date;',
    '}',
    '```',
    '',
    '## Architecture Decision Records',
    '### ADR-001: ',
    'Status: Proposed',
    'Context: ',
    'Decision: ',
    'Alternatives considered:',
    '  - Option A: ',
    '  - Option B: ',
    'Consequences: ',
    '',
    '## Security Considerations',
    '- ',
    '',
    '## Infrastructure',
    '- AWS Region: us-east-1',
    '- Lambda runtime: nodejs20.x',
    '- ',
    '',
  ].join('\n');

  fs.writeFileSync(outPath, template);
  console.log(`Design spec scaffolded: ${outPath}`);
}

const args = process.argv.slice(2);
const ticketArg = args.find(a => a.startsWith('--ticket='));
if (ticketArg) {
  const ticketId = ticketArg.slice('--ticket='.length);
  const artifactDir = path.join(process.cwd(), 'docs', 'artifacts', ticketId);
  scaffoldDesignSpec(ticketId, artifactDir);
}

export { scaffoldDesignSpec };
