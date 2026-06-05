/**
 * Build Codebase Index — index.ts
 * Scans the project and writes .copilot/codebase-index/ files.
 */

import * as fs from 'fs';
import * as path from 'path';

interface ModuleInfo {
  file: string;
  exports: string[];
  dependencies: string[];
}

interface IndexJson {
  version: string;
  generated: string;
  modules: Record<string, ModuleInfo>;
  keywords: Record<string, string[]>;
}

const IGNORE_DIRS = new Set(['node_modules', 'dist', '.git', 'coverage', '.copilot']);
const TS_EXTENSIONS = new Set(['.ts', '.tsx', '.js', '.jsx']);

function walk(dir: string, files: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!IGNORE_DIRS.has(entry.name)) {
        walk(path.join(dir, entry.name), files);
      }
    } else if (TS_EXTENSIONS.has(path.extname(entry.name))) {
      files.push(path.join(dir, entry.name));
    }
  }
  return files;
}

function extractExports(content: string): string[] {
  const exports: string[] = [];
  const patterns = [
    /export\s+(?:default\s+)?(?:class|function|const|let|var|type|interface|enum)\s+(\w+)/g,
    /export\s+\{\s*([^}]+)\s*\}/g,
  ];
  for (const pattern of patterns) {
    let match: RegExpExecArray | null;
    while ((match = pattern.exec(content)) !== null) {
      const names = (match[1] ?? '').split(',').map(n => n.trim().split(/\s+/)[0] ?? '').filter(Boolean);
      exports.push(...names);
    }
  }
  return [...new Set(exports)];
}

function extractImports(content: string): string[] {
  const imports: string[] = [];
  const re = /from\s+['"]([^'"]+)['"]/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(content)) !== null) {
    if (match[1] && !match[1].startsWith('node:')) imports.push(match[1]);
  }
  return imports;
}

function buildIndex(projectRoot: string): void {
  const outputDir = path.join(projectRoot, '.copilot', 'codebase-index');
  fs.mkdirSync(outputDir, { recursive: true });

  const files = walk(projectRoot);
  const modules: Record<string, ModuleInfo> = {};
  const keywords: Record<string, string[]> = {
    authentication: [],
    database: [],
    api: [],
    test: [],
    config: [],
  };

  for (const file of files) {
    const rel = path.relative(projectRoot, file);
    const content = fs.readFileSync(file, 'utf8');
    const exports = extractExports(content);
    const dependencies = extractImports(content);

    if (exports.length > 0) {
      const key = path.basename(file, path.extname(file));
      modules[key] = { file: rel, exports, dependencies };
    }

    if (/auth|login|jwt|token/i.test(rel)) keywords['authentication']?.push(rel);
    if (/repo|database|migration|db\//i.test(rel)) keywords['database']?.push(rel);
    if (/route|controller|handler/i.test(rel)) keywords['api']?.push(rel);
    if (/__tests__|\.test\.|\.spec\.|e2e\//i.test(rel)) keywords['test']?.push(rel);
    if (/config|\.env|settings/i.test(rel)) keywords['config']?.push(rel);
  }

  const indexJson: IndexJson = {
    version: '1.0',
    generated: new Date().toISOString(),
    modules,
    keywords,
  };

  fs.writeFileSync(path.join(outputDir, 'index.json'), JSON.stringify(indexJson, null, 2));

  const entryPoints = files
    .filter(f => path.basename(f) === 'index.ts' || path.basename(f) === 'index.js')
    .map(f => `- \`${path.relative(projectRoot, f)}\``)
    .join('\n');

  const repoMap = [
    `# Repo Map — ${path.basename(projectRoot)}`,
    '',
    `Generated: ${new Date().toISOString()}`,
    `Files scanned: ${files.length}`,
    '',
    '## Entry Points',
    entryPoints || '(none found)',
    '',
    '## Modules with Exports',
    ...Object.entries(modules).map(
      ([name, m]) => `- \`${m.file}\` — ${m.exports.slice(0, 5).join(', ')}`
    ),
    '',
  ].join('\n');

  fs.writeFileSync(path.join(outputDir, 'repo-map.md'), repoMap);

  console.log(`Codebase index built: ${outputDir}`);
  console.log(`Files scanned: ${files.length}, modules indexed: ${Object.keys(modules).length}`);
}

const args = process.argv.slice(2);
if (args.includes('--build') || args.length === 0) {
  buildIndex(process.cwd());
}

export type { ModuleInfo, IndexJson };
export { buildIndex, walk, extractExports, extractImports };
