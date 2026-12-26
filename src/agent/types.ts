export interface Transition {
  to: string;
  description: string;
}

export interface NodeConfig {
  name: string;
  systemPrompt: string;
  model?: string;
  transitions: Transition[];
}
