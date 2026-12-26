import express from "express";
import { WebSocketServer } from "ws";
import { createSession, getSession } from "./services/session.js";

const app = express();
app.use(express.json());
app.use(express.static("public"));
const PORT = 3000;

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
  console.log(`Server running on http://localhost:${PORT}`);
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

  console.log(`Client connected to session ${session.sessionId}`);

  ws.on("message", (data) => {
    const text = data.toString();
    ws.send(JSON.stringify({ role: "agent", content: `You said: ${text}` }));
  });
});
