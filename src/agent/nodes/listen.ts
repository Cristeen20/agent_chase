import { interrupt } from "@langchain/langgraph";
import type { AgentState } from "../state.js";

export function listenNode(state: typeof AgentState.State) {
  const userText = interrupt("waiting_for_user") as string;

  return {
    messages: [{ role: "user" as const, content: userText }],
  };
}
