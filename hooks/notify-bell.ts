#!/usr/bin/env ts-node
/**
 * Bell Notification Hook — Copilot Agent Mode Stop + Notification Hook
 *
 * Plays an audio cue so engineers know when Copilot finishes a task
 * or needs their attention without having to watch the terminal.
 *
 * Usage (called by Copilot automatically via hooks.json):
 *   Hook event: Stop       — task/response complete
 *   Hook event: Notification — Copilot needs user input
 */

import { execSync } from 'child_process';
import * as fs from 'fs';
import * as os from 'os';

const MACOS_SOUNDS: Record<string, string> = {
  stop: '/System/Library/Sounds/Glass.aiff',
  notification: '/System/Library/Sounds/Ping.aiff',
};

function playSound(soundFile: string): void {
  if (os.platform() === 'darwin' && fs.existsSync(soundFile)) {
    try {
      execSync(`afplay "${soundFile}"`, { stdio: 'ignore' });
      return;
    } catch {
      // fall through to terminal bell
    }
  }

  if (os.platform() === 'linux') {
    try {
      execSync('paplay /usr/share/sounds/freedesktop/stereo/complete.oga 2>/dev/null || aplay /usr/share/sounds/freedesktop/stereo/complete.wav 2>/dev/null', { stdio: 'ignore' });
      return;
    } catch {
      // fall through to terminal bell
    }
  }

  // Terminal bell fallback
  process.stdout.write('\u0007');
}

async function main(): Promise<void> {
  // Determine event from stdin JSON or process args
  let event = process.argv[2] ?? 'stop';

  // Also accept JSON input from hook system
  if (!process.argv[2]) {
    let raw = '';
    try {
      for await (const chunk of process.stdin) raw += chunk;
      if (raw.trim()) {
        const data = JSON.parse(raw) as Record<string, unknown>;
        event = typeof data['hook_event_name'] === 'string'
          ? data['hook_event_name'].toLowerCase()
          : 'stop';
      }
    } catch {
      // ignore parse errors, use default event
    }
  }

  const soundFile = MACOS_SOUNDS[event] ?? MACOS_SOUNDS['stop'];
  if (soundFile) playSound(soundFile);

  process.exit(0);
}

main().catch(() => process.exit(0));
