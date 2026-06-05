---
name: skill-name
description: >
  Use when user says "trigger phrase 1", "trigger phrase 2", or "trigger phrase 3".
  One sentence describing what this skill does and when to invoke it.
---

# Skill Name

One-paragraph description of what this skill does and why it exists.

## Inputs

Read from:
- `input-file.md` — description of what it contains and why it's needed

## Procedure

### Step 1: First step title
Description of what to do in this step.

### Step 2: Second step title
Description of what to do in this step.

## Output: `output-file.md`

```markdown
# Output Title — TICKET-123

## Section 1
[content]

## Section 2
[content]
```

## Implementation

Run via: `node index.ts --ticket=TICKET-123`

## Evaluation

| Scenario | Input | Expected behavior |
|----------|-------|-------------------|
| Happy path | Normal input | Expected output |
| Error case | Invalid input | Error with explanation |
| Edge case | Boundary input | Handled gracefully |
