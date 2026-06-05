#!/usr/bin/env ts-node
/**
 * Session Learnings Check — Copilot Agent Mode Stop Hook
 *
 * Fires when Copilot completes a task (Stop event). Reads the session
 * transcript and scans user messages for signals that the user had to
 * repeat corrections or push for better behavior.
 *
 * If signals are detected, outputs a reminder to update copilot-instructions.md.
 *
 * Exit codes:
 *   0 — always (Stop hooks should never block)
 */

import * as fs from 'fs';

type SignalType = 'repeated_instruction' | 'escalation' | 'tool_correction' | 'workflow';

const CORRECTION_SIGNALS: Array<[string, SignalType]> = [
  // Repeated instruction signals
  ['i already told you', 'repeated_instruction'],
  ['i said', 'repeated_instruction'],
  ['as i mentioned', 'repeated_instruction'],
  ['like i said', 'repeated_instruction'],
  ['i asked you to', 'repeated_instruction'],
  ['again,', 'repeated_instruction'],
  ['once more,', 'repeated_instruction'],
  ['for the nth time', 'repeated_instruction'],
  ['how many times', 'repeated_instruction'],
  ['stop doing', 'repeated_instruction'],
  ["don't do that", 'repeated_instruction'],
  ["that's not what i", 'repeated_instruction'],
  ['not what i asked', 'repeated_instruction'],
  ['read my message', 'repeated_instruction'],

  // Escalation signals
  ['think harder', 'escalation'],
  ['think through', 'escalation'],
  ['be more thorough', 'escalation'],
  ['check everything', 'escalation'],
  ['you missed', 'escalation'],
  ['you forgot', 'escalation'],
  ['you should have', 'escalation'],
  ["why didn't you", 'escalation'],
  ["that's incomplete", 'escalation'],
  ['not enough', 'escalation'],
  ['do it properly', 'escalation'],
  ['do it right', 'escalation'],
  ['more comprehensive', 'escalation'],
  ['all of them', 'escalation'],
  ['every single', 'escalation'],
  ['cover all', 'escalation'],

  // Tool / approach corrections
  ['use trash', 'tool_correction'],
  ["don't use rm", 'tool_correction'],
  ["don't use grep", 'tool_correction'],
  ['wrong tool', 'tool_correction'],
  ['wrong approach', 'tool_correction'],
  ['not the right way', 'tool_correction'],

  // Workflow reminders
  ['run the install', 'workflow'],
  ['deploy it', 'workflow'],
  ['make sure it works', 'workflow'],
  ['test it', 'workflow'],
  ['verify it', 'workflow'],
  ['have you checked', 'workflow'],
  ['did you run', 'workflow'],
  ['is it working', 'workflow'],
  ['will it continue to work', 'workflow'],
];

function scanForSignals(transcript: string): Partial<Record<SignalType, number>> {
  const lower = transcript.toLowerCase();
  const counts: Partial<Record<SignalType, number>> = {};
  for (const [phrase, signalType] of CORRECTION_SIGNALS) {
    if (lower.includes(phrase)) {
      counts[signalType] = (counts[signalType] ?? 0) + 1;
    }
  }
  return counts;
}

function buildNudge(counts: Partial<Record<SignalType, number>>): string | null {
  const total = Object.values(counts).reduce((s, n) => s + (n ?? 0), 0);
  if (total === 0) return null;

  const parts: string[] = [];
  if (counts['repeated_instruction']) parts.push('repeated corrections');
  if (counts['escalation']) parts.push('requests for more thoroughness');
  if (counts['tool_correction']) parts.push('tool/approach corrections');
  if (counts['workflow']) parts.push('workflow reminders');

  if (!parts.length) return null;

  const signals = parts.join(', ');
  return (
    '\n' +
    '────────────────────────────────────────────────────────────────────\n' +
    '  Session Learnings Detected\n' +
    '────────────────────────────────────────────────────────────────────\n' +
    '\n' +
    `  Signals: ${signals} (${total} total)\n` +
    '\n' +
    '  Consider updating copilot-instructions.md to capture these as\n' +
    '  persistent instructions so future sessions avoid the same issues.\n' +
    '\n' +
    '  Keep instructions minimal — only add what would prevent the\n' +
    '  specific mistake from recurring.\n' +
    '────────────────────────────────────────────────────────────────────\n'
  );
}

function extractUserMessages(transcriptPath: string): string {
  const expanded = transcriptPath.replace(/^~/, process.env['HOME'] ?? '~');
  if (!fs.existsSync(expanded)) return '';

  const parts: string[] = [];
  let totalChars = 0;
  const maxChars = 500_000;

  try {
    const content = fs.readFileSync(expanded, 'utf8');
    for (const line of content.split('\n')) {
      if (totalChars >= maxChars) break;
      const trimmed = line.trim();
      if (!trimmed) continue;

      let entry: Record<string, unknown>;
      try {
        entry = JSON.parse(trimmed) as Record<string, unknown>;
      } catch {
        continue;
      }

      if (typeof entry !== 'object' || entry === null) continue;

      const role = typeof entry['role'] === 'string' ? entry['role'].toLowerCase() : '';
      const msgType = typeof entry['type'] === 'string' ? entry['type'].toLowerCase() : '';
      const isUser = ['user', 'human'].includes(role) || ['human', 'user'].includes(msgType);
      if (!isUser) continue;

      for (const field of ['content', 'text', 'message']) {
        const val = entry[field];
        if (typeof val === 'string' && val.trim()) {
          parts.push(val);
          totalChars += val.length;
        } else if (Array.isArray(val)) {
          for (const block of val) {
            if (typeof block === 'string') {
              parts.push(block);
              totalChars += block.length;
            } else if (typeof block === 'object' && block !== null) {
              const txt = (block as Record<string, unknown>)['text'] ?? (block as Record<string, unknown>)['content'];
              if (typeof txt === 'string' && txt) {
                parts.push(txt);
                totalChars += txt.length;
              }
            }
          }
        }
      }
    }
  } catch {
    return '';
  }

  return parts.join(' ');
}

async function main(): Promise<void> {
  let raw = '';
  for await (const chunk of process.stdin) raw += chunk;

  let data: Record<string, unknown>;
  try {
    data = JSON.parse(raw) as Record<string, unknown>;
  } catch {
    process.exit(0);
  }

  if (data['stop_hook_active'] === true) process.exit(0);

  const transcriptPath = typeof data['transcript_path'] === 'string' ? data['transcript_path'] : '';
  let transcript = transcriptPath ? extractUserMessages(transcriptPath) : '';

  if (!transcript.trim()) {
    transcript = typeof data['last_assistant_message'] === 'string' ? data['last_assistant_message'] : '';
  }

  if (!transcript.trim()) process.exit(0);

  const counts = scanForSignals(transcript);
  const nudge = buildNudge(counts);

  if (nudge) {
    process.stdout.write(nudge);
  }

  process.exit(0);
}

main().catch(() => process.exit(0));
