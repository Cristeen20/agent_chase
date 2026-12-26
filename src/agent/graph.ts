import { StateGraph, START, END } from "@langchain/langgraph";
import { AgentState } from "./state.js";
import { greetingNode } from "./nodes/greeting.js";

export const graph = new StateGraph(AgentState)
  .addNode("greeting", greetingNode)
  .addEdge(START, "greeting")
  .addEdge("greeting", END)
  .compile();
