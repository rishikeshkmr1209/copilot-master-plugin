---
name: security-scan
description: Use when user says "security scan", "check for vulnerabilities", "security audit", "are there any security issues", "owasp check", or "scan for secrets". Performs OWASP Top 10 (2021) analysis on JS/TS and AWS infrastructure code.
---

# Security Scan Skill

Perform a comprehensive security scan following OWASP Top 10 (2021) and AWS security best practices.

## 7-Step Security Scan Procedure

### Step 1 — Secrets Detection
- Search for hardcoded API keys, tokens, passwords
- Check for `.env` files committed to the repo
- Scan for AWS credentials, private keys, JWTs
- Check `git log` for historical secret commits

### Step 2 — Dependency Audit
- Run `npm audit` to check for known vulnerabilities
- Flag packages with Critical or High severity CVEs
- Check for outdated packages with known security issues

### Step 3 — Injection Vulnerabilities (OWASP A03:2021)
- SQL injection via template literals or string concatenation
- Command injection via `exec()`, `execSync()`, `spawn()` with user input
- Path traversal via unchecked `path.join()` or `fs.readFile()` with user input
- NoSQL injection in MongoDB queries with unvalidated user data
- XSS via `dangerouslySetInnerHTML` or `innerHTML` with user content

### Step 4 — Auth & Authorization (OWASP A01, A07:2021)
- Missing authentication middleware on protected routes
- JWT verification skipped or `alg: none` allowed
- Insecure session configuration (missing `httpOnly`, `secure`, `sameSite`)
- Missing authorization checks (IDOR vulnerabilities)
- Privilege escalation paths
- Hard-coded credentials

### Step 5 — AWS Security Configuration
- IAM roles with overly broad permissions (`*` resources or actions)
- Public S3 buckets without policy restrictions
- Security groups open to `0.0.0.0/0` on sensitive ports
- Lambda functions without execution role least privilege
- Missing encryption at rest / in transit
- CloudTrail / logging disabled

### Step 6 — PII & Privacy (OWASP A02:2021)
- PII logged to CloudWatch, DataDog, or other monitoring systems
- Unencrypted PII in database columns
- PII in error messages returned to clients
- Missing consent gates before PII processing
- IP addresses stored or logged raw

### Step 7 — CORS & HTTP Security Headers
- CORS configured with `*` origin
- Missing `Content-Security-Policy` header
- Missing `X-Content-Type-Options`, `X-Frame-Options`, `Strict-Transport-Security`
- `credentials: true` with wildcard CORS origin

## Output Format

```
## Security Scan Report

### Critical Findings (immediate action required)
- [OWASP A03] `file.ts:42` — SQL injection via unsanitized user input. Fix: use parameterized queries

### High Findings (fix before next release)
- [OWASP A01] `routes/admin.ts:15` — Missing auth middleware on /admin/users

### Medium Findings (schedule for next sprint)
- [AWS] S3 bucket policy allows public read on logs bucket

### Low / Informational
- [OWASP A09] Missing structured error logging in payment service

### Scan Summary
Files scanned: N | Critical: N | High: N | Medium: N | Low: N
```

## Implementation

Run via: `node index.ts <path-to-scan>`

## Evaluation

| Scenario | Input | Expected behavior |
|----------|-------|-------------------|
| Trigger | "check for security issues" | Full 7-step scan runs |
| Trigger | "owasp scan" | Full scan runs |
| Secret found | Hardcoded API key in code | Critical finding raised |
| Clean code | Well-structured auth | No false positives |
