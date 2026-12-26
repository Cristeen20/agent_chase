import { StateGraph, START, END } from "@langchain/langgraph";
import { MemorySaver } from "@langchain/langgraph";
import { RedisSaver } from "@langchain/langgraph-checkpoint-redis";
import { AgentState } from "./state.js";
import { redisUrl } from "../lib/redis.js";
import { createAgentNode } from "./createNode.js";
import { listenNode } from "./nodes/listen.js";
import {
  greetingConfig,
  triageConfig,
  diagnosisConfig,
  escalationConfig,
  wrapUpConfig,
} from "./nodes/configs.js";

const configs = [greetingConfig, triageConfig, diagnosisConfig, escalationConfig, wrapUpConfig];

function routeAfterAgent(state: typeof AgentState.State) {
  if (state.nextStep) return state.nextStep;

  const config = configs.find((c) => c.name === state.currentStep);
  if (!config || config.transitions.length === 0) return END;

  return "listen";
}

function routeAfterListen(state: typeof AgentState.State) {
  return state.currentStep;
}

export const checkpointer = redisUrl
  ? await RedisSaver.fromUrl(redisUrl)
  : new MemorySaver();

export const graph = new StateGraph(AgentState)
  .addNode("greeting", createAgentNode(greetingConfig))
  .addNode("triage", createAgentNode(triageConfig))
  .addNode("diagnosis", createAgentNode(diagnosisConfig))
  .addNode("escalation", createAgentNode(escalationConfig))
  .addNode("wrap_up", createAgentNode(wrapUpConfig))
  .addNode("listen", listenNode)
  .addEdge(START, "greeting")
  .addConditionalEdges("greeting", routeAfterAgent)
  .addConditionalEdges("triage", routeAfterAgent)
  .addConditionalEdges("diagnosis", routeAfterAgent)
  .addConditionalEdges("escalation", routeAfterAgent)
  .addConditionalEdges("wrap_up", routeAfterAgent)
  .addConditionalEdges("listen", routeAfterListen)
  .compile({ checkpointer });
