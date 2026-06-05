/**
 * SDLC Checkpoint — Pipeline state management index.ts
 */

import * as fs from 'fs';
import * as path from 'path';

interface PipelineState {
  ticketId: string;
  currentPhase: number;
  completedPhases: number[];
  gatesMode: boolean;
  lastUpdated: string;
  artifacts: Record<string, string>;
}

const PHASE_ARTIFACTS: Record<string, string> = {
  ph0: 'ph0_ticket_classification.md',
  ph1: 'ph1_problem_spec.md',
  ph2: 'ph2_design_spec.md',
  ph3: 'ph3_design_review.md',
  ph3b: 'ph3b_qa_test_plan.md',
  ph4: 'ph4_implementation_plan.md',
  ph5: 'ph5_impl_state.md',
  ph6: 'ph6_simplification_report.md',
  ph7: 'ph7_code_review.md',
  ph8: 'ph8_verification_report.md',
  ph9: 'ph9_risk_assessment.md',
  ph10: 'ph10_pr_description.md',
};

function loadState(stateDir: string, ticketId: string): PipelineState | null {
  const statePath = path.join(stateDir, `pipeline_state_${ticketId}.json`);
  if (!fs.existsSync(statePath)) return null;
  return JSON.parse(fs.readFileSync(statePath, 'utf8')) as PipelineState;
}

function saveState(stateDir: string, state: PipelineState): void {
  fs.mkdirSync(stateDir, { recursive: true });
  const statePath = path.join(stateDir, `pipeline_state_${state.ticketId}.json`);
  state.lastUpdated = new Date().toISOString();
  fs.writeFileSync(statePath, JSON.stringify(state, null, 2));
  console.log(`Checkpoint saved: ${statePath}`);
}

function inspectCheckpoint(artifactDir: string, stateDir: string, ticketId: string): void {
  const state = loadState(stateDir, ticketId);
  if (!state) {
    console.log(`No checkpoint found for ${ticketId}. Pipeline not started.`);
    return;
  }

  console.log(`\nPipeline State: ${ticketId}`);
  console.log(`Current phase: ${state.currentPhase}`);
  console.log(`Completed phases: ${state.completedPhases.join(', ') || 'none'}`);
  console.log(`Gates mode: ${state.gatesMode}`);
  console.log(`Last updated: ${state.lastUpdated}`);
  console.log('\nArtifacts on disk:');

  for (const [key, filename] of Object.entries(PHASE_ARTIFACTS)) {
    const artifactPath = path.join(artifactDir, filename);
    const exists = fs.existsSync(artifactPath);
    const stateHas = key in state.artifacts;
    const status = exists ? '✅' : stateHas ? '⚠️  (state says done, file missing)' : '—';
    console.log(`  ${key}: ${status} ${filename}`);
  }
}

function initState(ticketId: string): PipelineState {
  return {
    ticketId,
    currentPhase: 0,
    completedPhases: [],
    gatesMode: false,
    lastUpdated: new Date().toISOString(),
    artifacts: {},
  };
}

const args = process.argv.slice(2);
const ticketArg = args.find(a => a.startsWith('--ticket='));
const action = args.find(a => !a.startsWith('--')) ?? 'inspect';

if (ticketArg) {
  const ticketId = ticketArg.slice('--ticket='.length);
  const artifactDir = path.join(process.cwd(), 'docs', 'artifacts', ticketId);
  const stateDir = path.join(process.cwd(), 'docs', 'artifacts', ticketId, '.state');

  if (action === 'init') {
    const state = initState(ticketId);
    saveState(stateDir, state);
  } else if (action === 'inspect') {
    inspectCheckpoint(artifactDir, stateDir, ticketId);
  }
}

export { PipelineState, loadState, saveState, inspectCheckpoint, initState };
