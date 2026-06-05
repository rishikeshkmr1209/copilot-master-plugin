/**
 * Generate Tests Skill — index.ts
 *
 * Generates Jest unit test scaffolding for a given TypeScript source file.
 * Run via: node index.ts <source-file>
 */

import * as fs from 'fs';
import * as path from 'path';

function extractExports(content: string): string[] {
  const exports: string[] = [];
  const exportPatterns = [
    /export\s+(?:async\s+)?function\s+(\w+)/g,
    /export\s+const\s+(\w+)\s*=/g,
    /export\s+class\s+(\w+)/g,
    /export\s+(?:interface|type)\s+(\w+)/g,
  ];
  for (const pattern of exportPatterns) {
    let m: RegExpExecArray | null;
    pattern.lastIndex = 0;
    while ((m = pattern.exec(content)) !== null) {
      if (m[1]) exports.push(m[1]);
    }
  }
  return [...new Set(exports)];
}

function generateTestFile(sourcePath: string): string {
  if (!fs.existsSync(sourcePath)) {
    return `// Source file not found: ${sourcePath}\n// Create the source file first, then re-run generate-tests.\n`;
  }

  const content = fs.readFileSync(sourcePath, 'utf8');
  const exports = extractExports(content);
  const moduleName = path.basename(sourcePath, path.extname(sourcePath));
  const relPath = `./${path.relative(path.dirname(sourcePath), sourcePath).replace(/\\/g, '/')}`;

  const lines = [
    `import { describe, it, expect, beforeEach, jest } from '@jest/globals';`,
    `import { ${exports.join(', ')} } from '${relPath}';`,
    '',
    `describe('${moduleName}', () => {`,
    `  beforeEach(() => {`,
    `    jest.clearAllMocks();`,
    `  });`,
    '',
  ];

  for (const exp of exports) {
    lines.push(
      `  describe('${exp}', () => {`,
      `    it('should [describe expected behavior]', () => {`,
      `      // Arrange`,
      `      // TODO: set up test data`,
      ``,
      `      // Act`,
      `      // const result = ${exp}(/* args */);`,
      ``,
      `      // Assert`,
      `      // expect(result).toEqual(/* expected */);`,
      `      expect(true).toBe(true); // placeholder — replace with real assertion`,
      `    });`,
      ``,
      `    it('should handle edge case: [describe edge case]', () => {`,
      `      // TODO: implement edge case test`,
      `      expect(true).toBe(true); // placeholder`,
      `    });`,
      `  });`,
      ``,
    );
  }

  lines.push('});', '');

  return lines.join('\n');
}

const sourcePath = process.argv[2];
if (sourcePath) {
  const testContent = generateTestFile(sourcePath);
  const ext = path.extname(sourcePath);
  const testPath = sourcePath.replace(ext, `.test${ext}`);
  fs.writeFileSync(testPath, testContent);
  console.log(`Test file generated: ${testPath}`);
}

export { generateTestFile, extractExports };
