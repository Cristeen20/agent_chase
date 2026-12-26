import type { TenantConfig } from "./tenant.js";

export interface Message {
  role: "user" | "agent";
  content: string;
}

export interface Session {
  sessionId: string;
  tenant: TenantConfig;
  messages: Message[];
  createdAt: string;
}
