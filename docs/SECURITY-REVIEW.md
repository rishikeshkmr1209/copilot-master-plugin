# Security Review Practices

## Threat Model

The plugin operates as a meta-layer between developers and GitHub Copilot. Primary threats:

1. **Secret leakage** — developer accidentally pastes credentials into Copilot Chat
2. **Destructive command execution** — Copilot-generated commands that delete/corrupt data
3. **PII logging** — user data flowing into Copilot context and being logged
4. **Dependency vulnerabilities** — malicious or vulnerable npm packages
5. **Insecure generated code** — Copilot suggesting insecure patterns

## Mitigations

### Secret Leakage → `scan-prompt.ts`

60+ regex patterns covering all major providers. Shannon entropy detection catches novel secrets. Credit card Luhn validation. Natural language disclosure detection ("my API key is...").

To audit what patterns are active:
```bash
cat hooks/scan-prompt.ts | grep "name:" | head -40
```

### Destructive Commands → `guard-destructive-commands.ts`

Blocks `rm -rf` on 8 critical path prefixes, raw disk operations, filesystem formatting, and fork bombs before they execute.

### PII → `copilot-instructions.md`

Explicit prohibition on logging PII to any monitoring system. Enforced by the `security-scan` skill and the code review checklist.

### Dependencies → `npm audit`

Run before every deployment:
```bash
npm audit --audit-level=high
```

CI pipeline should fail on HIGH+ vulnerabilities.

### Generated Code → `security-scan` skill

OWASP Top 10 scan on all modified files before PR creation. The `code-review` skill includes a security section.

## Security Review Checklist (Pre-Deployment)

- [ ] `npm audit` — no HIGH/CRITICAL vulnerabilities
- [ ] Run `security-scan` skill on all modified files
- [ ] No hardcoded AWS account IDs, regions, or ARNs
- [ ] No secrets in `hooks/hooks.json` or workflow YAML
- [ ] `.env` files excluded from `.gitignore`
- [ ] IAM roles have least-privilege policies reviewed
- [ ] PII data flow traced — no PII in logs or metrics

## Responsible Disclosure

If you discover a security issue in this plugin, report it privately before publishing. Do not open a public GitHub issue for security vulnerabilities.

## Hook Security Properties

| Hook | Property | Enforcement |
|------|---------|------------|
| `scan-prompt.ts` | Fail-open (blocks only on finding) | Exit 2 on HIGH/CRITICAL findings |
| `guard-destructive-commands.ts` | Fail-closed (blocks on match) | Exit 2 on any match |
| `guard-env-files.ts` | Fail-closed (blocks on match) | Exit 2 on any `.env` file access |
| `eslint-on-save.ts` | Informational | Never blocks, only reports |
| `context-monitor.ts` | Informational | Never blocks, only warns |

## Known Limitations

1. `scan-prompt.ts` uses regex — obfuscated secrets may bypass detection
2. `guard-destructive-commands.ts` does not catch all possible destructive patterns — it targets high-risk known patterns
3. Hooks only run if the hook runner is configured — verify your VS Code extension settings
4. Shannon entropy detection may produce false positives on base64-encoded non-secret data
