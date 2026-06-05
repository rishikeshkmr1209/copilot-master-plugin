/**
 * Security Scan Skill — index.ts
 *
 * Performs OWASP Top 10 security analysis on JS/TS codebases.
 * Run via: node index.ts <path>
 */

import * as fs from 'fs';
import * as path from 'path';
import { execSync } from 'child_process';

interface SecurityFinding {
  severity: 'critical' | 'high' | 'medium' | 'low';
  category: string;
  file: string;
  line?: number;
  message: string;
  fix: string;
}

const SECRET_PATTERNS: Array<[RegExp, string]> = [
  [/\b(AKIA|ASIA|ABIA)[A-Z2-7]{16}\b/, 'AWS Access Key ID'],
  [/\bghp_[0-9a-zA-Z]{36}\b/, 'GitHub PAT'],
  [/\bsk-(?:proj-)?[a-zA-Z0-9]{20,}\b/, 'OpenAI API Key'],
  [/\bsk-ant-[a-zA-Z0-9\-_]{90,}\b/, 'Anthropic API Key'],
  [/-----BEGIN[A-Z \t]+PRIVATE KEY-----/, 'Private Key'],
  [/\bey[A-Za-z0-9\-_]{10,}\.[A-Za-z0-9\-_]{10,}\.[A-Za-z0-9\-_]+\b/, 'JWT Token'],
];

const INJECTION_PATTERNS: Array<[RegExp, string]> = [
  [/\bexec(?:Sync)?\s*\(\s*[`'"].*\$\{/, 'Command injection via template literal'],
  [/dangerouslySetInnerHTML\s*=\s*\{\s*\{/, 'Potential XSS via dangerouslySetInnerHTML'],
  [/innerHTML\s*=\s*[^'"`;]*(?:req\.|user\.|input\.)/, 'Potential XSS via innerHTML'],
  [/path\.join\([^)]*req\.(?:params|query|body)/, 'Path traversal via user-controlled path.join'],
];

function scanFile(filePath: string): SecurityFinding[] {
  const findings: SecurityFinding[] = [];
  if (!fs.existsSync(filePath)) return findings;

  const content = fs.readFileSync(filePath, 'utf8');
  const lines = content.split('\n');

  lines.forEach((line, i) => {
    const lineNum = i + 1;

    // Secret detection
    for (const [pattern, name] of SECRET_PATTERNS) {
      if (pattern.test(line) && !line.trim().startsWith('//')) {
        findings.push({
          severity: 'critical',
          category: 'OWASP A02 — Cryptographic Failures / Secret Exposure',
          file: filePath,
          line: lineNum,
          message: `Potential hardcoded ${name}`,
          fix: 'Move to environment variables or AWS Secrets Manager',
        });
      }
    }

    // Injection patterns
    for (const [pattern, desc] of INJECTION_PATTERNS) {
      if (pattern.test(line)) {
        findings.push({
          severity: 'high',
          category: 'OWASP A03 — Injection',
          file: filePath,
          line: lineNum,
          message: desc,
          fix: 'Validate and sanitize all user-controlled input before use',
        });
      }
    }

    // PII in logs
    if (/(?:console|logger)\.(?:log|info|warn|error)\s*\([^)]*(?:email|phone|ssn|password|token)\b/i.test(line)) {
      findings.push({
        severity: 'high',
        category: 'OWASP A02 — PII in Logs',
        file: filePath,
        line: lineNum,
        message: 'Potential PII logged to monitoring system',
        fix: 'Remove PII from log statements; hash identifiers before logging',
      });
    }
  });

  return findings;
}

function formatReport(findings: SecurityFinding[]): string {
  const bySeverity = { critical: [] as SecurityFinding[], high: [] as SecurityFinding[], medium: [] as SecurityFinding[], low: [] as SecurityFinding[] };
  for (const f of findings) bySeverity[f.severity].push(f);

  const lines = ['## Security Scan Report', ''];

  for (const [sev, label] of [['critical', 'Critical (immediate action required)'], ['high', 'High (fix before next release)'], ['medium', 'Medium'], ['low', 'Low / Informational']] as const) {
    lines.push(`### ${label}`);
    const items = bySeverity[sev];
    if (!items || items.length === 0) lines.push('None');
    else items.forEach(f => lines.push(`- [${f.category}] \`${f.file}${f.line ? ':' + f.line : ''}\` — ${f.message}. **Fix:** ${f.fix}`));
    lines.push('');
  }

  lines.push(`### Scan Summary`);
  lines.push(`Critical: ${bySeverity.critical.length} | High: ${bySeverity.high.length} | Medium: ${bySeverity.medium.length} | Low: ${bySeverity.low.length}`);

  return lines.join('\n');
}

const scanPath = process.argv[2];
if (scanPath) {
  const findings: SecurityFinding[] = [];
  if (fs.statSync(scanPath).isDirectory()) {
    const walk = (dir: string): void => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        if (entry.isDirectory() && !['node_modules', '.git', 'dist'].includes(entry.name)) {
          walk(path.join(dir, entry.name));
        } else if (entry.isFile() && /\.[tj]sx?$/.test(entry.name)) {
          findings.push(...scanFile(path.join(dir, entry.name)));
        }
      }
    };
    walk(scanPath);
  } else {
    findings.push(...scanFile(scanPath));
  }
  console.log(formatReport(findings));
  process.exit(findings.some(f => f.severity === 'critical') ? 1 : 0);
}

export { scanFile, formatReport };
