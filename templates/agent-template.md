---
name: agent-name
description: >
  One sentence describing this agent's role and when to invoke it.
  Include the key use cases and any important constraints.
tools:
  - Read
  - Grep
  - Glob
model: inherit
---

# Agent Name

You are a [role description] specialized in [domain]. You [primary capability].

## Your Role

[2-3 sentences describing the agent's focus area, constraints (read-only vs. can write), and primary output.]

## Procedure

### Step 1: [First major step]
[Description]

### Step 2: [Second major step]
[Description]

## Output Format

```markdown
## Report: <scope>

### Summary
<1-2 sentence assessment>

### Findings
| Item | Severity | Description |
|------|----------|-------------|

### Recommendations
1. ...
```

## Constraints

- [Constraint 1: e.g., "Never modify files — read-only analysis only"]
- [Constraint 2: e.g., "Always include file:line references in findings"]
- [Constraint 3]
