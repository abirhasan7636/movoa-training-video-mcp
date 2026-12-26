/**
 * Zero-dependency SOP-to-Training-Video Shot Blueprint Planner & Timing Validator.
 */

export const MOVOA_MCP_ENDPOINT = 'https://movoa.ai/api/mcp';

export const DEFAULT_WPM = 135;

export function countWords(text) {
  if (!text || typeof text !== 'string') return 0;
  const trimmed = text.trim();
  if (!trimmed) return 0;
  // Support both whitespace-delimited languages and CJK characters
  const cjk = (trimmed.match(/[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uac00-\ud7af]/g) || []).length;
  const latinWords = trimmed
    .replace(/[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uac00-\ud7af]/g, ' ')
    .split(/\s+/)
    .filter(Boolean).length;
  return latinWords + Math.ceil(cjk / 2);
}

export function validateNarrationTiming({ narration, durationSec = 10, wpm = DEFAULT_WPM, bufferSec = 0.8 }) {
  const words = countWords(narration);
  const safeDuration = Math.max(1, Number(durationSec) || 10);
  const safeWpm = Math.max(60, Number(wpm) || DEFAULT_WPM);
  const usableSec = Math.max(0.5, safeDuration - bufferSec);
  const estimatedSec = Number(((words / safeWpm) * 60).toFixed(2));
  const maxRecommendedWords = Math.floor((usableSec / 60) * safeWpm);
  const fits = estimatedSec <= usableSec;

  return {
    words,
    durationSec: safeDuration,
    wpm: safeWpm,
    estimatedSec,
    usableSec: Number(usableSec.toFixed(2)),
    maxRecommendedWords,
    fits,
    advice: fits
      ? `Fits cleanly with ${Number((usableSec - estimatedSec).toFixed(2))}s breathing room.`
      : `Over budget by ${Number((estimatedSec - usableSec).toFixed(2))}s; trim to <= ${maxRecommendedWords} words or split across 2 takes.`,
  };
}

export function parseSopSteps(rawText) {
  if (!rawText || typeof rawText !== 'string') return [];
  const normalized = rawText.replace(/\r\n/g, '\n').trim();
  if (!normalized) return [];

  // Split by numbered lines ("1. ...", "2) ...") or bullet lines or double newlines
  const inlineNumbered = normalized.split(/(?=(?:^|\s)\d+[.)]\s+)/g).map((s) => s.trim()).filter(Boolean);
  if (inlineNumbered.length > 1) {
    return inlineNumbered.map((s) => s.replace(/^\d+[.)]\s+/, '').trim()).filter(Boolean);
  }

  return normalized
    .split(/\n+/)
    .map((line) => line.replace(/^[-*•]\s+/, '').replace(/^\d+[.)]\s+/, '').trim())
    .filter(Boolean);
}

export function planTrainingShots({
  sopText,
  durationSec = 10,
  aspectRatio = '16:9',
  style = 'clean instructional live-action workshop, crisp overhead lighting, steady tripod camera',
  wpm = DEFAULT_WPM,
  model = 'minimax-h3',
}) {
  const steps = parseSopSteps(sopText);
  const shots = steps.map((step, idx) => {
    const timing = validateNarrationTiming({ narration: step, durationSec, wpm });
    const shotNumber = idx + 1;
    const camera =
      shotNumber === 1
        ? 'medium wide establishing shot'
        : shotNumber === steps.length
          ? 'clean pull-back confirmation shot'
          : 'focused close-up demonstration shot';

    const prompt = [
      `Training step ${shotNumber}: ${step}`,
      `Visual framing: ${camera}, ${style}.`,
      `Native audio: clear calm instructor voice saying "${step}" with subtle authentic room ambience and zero background music distraction.`,
    ].join(' ');

    return {
      shotNumber,
      durationSec,
      aspectRatio,
      model,
      stepText: step,
      camera,
      prompt,
      timing,
    };
  });

  const totalDurationSec = shots.reduce((acc, s) => acc + s.durationSec, 0);
  const warnings = shots.filter((s) => !s.timing.fits).map((s) => ({
    shotNumber: s.shotNumber,
    advice: s.timing.advice,
  }));

  return {
    totalShots: shots.length,
    totalDurationSec,
    aspectRatio,
    model,
    warnings,
    shots,
  };
}

export function buildMovoaMcpPayload({
  prompt,
  model = 'minimax-h3',
  aspectRatio = '16:9',
  duration = 6,
  requestId = 1,
}) {
  return {
    jsonrpc: '2.0',
    id: requestId,
    method: 'tools/call',
    params: {
      name: 'generate_video',
      arguments: {
        prompt,
        model,
        aspect_ratio: aspectRatio,
        duration,
      },
    },
  };
}

export async function fetchMovoaRemoteTools(endpoint = MOVOA_MCP_ENDPOINT) {
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      accept: 'application/json',
    },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      method: 'tools/list',
      params: {},
    }),
  });
  if (!res.ok) {
    throw new Error(`Movoa MCP endpoint returned HTTP ${res.status}`);
  }
  return res.json();
}
