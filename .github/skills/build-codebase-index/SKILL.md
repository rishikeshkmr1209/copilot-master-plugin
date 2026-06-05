---
name: build-codebase-index
description: Use when user says "build codebase index", "index the codebase", "refresh the index", "update the repo map", or when exploration is needed across a large unfamiliar codebase. Builds .copilot/codebase-index/ files for fast targeted exploration.
---

# Build Codebase Index

Scan the codebase and produce a compact index for fast, targeted future exploration.

## Output Files

### `.copilot/codebase-index/repo-map.md`

A human-readable map ranked by importance:

```markdown
# Repo Map — <project name>

## Entry Points
- `src/index.ts` — main application entry, starts HTTP server
- `src/cli.ts` — CLI entry point

## Core Services
- `src/services/user-service.ts` — UserService: createUser, findUser, updateUser
- `src/services/auth-service.ts` — AuthService: login, logout, refreshToken

## Repositories / Data Access
- `src/repositories/user-repo.ts` — UserRepository: findById, findByEmail, save

## API Routes
- `src/routes/users.ts` — GET /users, POST /users, DELETE /users/:id
- `src/routes/auth.ts` — POST /auth/login, POST /auth/logout

## Configuration
- `src/config/index.ts` — environment config loader
- `config/phase-artifact-map.json` — SDLC phase artifact definitions

## Tests
- `src/__tests__/` — Jest unit tests
- `e2e/` — Playwright E2E tests
```

### `.copilot/codebase-index/index.json`

Machine-readable index for keyword lookup:

```json
{
  "version": "1.0",
  "generated": "2026-01-01T00:00:00Z",
  "modules": {
    "UserService": {
      "file": "src/services/user-service.ts",
      "exports": ["UserService", "createUser", "findUser"],
      "dependencies": ["user-repo.ts", "auth-service.ts"]
    }
  },
  "keywords": {
    "authentication": ["src/services/auth-service.ts", "src/middleware/auth.ts"],
    "database": ["src/repositories/", "src/db/"]
  }
}
```

## Scanning Procedure

1. Find all `.ts`, `.js`, `.json` files (excluding `node_modules`, `dist`, `.git`)
2. For each `.ts`/`.js` file, extract exported symbols using regex
3. Identify entry points (files imported by nothing else, or named `index.ts`)
4. Detect API routes (Express `router.get/post/put/delete` patterns)
5. Build dependency graph from import statements
6. Rank files by: (inbound imports + export count + file size)
7. Write `repo-map.md` and `index.json`

## When to Rebuild

Rebuild the index when:
- Significant new modules added
- Directory structure changed
- Running in an unfamiliar codebase for the first time

## Evaluation

| Scenario | Input | Expected behavior |
|----------|-------|-------------------|
| Fresh codebase | No index exists | Build full index, report file count |
| Existing index | Index older than 7 days | Warn and rebuild |
| Small project | < 20 files | Build index, note it may not be needed |
