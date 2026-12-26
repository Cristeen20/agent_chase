import type { AgentState } from "../state.js";

export function greetingNode(state: typeof AgentState.State) {
  return {
    messages: [
      { role: "agent" as const, content: `Hi! Welcome to ${state.tenant.name}. How can I help you today?` },
    ],
    currentStep: "greeting",
  };
}
