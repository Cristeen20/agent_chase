import { StateGraph, START, MemorySaver } from "@langchain/langgraph";
import { AgentState } from "./state.js";
import { greetingNode } from "./nodes/greeting.js";
import { listenNode } from "./nodes/listen.js";
import { respondNode } from "./nodes/respond.js";

export const graph = new StateGraph(AgentState)
  .addNode("greeting", greetingNode)
  .addNode("listen", listenNode)
  .addNode("respond", respondNode)
  .addEdge(START, "greeting")
  .addEdge("greeting", "listen")
  .addEdge("listen", "respond")
  .addEdge("respond", "listen")
  .compile({ checkpointer: new MemorySaver() });
