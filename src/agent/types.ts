import type { StructuredToolInterface } from "@langchain/core/tools";

export interface Transition {
  to: string;
  description: string;
}

export interface NodeVariable {
  name: string;
  description: string;
  type: "string" | "string[]";
}

export interface NodeConfig {
  name: string;
  systemPrompt: string;
  model?: string;
  transitions: Transition[];
  tools?: StructuredToolInterface[];
  variables?: NodeVariable[];
}
