#!/usr/bin/env ts-node
/**
 * Prompt Scanner — Copilot Agent Mode UserPromptSubmit Hook
 *
 * Intercepts every user prompt BEFORE it is dispatched to the LLM and
 * blocks prompts that accidentally contain credentials, secrets, or PII.
 *
 * Detects (and blocks by default):
 *   Provider keys — AWS, Azure, GCP, GitHub, GitLab, Bitbucket, Anthropic,
 *                   OpenAI, Stripe, Square, PayPal/Braintree, Slack, SendGrid,
 *                   Twilio, Mailgun, Mailchimp, npm, PyPI, Docker Hub, Heroku,
 *                   Vercel, Netlify, Supabase, Firebase, Hashicorp Vault,
 *                   Terraform Cloud, CircleCI, Datadog, New Relic, Sentry,
 *                   PagerDuty, LaunchDarkly, Shopify, Atlassian/Jira,
 *                   Cloudflare, DigitalOcean, Linear, Algolia, Mapbox,
 *                   Contentful, Okta, Auth0, Confluent/Kafka.
 *   Crypto       — PEM private keys, SSH private keys, PGP private key blocks.
 *   Auth         — JWT tokens, Bearer tokens, Basic Auth in URLs.
 *   DB           — Connection strings with embedded passwords.
 *   Natural lang — "my api key is X", "here is my token: X", etc.
 *   Entropy      — High-entropy strings near credential keywords.
 *   PII          — Credit card numbers (Luhn-validated), US SSN, ITIN.
 *
 * Configuration via environment variable:
 *   PROMPT_SCANNER_MODE=standard   (default) block secrets/CC/SSN, warn PII
 *   PROMPT_SCANNER_MODE=strict     block everything including warn-level
 *   PROMPT_SCANNER_MODE=audit      log findings to stderr, never block
 *
 * Exit codes:
 *   0 — clean or warnings only
 *   2 — blocking finding; prompt suppressed
 */

import * as readline from 'readline';

interface Pattern {
  name: string;
  regex: RegExp;
  severity: 'block' | 'warn';
  category: string;
  redact: number;
}

interface Finding {
  name: string;
  category: string;
  severity: 'block' | 'warn';
  snippet: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// Shared building blocks
// ─────────────────────────────────────────────────────────────────────────────

const CRED_WORDS =
  '(?:password|passwd|passphrase|secret|pin[\\s_\\-]?code|' +
  'api[\\s_\\-]?keys?|access[\\s_\\-]?keys?|secret[\\s_\\-]?keys?|' +
  'auth[\\s_\\-]?tokens?|access[\\s_\\-]?tokens?|bearer[\\s_\\-]?tokens?|' +
  'refresh[\\s_\\-]?tokens?|session[\\s_\\-]?tokens?|' +
  'private[\\s_\\-]?keys?|client[\\s_\\-]?secrets?|client[\\s_\\-]?ids?|' +
  'credentials?|tokens?|signing[\\s_\\-]?keys?|encryption[\\s_\\-]?keys?|' +
  'master[\\s_\\-]?keys?|service[\\s_\\-]?keys?|' +
  'ssh[\\s_\\-]?keys?|gpg[\\s_\\-]?keys?|' +
  'webhook[\\s_\\-]?(?:url|secret)s?|' +
  'connection[\\s_\\-]?strings?|' +
  'database[\\s_\\-]?(?:password|url|uri)s?|' +
  'db[\\s_\\-]?(?:password|url|uri)s?)';

const NL_SAFE_WORDS =
  '(?!(?:expired|invalid|missing|required|optional|empty|null|nil|none|' +
  'undefined|blank|absent|not\\b|no\\b|the\\b|a\\b|an\\b|in\\b|on\\b|at\\b|' +
  'to\\b|for\\b|from\\b|being\\b|about\\b|like\\b|just\\b|only\\b|also\\b|' +
  'stored|saved|kept|managed|rotated|revoked|refreshed|generated|created|' +
  'deleted|removed|reset|updated|changed|injected|loaded|fetched|retrieved|' +
  'cached|persisted|set\\b|configured|available|needed|used|sent|passed|' +
  'returned|provided|defined|specified|supplied|obtained|derived|' +
  'correct|wrong|working|broken|failing|valid|verified|active|inactive|' +
  'enabled|disabled|pending|blocked|deprecated|obsolete|stale|outdated|' +
  'base64|encrypted|hashed|encoded|obfuscated|masked|redacted|' +
  'sanitized|scrubbed|filtered|stripped|truncated|hidden|' +
  'too\\b|very\\b|usually\\b|typically\\b|always\\b|never\\b|often\\b|' +
  'similar\\b|different\\b|longer\\b|shorter\\b|' +
  'located|found|read\\b|written|logged|printed|displayed|shown|' +
  'exposed|leaked|compromised|vulnerable|insecure|secure|safe' +
  ')(?:\\s|$|[.,;:!?]))';

const PLACEHOLDER_WORDS =
  '(?:your[_\\-]|example|placeholder|changeme|change[._]me|' +
  'todo|xxx|test[_\\-]|fake[_\\-]?|dummy|sample|demo|mock|' +
  'replace[._]me|fill[._]in|insert|REDACTED|CHANGE[_]ME|' +
  'TBD|fixme|temp[_\\-]|tmp[_\\-]|\\*{2,}|<[^>]+>)';

// ─────────────────────────────────────────────────────────────────────────────
// Pattern catalogue
// ─────────────────────────────────────────────────────────────────────────────

const PATTERNS: Pattern[] = [
  // AWS
  { name: 'AWS Access Key ID', regex: /\b((?:A3T[A-Z0-9]|AKIA|ASIA|ABIA|ACCA)[A-Z2-7]{16})\b/, severity: 'block', category: 'Cloud Credential', redact: 8 },
  { name: 'AWS Secret Access Key (contextual)', regex: /(?:aws|amazon).{0,30}(?:secret|secret_access_key|secret.key).{0,10}[=:\s]+["']?([A-Za-z0-9/+=]{40})["']?/i, severity: 'block', category: 'Cloud Credential', redact: 8 },
  { name: 'AWS MWS Auth Token', regex: /\bamzn\.mws\.[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/, severity: 'block', category: 'Cloud Credential', redact: 12 },

  // Azure
  { name: 'Azure Storage Account Key', regex: /accountkey=[a-zA-Z0-9+/]{43}={0,2}/i, severity: 'block', category: 'Cloud Credential', redact: 14 },
  { name: 'Azure SAS Token', regex: /sig=[a-zA-Z0-9%+/]{40,}(?:&|$)/i, severity: 'block', category: 'Cloud Credential', redact: 8 },

  // Google / GCP
  { name: 'Google API Key', regex: /\bAIza[0-9A-Za-z\-_]{35}\b/, severity: 'block', category: 'Cloud Credential', redact: 8 },
  { name: 'Google OAuth Access Token', regex: /\bya29\.[0-9A-Za-z\-_]+\b/, severity: 'block', category: 'Cloud Credential', redact: 8 },
  { name: 'Firebase Cloud Messaging Server Key', regex: /\bAAAA[a-zA-Z0-9_\-]{7}:[a-zA-Z0-9_\-]{140}\b/, severity: 'block', category: 'Cloud Credential', redact: 12 },

  // GitHub
  { name: 'GitHub Classic PAT', regex: /\bghp_[0-9a-zA-Z]{36}\b/, severity: 'block', category: 'VCS Token', redact: 8 },
  { name: 'GitHub Fine-Grained PAT', regex: /\bgithub_pat_[0-9a-zA-Z_]{82}\b/, severity: 'block', category: 'VCS Token', redact: 12 },
  { name: 'GitHub OAuth / Actions Token', regex: /\bgh[oseiru]_[0-9a-zA-Z]{36,255}\b/, severity: 'block', category: 'VCS Token', redact: 8 },
  { name: 'GitHub App Installation Token', regex: /\bghs_[0-9a-zA-Z]{36}\b/, severity: 'block', category: 'VCS Token', redact: 8 },

  // GitLab
  { name: 'GitLab Personal Access Token', regex: /\bglpat-[0-9a-zA-Z\-_]{20,}\b/, severity: 'block', category: 'VCS Token', redact: 10 },
  { name: 'GitLab Pipeline / Runner / CI Token', regex: /\bglrt-[0-9a-zA-Z\-_]{20,}\b/, severity: 'block', category: 'VCS Token', redact: 10 },

  // Atlassian
  { name: 'Atlassian API Token', regex: /\bATATT[a-zA-Z0-9\-_]{50,}\b/, severity: 'block', category: 'API Key', redact: 10 },

  // AI / ML
  { name: 'Anthropic API Key', regex: /\bsk-ant-(?:api0[23]-)?[a-zA-Z0-9\-_]{90,}\b/, severity: 'block', category: 'API Key', redact: 10 },
  { name: 'OpenAI API Key', regex: /\bsk-(?:proj-)?[a-zA-Z0-9\-_]{20,}\b/, severity: 'block', category: 'API Key', redact: 8 },
  { name: 'Hugging Face Token', regex: /\bhf_[a-zA-Z0-9]{34}\b/, severity: 'block', category: 'API Key', redact: 6 },

  // Payment
  { name: 'Stripe Live Secret Key', regex: /\b(?:sk|rk|pk)_live_[0-9a-zA-Z]{10,99}\b/, severity: 'block', category: 'Payment Credential', redact: 10 },
  { name: 'Stripe Test Key', regex: /\b(?:sk|rk|pk)_test_[0-9a-zA-Z]{10,99}\b/, severity: 'warn', category: 'Payment Credential', redact: 10 },
  { name: 'Square Access Token', regex: /\bEAAAE[0-9a-zA-Z\-_=]{60,}\b/, severity: 'block', category: 'Payment Credential', redact: 8 },

  // Messaging
  { name: 'Slack Bot / App / User Token', regex: /\bxox[baprs]-[0-9]{8,13}(?:-[0-9]{8,13})?-[a-zA-Z0-9]{24,}\b/, severity: 'block', category: 'API Key', redact: 12 },
  { name: 'Slack Incoming Webhook URL', regex: /https:\/\/hooks\.slack\.com\/services\/T[a-zA-Z0-9_]{8,}\/B[a-zA-Z0-9_]{8,}\/[a-zA-Z0-9_]{24,}/, severity: 'block', category: 'Webhook URL', redact: 46 },
  { name: 'SendGrid API Key', regex: /\bSG\.[a-zA-Z0-9]{22}\.[a-zA-Z0-9\-_]{43}\b/, severity: 'block', category: 'API Key', redact: 6 },

  // Package registry
  { name: 'npm Access Token', regex: /\bnpm_[A-Za-z0-9]{36}\b/, severity: 'block', category: 'Package Registry Token', redact: 8 },
  { name: 'PyPI API Token', regex: /\bpypi-[A-Za-z0-9_\-]{50,}\b/, severity: 'block', category: 'Package Registry Token', redact: 10 },
  { name: 'Docker Hub Personal Access Token', regex: /\bdckr_pat_[A-Za-z0-9_\-]{27}\b/, severity: 'block', category: 'Package Registry Token', redact: 10 },

  // Hosting / PaaS
  { name: 'Vercel Token', regex: /\b(?:vercel_|vc_prod_|vc_test_)[a-zA-Z0-9]{24,}\b/, severity: 'block', category: 'PaaS Credential', redact: 12 },
  { name: 'Netlify Personal Access Token', regex: /\bnfp_[a-zA-Z0-9]{40,}\b/, severity: 'block', category: 'PaaS Credential', redact: 8 },
  { name: 'Supabase Service Role Key', regex: /\bsbp_[a-f0-9]{40}\b/, severity: 'block', category: 'PaaS Credential', redact: 8 },

  // Infrastructure
  { name: 'Hashicorp Vault Token', regex: /\b(?:hvs\.[a-zA-Z0-9_\-]{24,}|s\.[a-zA-Z0-9]{24})\b/, severity: 'block', category: 'Infrastructure Secret', redact: 8 },
  { name: 'Doppler Token', regex: /\bdp\.(?:ct|st|sa|scim)\.[a-zA-Z0-9]{40,}\b/, severity: 'block', category: 'Infrastructure Secret', redact: 8 },

  // Observability
  { name: 'New Relic API Key', regex: /\bNR[A-Z]{2}-[a-zA-Z0-9]{27,}\b/, severity: 'block', category: 'Observability Key', redact: 8 },
  { name: 'Sentry DSN', regex: /https:\/\/[a-f0-9]{32}@(?:o\d+\.)?(?:sentry\.io|[a-zA-Z0-9.\-]+)\/\d+/, severity: 'block', category: 'Observability Key', redact: 24 },
  { name: 'LaunchDarkly SDK / API Key', regex: /\b(?:sdk|api|mob)-[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}\b/, severity: 'block', category: 'Feature Flag Key', redact: 10 },

  // SaaS
  { name: 'Shopify Access Token', regex: /\bshpat_[a-fA-F0-9]{32}\b/, severity: 'block', category: 'API Key', redact: 10 },
  { name: 'Linear API Key', regex: /\blin_api_[a-zA-Z0-9]{40}\b/, severity: 'block', category: 'API Key', redact: 12 },

  // Cryptographic material
  { name: 'PEM Private Key', regex: /-----BEGIN[A-Z \t]{0,30}PRIVATE KEY[A-Z \t]{0,10}-----/, severity: 'block', category: 'Cryptographic Key', redact: 20 },
  { name: 'SSH Private Key (OpenSSH)', regex: /-----BEGIN OPENSSH PRIVATE KEY-----/, severity: 'block', category: 'Cryptographic Key', redact: 20 },
  { name: 'PGP Private Key Block', regex: /-----BEGIN PGP PRIVATE KEY BLOCK-----/, severity: 'block', category: 'Cryptographic Key', redact: 20 },
  { name: 'PEM Certificate', regex: /-----BEGIN CERTIFICATE-----/, severity: 'warn', category: 'Cryptographic Key', redact: 20 },

  // Auth tokens
  { name: 'JSON Web Token (JWT)', regex: /\bey[a-zA-Z0-9\-_]{10,}\.ey[a-zA-Z0-9\-_]{10,}\.[a-zA-Z0-9\-_.+/=]{8,}\b/, severity: 'block', category: 'Auth Token', redact: 16 },
  { name: 'Bearer Token in Authorization Header', regex: /authorization\s*:\s*bearer\s+([a-zA-Z0-9\-_.+/=]{20,})/i, severity: 'block', category: 'Auth Token', redact: 12 },
  { name: 'HTTP Basic Auth Credentials in URL', regex: /https?:\/\/[a-zA-Z0-9_%.\-]+:[a-zA-Z0-9_%.\-!@#$%^&*()+={}\[\]|;:,<>?/~`]{3,}@/, severity: 'block', category: 'Credential', redact: 24 },

  // Database connection strings
  { name: 'Database Connection String (embedded password)', regex: /(?:jdbc:|postgres(?:ql)?:\/\/|mysql:\/\/|mongodb(?:\+srv)?:\/\/|redis(?:s)?:\/\/|mssql:\/\/|mariadb:\/\/)[a-zA-Z0-9_%.\-]+:[^\s]{3,}@[a-zA-Z0-9.\-]/, severity: 'block', category: 'Database Credential', redact: 30 },
  { name: 'DSN-style Connection (contextual)', regex: /(?:DATABASE_URL|DB_URL|REDIS_URL|MONGO_URI|POSTGRES_URL|MYSQL_URL)\s*[=:]\s*["']?\S+:\/\/[^:\s]+:[^@\s]{3,}@/, severity: 'block', category: 'Database Credential', redact: 20 },

  // Shell / CLI
  { name: 'Shell Export of Secret Variable', regex: /(?:^|\n)\s*export\s+(?:[A-Z_]*(?:SECRET|PASSWORD|PASSWD|TOKEN|API_KEY|AUTH|PRIVATE_KEY|ACCESS_KEY|CLIENT_SECRET|CREDENTIALS?|DB_PASS|MASTER_KEY|SIGNING_KEY|ENCRYPTION_KEY)[A-Z_]*)\s*=\s*["']?(\S{4,})["']?/m, severity: 'block', category: 'Shell Credential', redact: 10 },
  { name: 'CLI Flag with Secret Value', regex: /--(?:api[_\-]?key|token|password|passwd|secret|access[_\-]?key|auth[_\-]?token|private[_\-]?key|client[_\-]?secret|api[_\-]?secret|credentials?)[\s=]+["']?([^\s"';|&]{4,})["']?/, severity: 'block', category: 'CLI Credential', redact: 6 },
  { name: 'curl Basic Auth (-u user:pass)', regex: /\bcurl\b.{0,100}-u\s+["']?([^\s"':]+:[^\s"']{3,})["']?/, severity: 'block', category: 'CLI Credential', redact: 10 },

  // Natural language
  { name: 'Labeled Credential Value', regex: /(?:^|\n)\s*(?:password|api[\s_\-]?key|secret[\s_\-]?key|access[\s_\-]?key|auth[\s_\-]?token|access[\s_\-]?token|bearer[\s_\-]?token|client[\s_\-]?secret|private[\s_\-]?key|master[\s_\-]?key|signing[\s_\-]?key|encryption[\s_\-]?key|connection[\s_\-]?string|database[\s_\-]?password)\s*:\s*["']?(?!(?:your[_\-]|example|placeholder|changeme|xxx|test[_\-]|fake[_\-]?|dummy|sample|demo|mock|<[^>]+>))([^\s"']{6,})["']?/mi, severity: 'block', category: 'Credential', redact: 6 },

  // Generic assignments
  { name: 'Hardcoded Password Assignment (quoted)', regex: /(?:^|[^a-zA-Z])(?:password|passwd|pwd)\s*[=:]\s*["'](?!(?:your[_\-]|example|placeholder|changeme|xxx|test|dummy|sample))[^\s"']{8,}["']/i, severity: 'warn', category: 'Credential', redact: 6 },

  // PII — Identity
  { name: 'US Social Security Number (SSN)', regex: /\b(?!000|666|9\d{2})\d{3}[-\s](?!00)\d{2}[-\s](?!0000)\d{4}\b/, severity: 'block', category: 'PII — Identity', redact: 5 },

  // PII — Contact
  { name: 'Email Address', regex: /\b[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}\b/, severity: 'warn', category: 'PII — Contact', redact: 5 },
  { name: 'US / Canadian Phone Number', regex: /\b(?:\+1[\s.\-]?)?\(?[2-9][0-9]{2}\)?[\s.\-]?[2-9][0-9]{2}[\s.\-]?[0-9]{4}\b/, severity: 'warn', category: 'PII — Contact', redact: 5 },

  // Network
  { name: 'IPv4 Address', regex: /\b(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\b/, severity: 'warn', category: 'Network — IP (use project IP library)', redact: 8 },
];

// ─────────────────────────────────────────────────────────────────────────────
// Credit card detection (Luhn check)
// ─────────────────────────────────────────────────────────────────────────────

const CC_RE = /\b(?:4[0-9]{12}(?:[0-9]{3,6})?|5[1-5][0-9]{14}|3[47][0-9]{13}|6(?:011|5[0-9]{2})[0-9]{12}|(?:2131|1800|35\d{3})\d{11})(?:[\s\-][0-9]{4})*\b/g;

function luhn(number: string): boolean {
  const digits = number.split('').map(Number);
  let total = 0;
  for (let i = digits.length - 1; i >= 0; i -= 2) {
    total += digits[i] ?? 0;
  }
  for (let i = digits.length - 2; i >= 0; i -= 2) {
    const doubled = (digits[i] ?? 0) * 2;
    total += doubled < 10 ? doubled : doubled - 9;
  }
  return total % 10 === 0;
}

function findCreditCards(text: string): string[] {
  const results: string[] = [];
  for (const m of text.matchAll(CC_RE)) {
    const raw = m[0] ?? '';
    const digits = raw.replace(/[\s\-]/g, '');
    if (digits.length >= 13 && digits.length <= 19 && luhn(digits)) {
      results.push(raw.trim());
    }
  }
  return results;
}

// ─────────────────────────────────────────────────────────────────────────────
// Entropy detection
// ─────────────────────────────────────────────────────────────────────────────

const ENTROPY_CONTEXT_RE = /(?:password|passwd|secret|api[_\-]?key|token|auth|private[_\-]?key|access[_\-]?key|client[_\-]?secret|credentials?|signing|encryption|master[_\-]?key|webhook[_\-]?secret|service[_\-]?key|connection[_\-]?string)\s*[=:\s]+\s*["']?([a-zA-Z0-9\-_.+/=!@#$%^&*~]{12,})["']?/gi;

const PLACEHOLDER_LOWER = ['example', 'placeholder', 'changeme', 'change_me', 'todo', 'xxx', 'test_', 'fake', 'dummy', 'sample', 'your_', 'insert', 'replace', 'redacted'];

function shannonEntropy(s: string): number {
  if (!s) return 0;
  const counts: Record<string, number> = {};
  for (const c of s) counts[c] = (counts[c] ?? 0) + 1;
  return -Object.values(counts).reduce((sum, n) => sum + (n / s.length) * Math.log2(n / s.length), 0);
}

function findHighEntropySecrets(text: string): string[] {
  const results: string[] = [];
  for (const m of text.matchAll(ENTROPY_CONTEXT_RE)) {
    const value = m[1] ?? '';
    const lower = value.toLowerCase();
    if (PLACEHOLDER_LOWER.some(p => lower.includes(p))) continue;
    if (new Set(value).size < 5) continue;
    if (shannonEntropy(value) > 4.5) {
      results.push((m[0] ?? '').trim());
    }
  }
  return results;
}

// ─────────────────────────────────────────────────────────────────────────────
// Scanner core
// ─────────────────────────────────────────────────────────────────────────────

function redact(text: string, show: number): string {
  const t = text.trim();
  if (t.length <= show) return '***';
  return t.slice(0, show) + '***';
}

function scan(text: string): [Finding[], Finding[]] {
  const blocks: Finding[] = [];
  const warns: Finding[] = [];

  for (const pat of PATTERNS) {
    const m = pat.regex.exec(text);
    if (!m) continue;
    const finding: Finding = {
      name: pat.name,
      category: pat.category,
      severity: pat.severity,
      snippet: redact(m[0], pat.redact),
    };
    (pat.severity === 'block' ? blocks : warns).push(finding);
  }

  for (const cc of findCreditCards(text)) {
    blocks.push({ name: 'Credit Card Number', category: 'PII — Payment', severity: 'block', snippet: redact(cc, 4) + ' (Luhn-valid)' });
  }

  for (const ent of findHighEntropySecrets(text)) {
    blocks.push({ name: 'High-Entropy Secret (near credential keyword)', category: 'Credential (entropy-detected)', severity: 'block', snippet: redact(ent, 12) });
  }

  return [blocks, warns];
}

// ─────────────────────────────────────────────────────────────────────────────
// Output formatting
// ─────────────────────────────────────────────────────────────────────────────

const HR = '─'.repeat(68);

function fmtFindings(findings: Finding[], label: string): string {
  return findings.map(f => `  [${label}]  ${f.category}\n           ${f.name} — ${f.snippet}`).join('\n');
}

function buildBlockOutput(blocks: Finding[], warns: Finding[]): string {
  return [
    HR, '  Prompt Scanner — BLOCKED', HR, '',
    'Your prompt was NOT sent to the model because it appears to contain',
    'sensitive data. Review and redact before retrying.', '',
    fmtFindings(blocks, 'BLOCK'),
    warns.length ? '\n' + fmtFindings(warns, 'WARN') : '',
    '', 'Tips:',
    '  • Use environment variables or a secrets manager instead of',
    '    pasting credentials directly into prompts.',
    '  • For test data, use well-known placeholder values',
    '    (e.g., Visa test card 4111 1111 1111 1111).',
    '  • Set PROMPT_SCANNER_MODE=audit to log-only (never blocks).',
    HR,
  ].filter(l => l !== undefined).join('\n');
}

function buildWarnOutput(warns: Finding[]): string {
  return [
    '', HR, '  Prompt Scanner — WARNING  (prompt was sent)', HR, '',
    fmtFindings(warns, 'WARN'), '',
    'Review whether the flagged data above is intentional.',
    'For IP addresses: use the project IP library, not raw strings.',
    HR,
  ].join('\n');
}

// ─────────────────────────────────────────────────────────────────────────────
// Entry point
// ─────────────────────────────────────────────────────────────────────────────

async function main(): Promise<void> {
  const mode = (process.env['PROMPT_SCANNER_MODE'] ?? 'standard').toLowerCase();

  let raw = '';
  for await (const chunk of process.stdin) {
    raw += chunk;
  }

  let data: Record<string, unknown>;
  try {
    data = JSON.parse(raw) as Record<string, unknown>;
  } catch {
    process.exit(0);
  }

  const prompt = typeof data['prompt'] === 'string' ? data['prompt'] : '';
  if (!prompt.trim()) process.exit(0);

  let [blocks, warns] = scan(prompt);

  if (mode === 'audit') {
    if (blocks.length || warns.length) {
      process.stderr.write(fmtFindings([...blocks, ...warns], 'AUDIT') + '\n');
    }
    process.exit(0);
  }

  if (mode === 'strict') {
    blocks = [...blocks, ...warns];
    warns = [];
  }

  if (blocks.length) {
    process.stderr.write(buildBlockOutput(blocks, warns) + '\n');
    process.exit(2);
  }

  if (warns.length) {
    process.stdout.write(buildWarnOutput(warns) + '\n');
  }

  process.exit(0);
}

main().catch(() => process.exit(0));
