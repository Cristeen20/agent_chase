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
    "Analyse the conversation and the test results.\n\n" +
    "If 'Known values' does NOT contain solutionSteps yet, this is your first reply in this step: " +
    "call set_variables with the cause and the solution steps, then give only the most likely cause in one or two simple sentences " +
    "and say the steps are on their screen. Never read the steps out.\n\n" +
    "If 'Known values' already contains solutionSteps, you have already explained them. Do NOT repeat the cause and do NOT say the steps are on the screen again. " +
    "Respond directly to what the user just said: answer their question, help with the step they are on, or ask whether the steps fixed the problem. " +
    "If the user only acknowledges (for example 'ok'), ask them to try the steps and tell you if it worked. " +
    "Only call set_variables again if your diagnosis has changed.\n\n" +
    "Keep replies short.",
  transitions: [
    { to: "wrap_up", description: "The user clearly says the problem is fixed, or says they need no more help. A plain acknowledgement like 'ok' is NOT enough." },
    { to: "escalation", description: "The user tried the steps and the problem is not fixed, or the issue cannot be fixed remotely." },
  ],
  variables: [
    { name: "cause", type: "string", description: "The most likely cause, in one short sentence." },
    { name: "solutionSteps", type: "string[]", description: "Fix steps as short actions, no explanations or questions." },
  ],
};

export const escalationConfig: NodeConfig = {
  name: "escalation",
  systemPrompt: "Briefly summarise the issue and tell the user you are transferring them to a human agent.",
  transitions: [],
};

export const wrapUpConfig: NodeConfig = {
  name: "wrap_up",
  systemPrompt: "In one or two sentences, say what the likely cause was and remind the user the steps are still on their screen, then say goodbye. Do not list or read out the steps. Do not ask any questions.",
  transitions: [],
};
