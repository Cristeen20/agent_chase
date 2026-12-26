import { getLLM } from "../../lib/llm.js";
import type { AgentState } from "../state.js";

const MODEL = "gpt-5.4-mini";

export async function respondNode(state: typeof AgentState.State) {
  const llm = getLLM(MODEL);
  const systemPrompt = `You are a helpful voice assistant for ${state.tenant.name}. Keep replies short.`;

  const response = await llm.invoke([
    { role: "system", content: systemPrompt },
    ...state.messages.map((m) => ({
      role: m.role === "agent" ? "assistant" : "user",
      content: m.content,
    })),
  ]);

  return {
    messages: [{ role: "agent" as const, content: response.content as string }],
    currentStep: "respond",
  };
}
