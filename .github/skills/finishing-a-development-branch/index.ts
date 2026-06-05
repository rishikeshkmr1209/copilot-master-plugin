/**
 * Finishing a Development Branch — index.ts
 * Runs pre-PR quality gate checklist.
 */

import { execSync, spawnSync } from 'child_process';
import * as path from 'path';

interface GateResult {
  name: string;
  passed: boolean;
  message: string;
}

function runTests(projectRoot: string): GateResult {
  const result = spawnSync('npm', ['test', '--', '--coverage', '--passWithNoTests'], {
    cwd: projectRoot,
    encoding: 'utf8',
  });
  const passed = result.status === 0;
  return {
    name: 'Tests',
    passed,
    message: passed ? 'All tests pass' : result.stderr?.split('\n').slice(-5).join('\n') ?? 'Tests failed',
  };
}

function runTsc(projectRoot: string): GateResult {
  const result = spawnSync('npx', ['tsc', '--noEmit'], {
    cwd: projectRoot,
    encoding: 'utf8',
  });
  const passed = result.status === 0;
  return {
    name: 'TypeScript',
    passed,
    message: passed ? '0 type errors' : result.stdout ?? 'Type errors found',
  };
}

function runLint(projectRoot: string): GateResult {
  const result = spawnSync('npm', ['run', 'lint'], {
    cwd: projectRoot,
    encoding: 'utf8',
  });
  const passed = result.status === 0;
  return {
    name: 'Lint',
    passed,
    message: passed ? '0 ESLint errors' : result.stdout ?? 'Lint errors found',
  };
}

function checkBranchName(): GateResult {
  try {
    const branch = execSync('git rev-parse --abbrev-ref HEAD', { encoding: 'utf8' }).trim();
    const hasTicket = /^[A-Z]+-\d+/.test(branch);
    return {
      name: 'Branch Hygiene',
      passed: hasTicket,
      message: hasTicket ? `Branch name OK: ${branch}` : `Branch name missing Jira ID: ${branch}`,
    };
  } catch {
    return { name: 'Branch Hygiene', passed: false, message: 'Could not determine branch name' };
  }
}

function printReport(gates: GateResult[]): void {
  console.log('\n## Branch Readiness Report\n');
  let allPass = true;
  for (const gate of gates) {
    const icon = gate.passed ? '✅' : '❌';
    console.log(`${icon} ${gate.name}: ${gate.message}`);
    if (!gate.passed) allPass = false;
  }
  console.log(`\n### Verdict: ${allPass ? 'READY FOR PR' : 'BLOCKED — fix failures above'}`);
}

const args = process.argv.slice(2);
if (args.includes('--run')) {
  const projectRoot = process.cwd();
  const gates: GateResult[] = [
    runTests(projectRoot),
    runTsc(projectRoot),
    runLint(projectRoot),
    checkBranchName(),
  ];
  printReport(gates);
  const allPass = gates.every(g => g.passed);
  process.exit(allPass ? 0 : 1);
}

export { GateResult, runTests, runTsc, runLint, checkBranchName, printReport };
