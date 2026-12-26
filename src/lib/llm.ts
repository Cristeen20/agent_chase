import { ChatOpenAI } from "@langchain/openai";

const DEFAULT_MODEL = "gpt-5.4-mini";

export function getLLM(model: string = DEFAULT_MODEL) {
  return new ChatOpenAI({ model });
}
