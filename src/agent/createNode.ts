import { ToolMessage, type BaseMessageLike } from "@langchain/core/messages";
import type { LangGraphRunnableConfig } from "@langchain/langgraph";
import { tool, type StructuredToolInterface } from "@langchain/core/tools";
import { z } from "zod";
import { getLLM } from "../lib/llm.js";
import type { AgentState } from "./state.js";
import type { NodeConfig, NodeVariable } from "./types.js";

const MAX_TOOL_ROUNDS = 5;

const languageNames = new Intl.DisplayNames(["en"], { type: "language" });

const CONVERSATION_RULES = `

Conversation rules:
- Read the whole conversation before replying.
- Never ask for information the user has already given, even if it was given in an earlier step.
- Never repeat a question you have already asked.
- Ask at most one question per reply, and do not say the same sentence twice.`;

function buildSetVariablesTool(variables: NodeVariable[]) {
  const shape = Object.fromEntries(
    variables.map((v) => [
      v.name,
      (v.type === "string[]" ? z.array(z.string()) : z.string()).describe(v.description),
    ])
  );

  return tool(async () => "Saved.", {
    name: "set_variables",
    description:
      "Saves values for this step. They are stored, not spoken to the user. Do not repeat them in your reply.",
    schema: z.object(shape),
  });
}

export function createAgentNode(config: NodeConfig) {
  const transitionTools = config.transitions.map((t) => ({
    type: "function" as const,
    function: {
      name: `go_to_${t.to}`,
      description: t.description,
      parameters: { type: "object", properties: {} },
    },
  }));
  const actionTools: StructuredToolInterface[] = [
    ...(config.tools ?? []),
    ...(config.variables?.length ? [buildSetVariablesTool(config.variables)] : []),
  ];
  const allTools = [...transitionTools, ...actionTools];

  const baseLlm = getLLM(config.model);
  const llm = allTools.length ? baseLlm.bindTools(allTools) : baseLlm;

  return async (state: typeof AgentState.State, runConfig?: LangGraphRunnableConfig) => {
    const sessionId = String(runConfig?.configurable?.thread_id ?? "unknown").slice(0, 8);
    console.log(`[${sessionId}] state: ${config.name}`);
    const newToolResults: string[] = [];
    let newVariables: Record<string, unknown> = {};
    const previousResults = state.toolResults.length
      ? `\n\nTest results so far:\n${state.toolResults.join("\n")}`
      : "";
    const knownValues = Object.keys(state.variables).length
      ? `\n\nKnown values:\n${JSON.stringify(state.variables, null, 2)}`
      : "";

    const language = languageNames.of(state.tenant.language) ?? "English";
    const languageRule = `\n\nAlways reply in ${language}, even if the user writes or speaks in another language.`;

    const conversation: BaseMessageLike[] = [
      { role: "system", content: config.systemPrompt + CONVERSATION_RULES + languageRule + previousResults + knownValues },
      ...state.messages.map((m) => ({
        role: m.role === "agent" ? "assistant" : "user",
        content: m.content,
      })),
    ];

    for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
      const response = await llm.invoke(conversation);
      const toolCalls = response.tool_calls ?? [];

      const transition = toolCalls.find((tc) => tc.name.startsWith("go_to_"));
      if (transition) {
        console.log(`[${sessionId}] ${config.name} → ${transition.name.replace("go_to_", "")}`);
        return {
          currentStep: config.name,
          nextStep: transition.name.replace("go_to_", ""),
          toolResults: newToolResults,
          variables: newVariables,
        };
      }

      if (toolCalls.length === 0) {
        const content = typeof response.content === "string" ? response.content : "";
        return {
          messages: content ? [{ role: "agent" as const, content }] : [],
          currentStep: config.name,
          nextStep: undefined,
          toolResults: newToolResults,
          variables: newVariables,
        };
      }

      conversation.push(response);
      for (const tc of toolCalls) {
        if (tc.name === "set_variables") {
          newVariables = { ...newVariables, ...tc.args };
          console.log(`[${sessionId}] ${config.name} set variables: ${Object.keys(tc.args).join(", ")}`);
          conversation.push(new ToolMessage({ content: "Saved.", tool_call_id: tc.id ?? "" }));
          continue;
        }
        const actionTool = actionTools.find((t) => t.name === tc.name);
        const result = actionTool ? await actionTool.invoke(tc.args) : "Unknown tool";
        console.log(`[${sessionId}] ${config.name} ran tool: ${tc.name}`);
        newToolResults.push(`${tc.name}: ${result}`);
        conversation.push(new ToolMessage({ content: String(result), tool_call_id: tc.id ?? "" }));
      }
    }

    return {
      messages: [{ role: "agent" as const, content: "Sorry, something went wrong. Let me try again." }],
      currentStep: config.name,
      nextStep: undefined,
      toolResults: newToolResults,
      variables: newVariables,
    };
  };
}
