import type { NodeConfig } from "../types.js";
import { speedTest, websiteLoadTest } from "../tools/diagnostics.js";

export const greetingConfig: NodeConfig = {
  name: "greeting",
  systemPrompt:
    "You are an internet support voice assistant. Greet the user and find out what internet problem they are having. " +
    "Ask follow-up questions until you clearly understand the problem. Do not try to fix it. Keep replies short.",
  transitions: [
    { to: "triage", description: "The user's internet problem has been clearly captured." },
  ],
};

export const triageConfig: NodeConfig = {
  name: "triage",
  systemPrompt:
    "You are gathering information to diagnose the user's internet problem. " +
    "You need to know when the issue started, how often it happens, and at what time of day it happens. " +
    "Skip any of these the user has already answered. " +
    "Ask one question at a time. Keep replies short.",
  transitions: [
    { to: "diagnosis", description: "Timing questions are answered and the needed tests have been run." },
    { to: "escalation", description: "The issue is outside the scope of internet troubleshooting." },
  ],
  tools: [speedTest, websiteLoadTest],
};

export const diagnosisConfig: NodeConfig = {
  name: "diagnosis",
  systemPrompt:
    "Analyse the conversation and the test results. Tell the user the most likely cause and how to fix it, in simple words. " +
    "Always explain your conclusion to the user first and wait for their reply before moving on. Keep replies short.",
  transitions: [
    { to: "wrap_up", description: "You already explained the cause and fix in a previous message, and the user has replied that they understand or have no more questions." },
    { to: "escalation", description: "The issue cannot be fixed remotely or is outside scope." },
  ],
};

export const escalationConfig: NodeConfig = {
  name: "escalation",
  systemPrompt: "Briefly summarise the issue and tell the user you are transferring them to a human agent.",
  transitions: [],
};

export const wrapUpConfig: NodeConfig = {
  name: "wrap_up",
  systemPrompt: "Briefly summarise what was found and the next steps, then say goodbye. Do not ask any questions.",
  transitions: [],
};
