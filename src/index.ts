import express from "express";
import { WebSocketServer } from "ws";
import { addMessage, createSession, deleteSession, getSession } from "./services/session.js";
import { checkpointer, graph } from "./agent/graph.js";
import { storeKind } from "./lib/store.js";
import { Command } from "@langchain/langgraph";
import { OpenAISpeechToText } from "./services/stt/openai.js";
import { OpenAITextToSpeech } from "./services/tts/openai.js";
import type { Message } from "./types/session.js";

const app = express();
app.use(express.json());
app.use(express.static("public"));
const PORT = Number(process.env.PORT) || 3000;

app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

app.post("/sessions", async (req, res) => {
  const { tenantId } = req.body;
  try {
    const session = await createSession(tenantId);
    res.status(201).json(session);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

const server = app.listen(PORT, () => {
  console.log(`Server running on port ${PORT} (state: ${storeKind})`);
});

const wss = new WebSocketServer({ server });

wss.on("connection", async (ws, req) => {
  const url = new URL(req.url ?? "", `http://${req.headers.host}`);
  const sessionId = url.searchParams.get("sessionId");

  const session = sessionId ? await getSession(sessionId) : null;
  if (!session) {
    ws.close(1008, "Invalid session");
    return;
  }

  const stt = new OpenAISpeechToText(session.tenant.language);
  const tts = new OpenAITextToSpeech(session.tenant.voiceId);

  async function sendReply(message: Message, variables: Record<string, unknown> = {}) {
    ws.send(JSON.stringify({ ...message, variables }));
    if (!message.content) return;
    const audio = await tts.synthesize(message.content);
    ws.send(audio);
  }

  console.log(`Client connected to session ${session.sessionId}`);

  // In-memory mode has no TTLs on checkpoints, so free the call's state when it ends.
  ws.on("close", async () => {
    if (storeKind !== "memory") return;
    await deleteSession(session.sessionId);
    await checkpointer.deleteThread(session.sessionId);
  });

  const result = await graph.invoke(
    { tenant: session.tenant },
    { configurable: { thread_id: session.sessionId } }
  );
  const greeting = result.messages[result.messages.length - 1];
  if (greeting) {
    await addMessage(session.sessionId, greeting);
    await sendReply(greeting, result.variables);
  }

  ws.on("message", async (data, isBinary) => {
    const text = isBinary
      ? await stt.transcribe(data as Buffer)
      : data.toString();

    if (isBinary) {
      ws.send(JSON.stringify({ role: "user", content: text }));
    }
    await addMessage(session.sessionId, { role: "user", content: text });

    const result = await graph.invoke(
      new Command({ resume: text }),
      { configurable: { thread_id: session.sessionId } }
    );

    const reply = result.messages[result.messages.length - 1];
    if (reply) {
      await addMessage(session.sessionId, reply);
      await sendReply(reply, result.variables);
    }

    const state = await graph.getState({ configurable: { thread_id: session.sessionId } });
    if (state.next.length === 0) {
      ws.close(1000, "Conversation ended");
    }
  });
});
