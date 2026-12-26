import type { StructuredToolInterface } from "@langchain/core/tools";

export interface Transition {
  to: string;
  description: string;
}

export interface NodeConfig {
  name: string;
  systemPrompt: string;
  model?: string;
  transitions: Transition[];
  tools?: StructuredToolInterface[];
}
