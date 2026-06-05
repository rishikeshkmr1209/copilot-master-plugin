/**
 * SDLC Pipeline Orchestrator — index.ts
 *
 * Orchestrates the full SDLC pipeline from requirements through PR creation.
 * Run via: node index.ts --ticket=TICKET-123 [--mode=gates|auto] [--from=<phase>] [--waves] [--rebuild-index]
 */

import * as fs from 'fs';
import * as path from 'path';
import { execSync } from 'child_process';
import * as readline from 'readline';

interface PipelineOptions {
  ticketId: string;
  requirementText?: string;
  mode: 'gates' | 'auto';
  fromPhase?: string;
  waves?: boolean;
  rebuildIndex?: boolean;
}

interface PipelineState {
  ticket_id: string;
  requirement_text: string | undefined;
  current_phase: string;
  phases_completed: string[];
  started_at: string;
  updated_at: string;
  tokens_used: number;
  mode: 'gates' | 'auto';
}

interface PhaseInfo {
  id: string;
  order: number;
  name: string;
  output: string;
}

function getPhaseSkillPath(projectRoot: string, phaseName: string): string {
  return path.join(projectRoot, '.github', 'skills', phaseName, 'index.ts');
}

function phaseHasSkill(projectRoot: string, phaseName: string): boolean {
  return fs.existsSync(getPhaseSkillPath(projectRoot, phaseName));
}

function runShellCommand(command: string, cwd: string): void {
  try {
    execSync(command, {
      stdio: 'inherit',
      cwd,
      shell: process.platform === 'win32' ? 'cmd.exe' : '/bin/sh',
    });
  } catch (error) {
    console.error(`Command failed: ${command}`);
    throw error;
  }
}

function runDate(projectRoot: string): void {
  const command = process.platform === 'win32' ? 'cmd /c date /t' : 'date';
  try {
    const result = execSync(command, {
      encoding: 'utf8',
      cwd: projectRoot,
      shell: process.platform === 'win32' ? 'cmd.exe' : '/bin/sh',
    });
    console.log(`\nTimestamp: ${result.trim()}`);
  } catch {
    console.log(`\nTimestamp: ${new Date().toISOString()}`);
  }
}

function invokePhaseSkill(projectRoot: string, phase: PhaseInfo, opts: PipelineOptions): void {
  const skillPath = getPhaseSkillPath(projectRoot, phase.name);
  if (!fs.existsSync(skillPath)) {
    console.log(`   No delegated skill available for phase ${phase.id} (${phase.name}).`);
    console.log('   This phase requires manual work or an external skill.');
    return;
  }

  const quotedPath = JSON.stringify(skillPath);
  const requirementArg = opts.requirementText ? ` --requirement=${JSON.stringify(opts.requirementText)}` : '';
  const command = `npx ts-node --transpile-only ${quotedPath} --ticket=${opts.ticketId}${requirementArg}`;

  console.log(`   → Executing delegated skill: ${phase.name}`);
  runShellCommand(command, projectRoot);
}

const PHASE_MAP: PhaseInfo[] = [
  { id: '0', order: 0, name: 'jira-classification', output: 'pipeline_state_<ticket>.json, artifact-digest.md' },
  { id: '1', order: 1, name: 'sdlc-requirements', output: 'ph1_problem_spec.md' },
  { id: '2', order: 2, name: 'sdlc-architecture', output: 'ph2_design_spec.md' },
  { id: '3', order: 3, name: 'sdlc-design-review', output: 'ph3_design_review.md' },
  { id: '3b', order: 3.5, name: 'sdlc-qa-test-generation', output: 'ph3b_qa_test_plan.md' },
  { id: '4', order: 4, name: 'sdlc-impl-planning', output: 'ph4_implementation_plan.md' },
  { id: '5', order: 5, name: 'implementation', output: 'code changes' },
  { id: '6', order: 6, name: 'sdlc-simplify', output: 'code cleanup' },
  { id: '7', order: 7, name: 'code-review', output: 'review report' },
  { id: '8', order: 8, name: 'sdlc-verify', output: 'ph8_verification_report.md' },
  { id: '9', order: 9, name: 'sdlc-risk', output: 'ph9_risk_assessment.md' },
  { id: '10', order: 10, name: 'create-pr', output: 'pull request' },
];

function findProjectRoot(): string {
  let dir = process.cwd();
  const root = path.parse(dir).root;
  while (dir !== root) {
    if (fs.existsSync(path.join(dir, 'package.json')) || fs.existsSync(path.join(dir, '.git'))) {
      return dir;
    }
    dir = path.dirname(dir);
  }
  return process.cwd();
}

function getArtifactDir(projectRoot: string, ticketId: string): string {
  return path.join(projectRoot, 'docs', 'artifacts', ticketId);
}

function getStateFile(projectRoot: string, ticketId: string): string {
  return path.join(getArtifactDir(projectRoot, ticketId), '.state', `pipeline_state_${ticketId}.json`);
}

function normalizePhaseId(phaseId?: string): string {
  if (!phaseId) return '0';
  return phaseId.trim();
}

function generateLocalTicketId(requirementText?: string): string {
  const time = new Date().toISOString().replace(/[:.]/g, '-');
  const suffix = requirementText ? 'REQ' : 'REQ';
  return `${suffix}-${time}`;
}

function phaseOrder(phaseId: string): number {
  const phase = PHASE_MAP.find(p => p.id === phaseId);
  if (phase) return phase.order;
  const parsed = parseInt(phaseId, 10);
  return Number.isNaN(parsed) ? 0 : parsed;
}

function nextPhaseId(currentPhase: PhaseInfo): string | undefined {
  const index = PHASE_MAP.findIndex(p => p.id === currentPhase.id);
  if (index < 0 || index >= PHASE_MAP.length - 1) return undefined;
  return PHASE_MAP[index + 1]?.id;
}

function loadState(stateFile: string, opts: PipelineOptions): PipelineState {
  if (fs.existsSync(stateFile)) {
    try {
      const raw = JSON.parse(fs.readFileSync(stateFile, 'utf8')) as Partial<PipelineState>;
      return {
        ticket_id: raw.ticket_id ?? opts.ticketId,
        requirement_text: raw.requirement_text ?? opts.requirementText,
        current_phase: normalizePhaseId(raw.current_phase ?? opts.fromPhase ?? '0'),
        phases_completed: raw.phases_completed ?? [],
        started_at: raw.started_at ?? new Date().toISOString(),
        updated_at: raw.updated_at ?? new Date().toISOString(),
        tokens_used: typeof raw.tokens_used === 'number' ? raw.tokens_used : 0,
        mode: opts.mode ?? raw.mode ?? 'gates',
      };
    } catch {
      // fall through to create new state
    }
  }

  return {
    ticket_id: opts.ticketId,
    requirement_text: opts.requirementText,
    current_phase: normalizePhaseId(opts.fromPhase ?? '0'),
    phases_completed: [],
    started_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    tokens_used: 0,
    mode: opts.mode,
  };
}

function saveState(stateFile: string, state: PipelineState): void {
  const existing: Partial<PipelineState> = fs.existsSync(stateFile)
    ? (() => {
        try {
          return JSON.parse(fs.readFileSync(stateFile, 'utf8')) as Partial<PipelineState>;
        } catch {
          return {};
        }
      })()
    : {};

  const merged: PipelineState = {
    ticket_id: state.ticket_id,
    requirement_text: state.requirement_text ?? existing.requirement_text,
    current_phase: state.current_phase,
    phases_completed: state.phases_completed.length > 0 ? state.phases_completed : existing.phases_completed ?? [],
    started_at: state.started_at || existing.started_at || new Date().toISOString(),
    updated_at: new Date().toISOString(),
    tokens_used: typeof state.tokens_used === 'number' ? state.tokens_used : existing.tokens_used ?? 0,
    mode: state.mode,
  };

  fs.mkdirSync(path.dirname(stateFile), { recursive: true });
  fs.writeFileSync(stateFile, JSON.stringify(merged, null, 2));
}

function printPhaseHeader(phase: PhaseInfo, opts: PipelineOptions): void {
  console.log('\n' + '='.repeat(60));
  console.log(`Phase ${phase.id}: ${phase.name}`);
  console.log(`Ticket: ${opts.ticketId} | Mode: ${opts.mode}`);
  console.log(`Output: ${phase.output}`);
  console.log('='.repeat(60));
}

function run(opts: PipelineOptions): void {
  const projectRoot = findProjectRoot();
  const artifactDir = getArtifactDir(projectRoot, opts.ticketId);
  const stateFile = getStateFile(projectRoot, opts.ticketId);

  if (opts.rebuildIndex) {
    console.log('Rebuild index requested. Building codebase index now...');
    runShellCommand('npx ts-node --transpile-only .github/skills/build-codebase-index/index.ts', projectRoot);
  }

  fs.mkdirSync(artifactDir, { recursive: true });
  fs.mkdirSync(path.dirname(stateFile), { recursive: true });

  const state = loadState(stateFile, opts);
  const startPhaseId = normalizePhaseId(opts.fromPhase ?? state.current_phase);
  const startOrder = phaseOrder(startPhaseId);
  const phases = PHASE_MAP.filter(p => p.order >= startOrder);

  console.log(`\nSDLC Pipeline starting for ${opts.ticketId}`);
  console.log(`Project root: ${projectRoot}`);
  console.log(`Artifacts: ${artifactDir}`);
  console.log(`Mode: ${opts.mode}`);
  if (opts.waves) console.log('Waves enabled: parallel implementation planning may be used.');
  console.log(`Starting at phase: ${startPhaseId}`);

  for (const phase of phases) {
    printPhaseHeader(phase, opts);
    state.current_phase = phase.id;
    saveState(stateFile, state);

    console.log(`   → Expected artifact(s): ${phase.output}`);

    const skillExists = phaseHasSkill(projectRoot, phase.name);
    const nextId = nextPhaseId(phase);
    if (skillExists) {
      try {
        invokePhaseSkill(projectRoot, phase, opts);
      } catch (error) {
        console.error(`\n⚠️  Phase ${phase.id} failed and halted the pipeline.`);
        console.error(`Resume with: sdlc-pipeline --ticket=${opts.ticketId} --from=${phase.id} --mode=gates${opts.waves ? ' --waves' : ''}`);
        return;
      }
      runDate(projectRoot);
      if (!state.phases_completed.includes(phase.id)) {
        state.phases_completed.push(phase.id);
      }
      if (nextId) {
        state.current_phase = nextId;
      }
      saveState(stateFile, state);
    } else {
      console.log(`   ⏳ Manual phase: ${phase.name} does not have an executable skill in this repository.`);
      console.log('   Complete the work manually, then resume the pipeline from the next phase.');
      saveState(stateFile, state);
      if (opts.mode === 'auto') {
        console.log('\n⚠️  Auto mode cannot complete a human-driven phase without a delegated skill.');
        console.log(`Resume with: sdlc-pipeline --ticket=${opts.ticketId} --from=${nextId ?? phase.id} --mode=gates${opts.waves ? ' --waves' : ''}`);
        return;
      }
    }

    if (opts.mode === 'gates') {
      console.log(`\n✅ Phase ${phase.id} completed in gates mode.`);
      if (nextId) {
        console.log(`Resume with:`);
        console.log(`  sdlc-pipeline --ticket=${opts.ticketId} --from=${nextId} --mode=gates${opts.waves ? ' --waves' : ''}`);
      } else {
        console.log('Pipeline is complete. No resume command needed.');
      }
      return;
    }
  }

  console.log(`\nPipeline complete. Pipeline state saved to: ${stateFile}`);
}

function askQuestion(question: string): Promise<string> {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const opts: PipelineOptions = { ticketId: '', mode: 'gates' };

  for (const arg of args) {
    if (arg.startsWith('--ticket=')) opts.ticketId = arg.slice('--ticket='.length);
    if (arg.startsWith('--requirement=')) opts.requirementText = arg.slice('--requirement='.length);
    if (arg === '--mode=auto') opts.mode = 'auto';
    if (arg === '--mode=gates') opts.mode = 'gates';
    if (arg.startsWith('--from=')) opts.fromPhase = arg.slice('--from='.length);
    if (arg === '--waves') opts.waves = true;
    if (arg === '--rebuild-index') opts.rebuildIndex = true;
  }

  if (!opts.ticketId && opts.requirementText) {
    opts.ticketId = generateLocalTicketId(opts.requirementText);
  }

  if (!opts.ticketId) {
    if (!process.stdin.isTTY) {
      console.error('ERROR: --ticket=<TICKET-ID> or --requirement="..." is required in non-interactive mode');
      process.exit(1);
    }

    const answer = await askQuestion('Enter Jira ticket ID or requirement text: ');
    if (!answer) {
      console.error('ERROR: Jira ticket ID or requirement text is required');
      process.exit(1);
    }

    if (/^[A-Z]+(?:-[A-Z]+)*-\d+$/.test(answer)) {
      opts.ticketId = answer;
    } else {
      opts.requirementText = answer;
      opts.ticketId = generateLocalTicketId(answer);
    }
  }

  if (!opts.ticketId) {
    console.error('ERROR: Jira ticket ID or requirement text is required');
    process.exit(1);
  }

  run(opts);
}

void main();

export { run, loadState, saveState, findProjectRoot };
