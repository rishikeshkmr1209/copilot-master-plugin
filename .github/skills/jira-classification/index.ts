/**
 * Jira Classification — Phase 0 index.ts
 */

import * as fs from 'fs';
import * as path from 'path';

type TicketType = 'Hotfix' | 'Bug' | 'Spike' | 'Small Feature' | 'Large Feature' | 'Refactor';

const TICKET_PHASES: Record<TicketType, number[]> = {
  Hotfix: [1, 8, 9, 10],
  Bug: [1, 2, 4, 5, 7, 8, 10],
  Spike: [1, 2],
  'Small Feature': [1, 2, 3, 4, 5, 7, 8, 9, 10],
  'Large Feature': [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
  Refactor: [1, 4, 5, 6, 7, 8, 10],
};

interface ClassificationResult {
  ticketId: string;
  title: string;
  type: TicketType;
  phases: number[];
  rationale: string;
  requirement?: string | undefined;
}

function validateTicketId(ticketId: string): boolean {
  return /^[A-Z]+(?:-[A-Z]+)*-\d+$/.test(ticketId);
}

function generateSyntheticTicketId(): string {
  return `REQ-${new Date().toISOString().replace(/[:.]/g, '-')}`;
}

function inferTicketType(requirement: string): TicketType {
  const lower = requirement.toLowerCase();
  if (/(bug|fix|error|crash|fail|issue|wrong)/.test(lower)) return 'Bug';
  if (/(spike|research|prototype|investigate|explore|investigation)/.test(lower)) return 'Spike';
  if (/(refactor|cleanup|restructure|remove technical debt|optimi[sz]e)/.test(lower)) return 'Refactor';
  if (/(small|minor|quick|simple|tiny|low effort|low risk)/.test(lower)) return 'Small Feature';
  return 'Large Feature';
}

function titleFromRequirement(requirement: string): string {
  const cleaned = requirement.replace(/\s+/g, ' ').trim();
  const firstSentence = cleaned.split(/(?<=[.!?])\s+/)[0] || cleaned;
  return firstSentence.length > 80 ? `${firstSentence.slice(0, 77)}...` : firstSentence;
}

function scaffoldClassification(result: ClassificationResult, artifactDir: string): void {
  fs.mkdirSync(artifactDir, { recursive: true });
  const outPath = path.join(artifactDir, 'ph0_ticket_classification.md');
  const phaseList = result.phases.join(' → ');
  const stateDir = path.join(artifactDir, '.state');

  const templateLines = [
    `# Ticket Classification — ${result.ticketId}`,
    '',
    '## Ticket Details',
    `- **ID:** ${result.ticketId}`,
    `- **Title:** ${result.title}`,
    `- **Type:** ${result.type}`,
  ];

  if (result.requirement) {
    templateLines.push('', '## Original Requirement', result.requirement, '');
  }

  templateLines.push(
    '## Phases to Run',
    phaseList,
    '',
    '## Classification Rationale',
    result.rationale,
    '',
    '## Pipeline Initialized',
    `State file: docs/artifacts/${result.ticketId}/.state/pipeline_state_${result.ticketId}.json`,
    '',
  );

  fs.writeFileSync(outPath, templateLines.join('\n'));
  fs.mkdirSync(stateDir, { recursive: true });

  const stateFile = path.join(stateDir, `pipeline_state_${result.ticketId}.json`);
  const state = {
    ticketId: result.ticketId,
    ticketType: result.type,
    currentPhase: 1,
    completedPhases: [0],
    phasesToRun: result.phases,
    gatesMode: false,
    lastUpdated: new Date().toISOString(),
    artifacts: { ph0: 'ph0_ticket_classification.md' },
  };
  fs.writeFileSync(stateFile, JSON.stringify(state, null, 2));

  console.log(`Classification scaffolded: ${outPath}`);
  console.log(`Pipeline state initialized: ${stateFile}`);
}

const args = process.argv.slice(2);
const ticketArg = args.find(a => a.startsWith('--ticket='));
const requirementArg = args.find(a => a.startsWith('--requirement='));
const typeArg = args.find(a => a.startsWith('--type='));
const titleArg = args.find(a => a.startsWith('--title='));

const requirement = requirementArg?.slice('--requirement='.length);
let ticketId: string | undefined;
let inferredType: TicketType;
let title: string;
let rationale: string;

if (ticketArg) {
  ticketId = ticketArg.slice('--ticket='.length);
  if (!validateTicketId(ticketId) && !ticketId.startsWith('REQ-')) {
    console.error(`ERROR: Invalid ticket ID format: ${ticketId}. Expected [A-Z]+-\\d+ or a synthetic REQ- ID when using --requirement`);
    process.exit(1);
  }
}

if (!ticketId && !requirement) {
  console.error('ERROR: --ticket=<ID> or --requirement="..." is required');
  process.exit(1);
}

if (!ticketId) {
  ticketId = generateSyntheticTicketId();
}

inferredType = typeArg ? (typeArg.slice('--type='.length) as TicketType) : undefined;
if (!inferredType) {
  inferredType = requirement ? inferTicketType(requirement) : 'Large Feature';
}

title = titleArg?.slice('--title='.length) ?? (requirement ? titleFromRequirement(requirement!) : ticketId);
const phases = TICKET_PHASES[inferredType] ?? TICKET_PHASES['Large Feature'];

rationale = requirement
  ? `Classified from requirement text as ${inferredType}.`
  : `Classified as ${inferredType}.`;

const artifactDir = path.join(process.cwd(), 'docs', 'artifacts', ticketId);

const classification: ClassificationResult = {
  ticketId,
  title,
  type: inferredType,
  phases,
  rationale,
};

if (requirement) {
  classification.requirement = requirement;
}

scaffoldClassification(classification, artifactDir);

export type { TicketType, ClassificationResult };
export { validateTicketId, scaffoldClassification, TICKET_PHASES };
