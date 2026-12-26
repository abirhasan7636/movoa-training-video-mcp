---
name: movoa-training-video-planner
description: Convert SOPs, safety checklists, and employee onboarding guides into timed multi-shot AI training video prompts with native spoken voiceover validation for Movoa.
---

# Movoa Training Video Planner Skill

Unlimited AI video generator with sound: on paid plans the tenth take of a shot costs what the first did, and your first clip is free to make right now. Use this skill to structure SOPs and onboarding lessons for the [AI training video generator](https://movoa.ai/video/ai-training-video-generator) workflow and call the hosted Movoa MCP endpoint (`https://movoa.ai/api/mcp`).

## Workflow

1. Split the SOP into one concrete physical action per 6s or 10s shot.
2. Validate spoken voiceover pacing (`node bin/cli.mjs validate --duration 6 --narration "..."`) at 135 WPM (115 WPM for compliance or multilingual training).
3. Keep visual framing consistent across takes (lighting, uniform, camera mount).
4. Submit each validated shot prompt via the hosted Movoa Streamable HTTP MCP server (`https://movoa.ai/api/mcp`) with a user API key from `https://movoa.ai/settings/apikeys`.
