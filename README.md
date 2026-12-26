# agent_chase

A voice support agent for internet troubleshooting, built on LangGraph and OpenAI. Users talk to it in the browser: it captures the problem, runs diagnostics, suggests fix steps and hands off to a human when it can't help.

## How it works

The conversation is a LangGraph state machine. Each step is an LLM node with its own prompt, tools and allowed transitions:

```
greeting → triage → diagnosis → wrap_up
              │          │
              └──────────┴──→ escalation
```

| Step | What it does |
| --- | --- |
| `greeting` | Greets the user and works out what the problem is |
| `triage` | Asks when, how often and at what time it happens; runs `speed_test` and `website_load_test` |
| `diagnosis` | Gives the likely cause and sends fix steps to the screen (as `variables`) |
| `escalation` | Summarises the issue and transfers to a human |
| `wrap_up` | Recaps the cause and says goodbye |

Between agent turns the graph pauses in a `listen` node (`interrupt`) and resumes when the user's next message arrives. The model moves between steps by calling `go_to_<step>` tools.

Audio runs over a WebSocket: the browser sends recorded audio, the server transcribes it (`gpt-4o-transcribe`), runs the graph, and replies with JSON text plus synthesized speech (`gpt-4o-mini-tts`).

## Getting started

Requires Node 22+ and pnpm.

```bash
pnpm install
echo "OPENAI_API_KEY=sk-..." > .env
pnpm dev
```

Open http://localhost:3000 to use the web client.

### Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `OPENAI_API_KEY` | yes | Used for the LLM, speech-to-text and text-to-speech |
| `REDIS_URL` | no | Stores sessions and graph checkpoints in Redis. If unset, everything is kept in memory (lost on restart, single instance only) |
| `PORT` | no | Defaults to `3000` |

### Scripts

- `pnpm dev`: run with hot reload
- `pnpm build`: compile TypeScript to `dist/`
- `pnpm start`: run the compiled build

## API

- `GET /health`: health check
- `POST /sessions` with `{ "tenantId": "tenant-1" }`: creates a session and returns its `sessionId`
- `ws://<host>/?sessionId=<id>`: the conversation. Send text frames or binary audio frames (webm). The server sends JSON messages `{ role, content, variables }`, followed by an MP3 audio frame for each agent reply. The socket closes when the conversation ends.

## Project layout

```
src/
  index.ts              Express server + WebSocket handling
  agent/
    graph.ts            LangGraph definition and checkpointer
    createNode.ts       Builds an LLM node from a step config
    nodes/configs.ts    Prompts, tools and transitions for each step
    tools/              Diagnostic tools (currently stubbed)
  config/tenants.ts     Per-tenant voice, language and settings
  services/             Sessions, speech-to-text, text-to-speech
  lib/                  LLM, Redis and key-value store helpers
public/index.html       Browser client
```

## Tenants

Each session belongs to a tenant, defined in `src/config/tenants.ts`. A tenant sets the TTS voice, the reply language and an escalation number. Add an entry there to support another tenant.

## Notes

- `speed_test` and `website_load_test` return fixed sample data; they need to be wired to real diagnostics.
- The default model is set in `src/lib/llm.ts`.
