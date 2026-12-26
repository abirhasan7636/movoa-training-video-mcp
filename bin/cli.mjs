#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import {
  buildMovoaMcpPayload,
  fetchMovoaRemoteTools,
  planTrainingShots,
  validateNarrationTiming,
} from '../src/planner.mjs';
import { startStdioServer } from '../src/mcp-server.mjs';

function parseFlags(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const k = a.slice(2);
      const next = argv[i + 1];
      if (next && !next.startsWith('--')) {
        out[k] = next;
        i++;
      } else {
        out[k] = true;
      }
    }
  }
  return out;
}

const [cmd, ...rest] = process.argv.slice(2);
const flags = parseFlags(rest);

if (cmd === 'serve') {
  startStdioServer();
} else if (cmd === 'plan') {
  const sopText = flags.file ? readFileSync(flags.file, 'utf8') : String(flags.text || '');
  if (!sopText.trim()) {
    console.error('Provide --text "<SOP steps>" or --file <path>');
    process.exit(2);
  }
  const result = planTrainingShots({
    sopText,
    durationSec: Number(flags.duration || 10),
    aspectRatio: String(flags.aspect || '16:9'),
    wpm: Number(flags.wpm || 135),
    model: String(flags.model || 'minimax-h3'),
  });
  console.log(JSON.stringify(result, null, 2));
} else if (cmd === 'validate') {
  const result = validateNarrationTiming({
    narration: String(flags.narration || ''),
    durationSec: Number(flags.duration || 10),
    wpm: Number(flags.wpm || 135),
  });
  console.log(JSON.stringify(result, null, 2));
} else if (cmd === 'payload') {
  const result = buildMovoaMcpPayload({
    prompt: String(flags.prompt || ''),
    model: String(flags.model || 'minimax-h3'),
    aspectRatio: String(flags.aspect || '16:9'),
    duration: Number(flags.duration || 6),
  });
  console.log(JSON.stringify(result, null, 2));
} else if (cmd === 'live-tools') {
  const data = await fetchMovoaRemoteTools();
  console.log(JSON.stringify(data, null, 2));
} else {
  console.log(
    'Usage:\n' +
      '  movoa-training-mcp serve\n' +
      '  movoa-training-mcp plan --text "1. Step one. 2. Step two." [--duration 10] [--aspect 16:9]\n' +
      '  movoa-training-mcp validate --narration "..." [--duration 6] [--wpm 135]\n' +
      '  movoa-training-mcp payload --prompt "..." [--model minimax-h3]\n' +
      '  movoa-training-mcp live-tools'
  );
}
