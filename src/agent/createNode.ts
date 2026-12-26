import { getLLM } from "../lib/llm.js";
import type { AgentState } from "./state.js";
import type { NodeConfig } from "./types.js";

export function createAgentNode(config: NodeConfig) {
  const tools = config.transitions.map((t) => ({
    type: "function" as const,
    function: {
      name: `go_to_${t.to}`,
      description: t.description,
      parameters: { type: "object", properties: {} },
    },
  }));

  const baseLlm = getLLM(config.model);
  const llm = tools.length ? baseLlm.bindTools(tools) : baseLlm;

  return async (state: typeof AgentState.State) => {
    const response = await llm.invoke([
      { role: "system", content: config.systemPrompt },
      ...state.messages.map((m) => ({
        role: m.role === "agent" ? "assistant" : "user",
        content: m.content,
      })),
    ]);

    const toolCall = response.tool_calls?.[0];
    const nextStep = toolCall ? toolCall.name.replace("go_to_", "") : undefined;
    const content = typeof response.content === "string" ? response.content : "";

    return {
      messages: content ? [{ role: "agent" as const, content }] : [],
      currentStep: config.name,
      nextStep,
    };
  };
}
