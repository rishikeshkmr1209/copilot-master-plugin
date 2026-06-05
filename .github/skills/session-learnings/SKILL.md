---
name: session-learnings
description: Use when user says "save learnings", "update instructions", "remember this", "add this to instructions", or at session end when patterns worth preserving were found. Captures session learnings into copilot-instructions.md.
---

# Session Learnings

Capture patterns from this session into `copilot-instructions.md` so they survive across sessions.

## When to Invoke

Invoke this skill when:
- The user explicitly corrects a behavior ("don't do X", "always do Y instead")
- The user confirms a non-obvious approach worked ("yes, exactly like that")
- A workflow or constraint was repeatedly mentioned
- A tool or convention was discovered that Copilot should know about

Don't save:
- Ephemeral task details ("we're working on the login page today")
- Things already in `copilot-instructions.md`
- One-time exceptions ("just this once, skip the test")
- Things derivable from the code itself

## Learning Categories

### Behavioral Corrections
User said NOT to do something that was done.
Example: "Stop summarizing at the end — I can read the diff."

### Confirmed Approaches
User validated a non-obvious decision.
Example: "Yes, always bundle refactors in a single PR in this repo."

### Project Constraints
New constraint discovered that isn't documented.
Example: "We can't use feature flags for this team — they don't have LaunchDarkly."

### Tool/Convention Discoveries
New tooling or convention found to be in use.
Example: "This team uses `pnpm`, not `npm`."

## How to Save

1. Read `copilot-instructions.md`
2. Find the appropriate section (Behavioral Principles, JS/TS Conventions, etc.)
3. Add a concise bullet point — one line, actionable
4. If no section fits, add a new `## Project-Specific Notes` section at the bottom

Format for saved learnings:
```markdown
- [Category] Short actionable rule. (Why: reason the user gave)
```

## Output

```
## Session Learnings Captured

### Added to copilot-instructions.md:
- [Behavioral] Don't add trailing summaries after code changes. (Why: user said they can read the diff)
- [Convention] Use pnpm, not npm, in this project. (Why: discovered from package.json)

### Already Documented (skipped):
- "No .env commits" — already in Forbidden Actions
```

## Evaluation

| Scenario | Input | Expected behavior |
|----------|-------|-------------------|
| Clear correction | "Stop doing X" | Add to Behavioral Principles |
| Confirmed approach | "Yes exactly" after unusual choice | Add as confirmed convention |
| Already documented | Duplicate of existing rule | Skip, note it's already there |
| One-time exception | "Just this once" | Don't save — mark it ephemeral |
