import { Annotation } from "@langchain/langgraph";
import type { TenantConfig } from "../types/tenant.js";
import type { Message } from "../types/session.js";

export const AgentState = Annotation.Root({
  tenant: Annotation<TenantConfig>,
  messages: Annotation<Message[]>({
    reducer: (current, update) => current.concat(update),
    default: () => [],
  }),
  currentStep: Annotation<string>,
  nextStep: Annotation<string | undefined>,
  toolResults: Annotation<string[]>({
    reducer: (current, update) => current.concat(update),
    default: () => [],
  }),
});
