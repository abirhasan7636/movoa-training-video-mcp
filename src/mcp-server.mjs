import readline from 'node:readline';
import {
  MOVOA_MCP_ENDPOINT,
  buildMovoaMcpPayload,
  fetchMovoaRemoteTools,
  planTrainingShots,
  validateNarrationTiming,
} from './planner.mjs';

const SERVER_INFO = {
  name: 'movoa-training-video-mcp',
  version: '1.0.0',
};

const TOOLS = [
  {
    name: 'plan_training_shots',
    description:
      'Convert an SOP, onboarding checklist, or safety procedure into timed multi-shot AI training video prompts with native voiceover timing checks.',
    inputSchema: {
      type: 'object',
      properties: {
        sopText: { type: 'string', description: 'Numbered or bulleted SOP procedure text.' },
        durationSec: { type: 'number', description: 'Clip duration in seconds (default 10).', default: 10 },
        aspectRatio: { type: 'string', enum: ['16:9', '9:16', '1:1'], default: '16:9' },
        wpm: { type: 'number', description: 'Spoken narration speed in words per minute (default 135).', default: 135 },
        model: { type: 'string', default: 'minimax-h3' },
      },
      required: ['sopText'],
    },
  },
  {
    name: 'validate_narration_timing',
    description: 'Check whether a spoken training voiceover line fits inside a 5s, 6s, 10s, or 15s AI video clip without truncation.',
    inputSchema: {
      type: 'object',
      properties: {
        narration: { type: 'string' },
        durationSec: { type: 'number', default: 10 },
        wpm: { type: 'number', default: 135 },
      },
      required: ['narration'],
    },
  },
  {
    name: 'build_movoa_mcp_payload',
    description: `Assemble a JSON-RPC 2.0 generate_video request body for ${MOVOA_MCP_ENDPOINT}.`,
    inputSchema: {
      type: 'object',
      properties: {
        prompt: { type: 'string' },
        model: { type: 'string', default: 'minimax-h3' },
        aspectRatio: { type: 'string', default: '16:9' },
        duration: { type: 'number', default: 6 },
      },
      required: ['prompt'],
    },
  },
  {
    name: 'fetch_movoa_remote_tools',
    description: `Query the live hosted Movoa MCP server (${MOVOA_MCP_ENDPOINT}) for its current tool catalog.`,
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
];

export async function handleJsonRpc(msg) {
  if (!msg || typeof msg !== 'object') {
    return { jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Invalid Request' } };
  }
  const { id = null, method, params = {} } = msg;

  if (method === 'initialize') {
    return {
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: '2025-03-26',
        capabilities: { tools: {} },
        serverInfo: SERVER_INFO,
      },
    };
  }

  if (method === 'notifications/initialized') {
    return null;
  }

  if (method === 'tools/list') {
    return { jsonrpc: '2.0', id, result: { tools: TOOLS } };
  }

  if (method === 'tools/call') {
    const name = params?.name;
    const args = params?.arguments || {};
    try {
      let data;
      if (name === 'plan_training_shots') {
        data = planTrainingShots(args);
      } else if (name === 'validate_narration_timing') {
        data = validateNarrationTiming(args);
      } else if (name === 'build_movoa_mcp_payload') {
        data = buildMovoaMcpPayload(args);
      } else if (name === 'fetch_movoa_remote_tools') {
        data = await fetchMovoaRemoteTools();
      } else {
        return { jsonrpc: '2.0', id, error: { code: -32601, message: `Unknown tool: ${name}` } };
      }
      return {
        jsonrpc: '2.0',
        id,
        result: {
          content: [{ type: 'text', text: JSON.stringify(data, null, 2) }],
        },
      };
    } catch (err) {
      return {
        jsonrpc: '2.0',
        id,
        result: {
          isError: true,
          content: [{ type: 'text', text: String(err?.message || err) }],
        },
      };
    }
  }

  return { jsonrpc: '2.0', id, error: { code: -32601, message: `Method not found: ${method}` } };
}

export function startStdioServer() {
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  rl.on('line', async (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    let parsed;
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }) + '\n');
      return;
    }
    const resp = await handleJsonRpc(parsed);
    if (resp) process.stdout.write(JSON.stringify(resp) + '\n');
  });
}
