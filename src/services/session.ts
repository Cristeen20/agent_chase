import { randomUUID } from "node:crypto";
import { redis } from "../lib/redis.js";
import { getTenantConfig } from "../config/tenants.js";
import type { Message, Session } from "../types/session.js";

export async function createSession(tenantId: string): Promise<Session> {
  const tenant = getTenantConfig(tenantId);
  if (!tenant) {
    throw new Error(`Unknown tenant: ${tenantId}`);
  }

  const session: Session = {
    sessionId: randomUUID(),
    tenant,
    messages: [],
    createdAt: new Date().toISOString(),
  };

  await redis.set(`session:${session.sessionId}`, JSON.stringify(session));
  return session;
}

export async function getSession(sessionId: string): Promise<Session | null> {
  const data = await redis.get(`session:${sessionId}`);
  return data ? (JSON.parse(data) as Session) : null;
}

export async function addMessage(sessionId: string, message: Message): Promise<void> {
  const session = await getSession(sessionId);
  if (!session) return;

  session.messages.push(message);
  await redis.set(`session:${sessionId}`, JSON.stringify(session));
}
