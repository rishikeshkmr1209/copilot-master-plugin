---
name: autorefine
user-invocable: false
description: >
  Run auto-refinement experiments to measure and improve Claude Code skill quality.
  Triggers on "autorefine", "refine skills", "benchmark skills", "measure skill quality",
  "run autorefine", or "skill quality check".
allowed-tools:
  - Read
  - Write
  - Edit
  - Bash
  - Grep
  - Glob
  - AskUserQuestion
---

# Autorefine — Skill Quality Measurement and Improvement

Run benchmark tasks against Claude Code skills, measure quality via composite scoring, identify underperformers, and produce improvement reports.

## Arguments

| Argument | Required | Default | Description |
|----------|----------|---------|-------------|
| `--tier` | No | all | Run only tasks of this tier (1-5) |
| `--iterations` | No | 5 | Number of experiment iterations |
| `--target-score` | No | 85 | Stop early when score exceeds this |
| `--task` | No | all | Run a specific task by ID |

## Process

### 1. Load Task Bank

Read available tasks from `skills/autorefine/tasks/`:

```bash
python3 skills/autorefine/task_bank.py --list
```

If `--tier` is specified, filter to that tier only.
If `--task` is specified, run only that task.

### 2. Establish Baseline

For each task, run the first experiment to establish a baseline score.

### 3. Experiment Loop

For each iteration (up to `--iterations`):

1. Pick the next task (round-robin across tiers)
2. Spawn a worktree subagent to execute the task
3. Collect metrics from the subagent's `metrics.json`
4. Score the result
5. Check early stop: if score >= `--target-score`, stop
6. If experiment fails, log the failure and continue (REQ-012)

### 4. Analyze Results

Use `python3 skills/autorefine/analyzer.py` to generate a ranked list of underperforming skills.

### 5. Generate Report

Use `python3 skills/autorefine/reporter.py` to generate reports in `skills/autorefine/reports/<timestamp>/`.

### 6. Present Results

Display the summary and ask whether to view detailed reports or rerun tasks.
