#!/usr/bin/env ts-node
/**
 * validate-skills.ts
 * Validates that all .github/skills/ entries have required SKILL.md and index.ts files
 * with correct YAML frontmatter.
 */

import * as fs from 'fs';
import * as path from 'path';

interface SkillValidation {
  name: string;
  dir: string;
  skillMdExists: boolean;
  indexTsExists: boolean;
  frontmatterName: string | null;
  frontmatterDescription: string | null;
  errors: string[];
}

const REQUIRED_FRONTMATTER_FIELDS = ['name', 'description'];

function parseFrontmatter(content: string): Record<string, string> {
  const match = content.match(/^---\n([\s\S]*?)\n---/);
  if (!match?.[1]) return {};
  const result: Record<string, string> = {};
  for (const line of match[1].split('\n')) {
    const colonIdx = line.indexOf(':');
    if (colonIdx === -1) continue;
    const key = line.slice(0, colonIdx).trim();
    const value = line.slice(colonIdx + 1).trim().replace(/^>$/, '').trim();
    if (key && value) result[key] = value;
  }
  return result;
}

function validateSkill(skillDir: string): SkillValidation {
  const name = path.basename(skillDir);
  const skillMdPath = path.join(skillDir, 'SKILL.md');
  const indexTsPath = path.join(skillDir, 'index.ts');

  const result: SkillValidation = {
    name,
    dir: skillDir,
    skillMdExists: fs.existsSync(skillMdPath),
    indexTsExists: fs.existsSync(indexTsPath),
    frontmatterName: null,
    frontmatterDescription: null,
    errors: [],
  };

  if (!result.skillMdExists) {
    result.errors.push('Missing SKILL.md');
  } else {
    const content = fs.readFileSync(skillMdPath, 'utf8');
    const fm = parseFrontmatter(content);

    for (const field of REQUIRED_FRONTMATTER_FIELDS) {
      if (!fm[field]) {
        result.errors.push(`SKILL.md missing frontmatter field: ${field}`);
      }
    }

    result.frontmatterName = fm['name'] ?? null;
    result.frontmatterDescription = fm['description'] ?? null;

    if (result.frontmatterName && result.frontmatterName !== name) {
      result.errors.push(
        `SKILL.md name "${result.frontmatterName}" does not match directory name "${name}"`
      );
    }

    if (!content.includes('## Evaluation')) {
      result.errors.push('SKILL.md missing ## Evaluation section');
    }
  }

  if (!result.indexTsExists) {
    result.errors.push('Missing index.ts');
  } else {
    const content = fs.readFileSync(indexTsPath, 'utf8');
    if (!content.includes('export')) {
      result.errors.push('index.ts has no exports');
    }
    if (content.includes(': any') || content.includes('<any>')) {
      result.errors.push('index.ts contains `any` type — use explicit types');
    }
  }

  return result;
}

function findSkillDirs(skillsRoot: string): string[] {
  if (!fs.existsSync(skillsRoot)) return [];
  return fs
    .readdirSync(skillsRoot, { withFileTypes: true })
    .filter(e => e.isDirectory())
    .map(e => path.join(skillsRoot, e.name));
}

function main(): void {
  const projectRoot = process.cwd();
  const skillsRoot = path.join(projectRoot, '.github', 'skills');

  console.log(`Validating skills in: ${skillsRoot}\n`);

  const skillDirs = findSkillDirs(skillsRoot);
  if (skillDirs.length === 0) {
    console.error('ERROR: No skill directories found. Expected .github/skills/<name>/');
    process.exit(1);
  }

  const results = skillDirs.map(validateSkill);
  const passed = results.filter(r => r.errors.length === 0);
  const failed = results.filter(r => r.errors.length > 0);

  for (const r of results) {
    const icon = r.errors.length === 0 ? '✅' : '❌';
    const desc = r.frontmatterDescription?.slice(0, 60) ?? '(no description)';
    console.log(`${icon} ${r.name}`);
    if (r.errors.length > 0) {
      for (const err of r.errors) {
        console.log(`     ⚠  ${err}`);
      }
    } else {
      console.log(`     ${desc}...`);
    }
  }

  console.log(`\nResults: ${passed.length} passed, ${failed.length} failed`);

  if (failed.length > 0) {
    console.error('\nValidation FAILED. Fix the errors above.');
    process.exit(1);
  } else {
    console.log('\nAll skills valid. ✅');
  }
}

main();
