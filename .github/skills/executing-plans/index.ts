/**
 * Executing Plans — index.ts
 * Reads and tracks execution of .github/plans/ files.
 */

import * as fs from 'fs';
import * as path from 'path';

interface PlanStep {
  index: number;
  text: string;
  checked: boolean;
}

interface Plan {
  filePath: string;
  title: string;
  ticketId: string;
  status: string;
  steps: PlanStep[];
}

function parsePlan(filePath: string): Plan {
  const content = fs.readFileSync(filePath, 'utf8');
  const lines = content.split('\n');

  const titleMatch = lines.find(l => l.startsWith('# '));
  const title = titleMatch?.slice(2).trim() ?? 'Untitled Plan';

  const ticketMatch = content.match(/\*\*Ticket:\*\*\s+(\S+)/);
  const ticketId = ticketMatch?.[1] ?? 'UNKNOWN';

  const statusMatch = content.match(/\*\*Status:\*\*\s+(\S+)/);
  const status = statusMatch?.[1] ?? 'DRAFT';

  const steps: PlanStep[] = [];
  let idx = 0;
  for (const line of lines) {
    const checkedMatch = line.match(/^- \[x\] (.+)/i);
    const uncheckedMatch = line.match(/^- \[ \] (.+)/);
    if (checkedMatch) {
      steps.push({ index: idx++, text: checkedMatch[1] ?? '', checked: true });
    } else if (uncheckedMatch) {
      steps.push({ index: idx++, text: uncheckedMatch[1] ?? '', checked: false });
    }
  }

  return { filePath, title, ticketId, status, steps };
}

function markStepComplete(plan: Plan, stepIndex: number): void {
  let content = fs.readFileSync(plan.filePath, 'utf8');
  const step = plan.steps[stepIndex];
  if (!step) return;
  const escaped = step.text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  content = content.replace(new RegExp(`- \\[ \\] ${escaped}`), `- [x] ${step.text}`);
  fs.writeFileSync(plan.filePath, content);
}

function updatePlanStatus(plan: Plan, newStatus: string): void {
  let content = fs.readFileSync(plan.filePath, 'utf8');
  content = content.replace(/\*\*Status:\*\*\s+\S+/, `**Status:** ${newStatus}`);
  fs.writeFileSync(plan.filePath, content);
}

function printPlanStatus(plan: Plan): void {
  const done = plan.steps.filter(s => s.checked).length;
  const total = plan.steps.length;
  console.log(`\nPlan: ${plan.title}`);
  console.log(`Ticket: ${plan.ticketId} | Status: ${plan.status} | Progress: ${done}/${total}`);
  console.log('');
  for (const step of plan.steps) {
    const icon = step.checked ? '[x]' : '[ ]';
    console.log(`  ${icon} Step ${step.index + 1}: ${step.text}`);
  }
  const next = plan.steps.find(s => !s.checked);
  if (next) {
    console.log(`\nNext: Step ${next.index + 1} — ${next.text}`);
  } else {
    console.log('\nAll steps complete.');
  }
}

const args = process.argv.slice(2);
const planArg = args.find(a => a.startsWith('--plan='));

if (planArg) {
  const planPath = planArg.slice('--plan='.length);
  const absPath = path.isAbsolute(planPath) ? planPath : path.join(process.cwd(), planPath);
  if (!fs.existsSync(absPath)) {
    console.error(`ERROR: Plan file not found: ${absPath}`);
    process.exit(1);
  }
  const plan = parsePlan(absPath);
  if (plan.status === 'DRAFT') {
    console.error('ERROR: Plan status is DRAFT. Get approval before executing.');
    process.exit(1);
  }
  printPlanStatus(plan);
}

export { Plan, PlanStep, parsePlan, markStepComplete, updatePlanStatus, printPlanStatus };
