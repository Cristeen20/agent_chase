import { ToolMessage, type BaseMessageLike } from "@langchain/core/messages";
import { getLLM } from "../lib/llm.js";
import type { AgentState } from "./state.js";
import type { NodeConfig } from "./types.js";

const MAX_TOOL_ROUNDS = 5;

const languageNames = new Intl.DisplayNames(["en"], { type: "language" });

const CONVERSATION_RULES = `

Conversation rules:
- Read the whole conversation before replying.
- Never ask for information the user has already given, even if it was given in an earlier step.
- Never repeat a question you have already asked.
- Ask at most one question per reply, and do not say the same sentence twice.`;

export function createAgentNode(config: NodeConfig) {
  const transitionTools = config.transitions.map((t) => ({
    type: "function" as const,
    function: {
      name: `go_to_${t.to}`,
      description: t.description,
      parameters: { type: "object", properties: {} },
    },
  }));
  const actionTools = config.tools ?? [];
  const allTools = [...transitionTools, ...actionTools];

  const baseLlm = getLLM(config.model);
  const llm = allTools.length ? baseLlm.bindTools(allTools) : baseLlm;

  return async (state: typeof AgentState.State) => {
    const newToolResults: string[] = [];
    const previousResults = state.toolResults.length
      ? `\n\nTest results so far:\n${state.toolResults.join("\n")}`
      : "";

    const language = languageNames.of(state.tenant.language) ?? "English";
    const languageRule = `\n\nAlways reply in ${language}, even if the user writes or speaks in another language.`;

    const conversation: BaseMessageLike[] = [
      { role: "system", content: config.systemPrompt + CONVERSATION_RULES + languageRule + previousResults },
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
        return {
          currentStep: config.name,
          nextStep: transition.name.replace("go_to_", ""),
          toolResults: newToolResults,
        };
      }

      if (toolCalls.length === 0) {
        const content = typeof response.content === "string" ? response.content : "";
        return {
          messages: content ? [{ role: "agent" as const, content }] : [],
          currentStep: config.name,
          nextStep: undefined,
          toolResults: newToolResults,
        };
      }

      conversation.push(response);
      for (const tc of toolCalls) {
        const actionTool = actionTools.find((t) => t.name === tc.name);
        const result = actionTool ? await actionTool.invoke(tc.args) : "Unknown tool";
        newToolResults.push(`${tc.name}: ${result}`);
        conversation.push(new ToolMessage({ content: String(result), tool_call_id: tc.id ?? "" }));
      }
    }

    return {
      messages: [{ role: "agent" as const, content: "Sorry, something went wrong. Let me try again." }],
      currentStep: config.name,
      nextStep: undefined,
      toolResults: newToolResults,
    };
  };
}
