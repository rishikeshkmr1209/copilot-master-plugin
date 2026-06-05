/**
 * Session Learnings — index.ts
 * Appends captured session learnings to copilot-instructions.md.
 */

import * as fs from 'fs';
import * as path from 'path';

interface Learning {
  category: 'Behavioral' | 'Convention' | 'Constraint' | 'Tool';
  rule: string;
  why?: string;
}

function findInstructionsFile(startDir: string): string | null {
  let dir = startDir;
  while (true) {
    const candidate = path.join(dir, 'copilot-instructions.md');
    if (fs.existsSync(candidate)) return candidate;
    const parent = path.dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

function isDuplicate(content: string, rule: string): boolean {
  const normalized = rule.toLowerCase().replace(/[^a-z0-9]/g, ' ').trim();
  const contentNorm = content.toLowerCase();
  const words = normalized.split(/\s+/).filter(w => w.length > 4);
  const matchCount = words.filter(w => contentNorm.includes(w)).length;
  return matchCount >= Math.ceil(words.length * 0.7);
}

function appendLearning(instructionsPath: string, learning: Learning): 'added' | 'duplicate' {
  let content = fs.readFileSync(instructionsPath, 'utf8');

  if (isDuplicate(content, learning.rule)) {
    return 'duplicate';
  }

  const whyNote = learning.why ? ` (Why: ${learning.why})` : '';
  const line = `- [${learning.category}] ${learning.rule}${whyNote}`;

  const projectSection = '\n## Project-Specific Notes\n';
  if (!content.includes('## Project-Specific Notes')) {
    content += `${projectSection}\n${line}\n`;
  } else {
    content = content.replace(
      /(## Project-Specific Notes\n)/,
      `$1\n${line}\n`
    );
  }

  fs.writeFileSync(instructionsPath, content);
  return 'added';
}

const args = process.argv.slice(2);
const ruleArg = args.find(a => a.startsWith('--rule='));
const categoryArg = args.find(a => a.startsWith('--category='));

if (ruleArg) {
  const instructionsPath = findInstructionsFile(process.cwd());
  if (!instructionsPath) {
    console.error('ERROR: copilot-instructions.md not found in directory tree');
    process.exit(1);
  }

  const learning: Learning = {
    category: (categoryArg?.slice('--category='.length) as Learning['category']) ?? 'Behavioral',
    rule: ruleArg.slice('--rule='.length),
  };

  const result = appendLearning(instructionsPath, learning);
  if (result === 'added') {
    console.log(`Learning added to: ${instructionsPath}`);
    console.log(`Rule: ${learning.rule}`);
  } else {
    console.log('Skipped — similar rule already exists in copilot-instructions.md');
  }
}

export { Learning, findInstructionsFile, isDuplicate, appendLearning };
