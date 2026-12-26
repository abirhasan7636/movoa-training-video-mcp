import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildMovoaMcpPayload,
  planTrainingShots,
  validateNarrationTiming,
} from '../src/planner.mjs';
import { handleJsonRpc } from '../src/mcp-server.mjs';

test('validateNarrationTiming accepts concise 6s voiceover and flags overflow', () => {
  const ok = validateNarrationTiming({
    narration: 'Put on protective eyewear before inspecting the valve.',
    durationSec: 6,
    wpm: 135,
  });
  assert.equal(ok.fits, true);
  assert.equal(ok.words, 8);

  const tooLong = validateNarrationTiming({
    narration:
      'Before opening the control cabinet make sure you disconnect the main breaker, verify zero voltage with a calibrated multimeter, attach your personal lock and tag, and document the inspection timestamp in the compliance ledger.',
    durationSec: 6,
    wpm: 135,
  });
  assert.equal(tooLong.fits, false);
});

test('planTrainingShots splits numbered SOP into timed shots', () => {
  const plan = planTrainingShots({
    sopText: '1. Put on safety gloves. 2. Scan the batch barcode. 3. Confirm green indicator light.',
    durationSec: 6,
    aspectRatio: '16:9',
  });
  assert.equal(plan.totalShots, 3);
  assert.equal(plan.totalDurationSec, 18);
  assert.equal(plan.warnings.length, 0);
  assert.match(plan.shots[0].prompt, /Native audio:/);
});

test('MCP JSON-RPC initialize, tools/list, and tools/call work cleanly', async () => {
  const init = await handleJsonRpc({ jsonrpc: '2.0', id: 1, method: 'initialize', params: {} });
  assert.equal(init.result.serverInfo.name, 'movoa-training-video-mcp');

  const listed = await handleJsonRpc({ jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} });
  assert.equal(listed.result.tools.length, 4);

  const called = await handleJsonRpc({
    jsonrpc: '2.0',
    id: 3,
    method: 'tools/call',
    params: {
      name: 'build_movoa_mcp_payload',
      arguments: { prompt: 'Safety step demo', model: 'minimax-h3', duration: 6 },
    },
  });
  const body = JSON.parse(called.result.content[0].text);
  assert.equal(body.method, 'tools/call');
  assert.equal(body.params.name, 'generate_video');
});

test('buildMovoaMcpPayload constructs valid JSON-RPC body', () => {
  const p = buildMovoaMcpPayload({ prompt: 'Lab onboarding shot', aspectRatio: '9:16', duration: 10 });
  assert.equal(p.params.arguments.aspect_ratio, '9:16');
  assert.equal(p.params.arguments.duration, 10);
});
