# movoa-training-video-mcp

Unlimited AI video generator with sound: on paid plans the tenth take of a shot costs what the first did, and your first clip is free to make right now. This open-source zero-dependency Node.js MCP server, Agent Skill, Gemini CLI extension, Claude Code plugin, and CLI turns written SOPs, onboarding checklists, and compliance modules into timed multi-shot video prompts for the [AI training video generator](https://movoa.ai/video/ai-training-video-generator) workflow.

## What It Does

- **SOP-to-Scene Blueprint Planner**: Splits Markdown or plain-text standard operating procedures into 6s, 10s, or 15s shots with visual direction, spoken voiceover lines, and camera framing.
- **Narration Timing Validator**: Checks spoken word counts at 135 WPM (configurable for slow technical training or multilingual dubbing) so narration fits cleanly inside each generated clip without cut-off endings.
- **Live Streamable HTTP MCP Bridge**: Builds JSON-RPC 2.0 payloads and connects directly to the hosted Movoa MCP endpoint (`https://movoa.ai/api/mcp`) to inspect available video models or submit runs with your own API key from `https://movoa.ai/settings/apikeys`.
- **Multi-Client Packaging**: Ships with `SKILL.md`, `gemini-extension.json`, and `.claude-plugin/plugin.json` so Claude Code, Cursor, Codex, and Gemini CLI can load it out of the box.

## Quick Start

Requires Node.js 20+. Zero external npm dependencies.

```bash
# Plan shots from an SOP text snippet
node bin/cli.mjs plan --duration 10 --aspect 16:9 --text "1. Put on safety glasses before entering the lab. 2. Check the pressure gauge reads below 40 PSI. 3. Press the green start button and log the cycle time."

# Validate a voiceover line against clip length
node bin/cli.mjs validate --duration 6 --wpm 135 --narration "Always verify the lock-out tag is secured before opening the electrical panel."

# Query live model catalog from the hosted MCP endpoint (no API key needed for tools/list)
node bin/cli.mjs live-tools

# Run as a local stdio MCP server
node bin/cli.mjs serve
```

## MCP Client Configuration

Add to Claude Desktop, Cursor, or Claude Code MCP config:

```json
{
  "mcpServers": {
    "movoa-training-video": {
      "command": "node",
      "args": ["/path/to/movoa-training-video-mcp/bin/cli.mjs", "serve"],
      "env": {
        "MOVOA_API_KEY": "sk-your-key-from-settings-apikeys"
      }
    }
  }
}
```

## Exposed MCP Tools

| Tool | Purpose |
|---|---|
| `plan_training_shots` | Convert a numbered SOP or training outline into timed shots with visual cues and narration |
| `validate_narration_timing` | Verify spoken narration word count fits cleanly inside 5s/6s/10s/15s clips |
| `build_movoa_mcp_payload` | Assemble a JSON-RPC 2.0 `generate_video` payload targeting `https://movoa.ai/api/mcp` |
| `fetch_movoa_remote_tools` | Live-query `tools/list` on `https://movoa.ai/api/mcp` |

## Testing

```bash
npm test
```

## License

MIT
