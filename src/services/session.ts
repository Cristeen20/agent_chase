import { randomUUID } from "node:crypto";
import { store } from "../lib/store.js";
import { getTenantConfig } from "../config/tenants.js";
import type { Message, Session } from "../types/session.js";

const SESSION_TTL_SECONDS = 60 * 60;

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

  await store.set(`session:${session.sessionId}`, JSON.stringify(session), SESSION_TTL_SECONDS);
  return session;
}

export async function getSession(sessionId: string): Promise<Session | null> {
  const data = await store.get(`session:${sessionId}`);
  return data ? (JSON.parse(data) as Session) : null;
}

export async function addMessage(sessionId: string, message: Message): Promise<void> {
  const session = await getSession(sessionId);
  if (!session) return;

  session.messages.push(message);
  await store.set(`session:${sessionId}`, JSON.stringify(session), SESSION_TTL_SECONDS);
}

export async function deleteSession(sessionId: string): Promise<void> {
  await store.delete(`session:${sessionId}`);
}
