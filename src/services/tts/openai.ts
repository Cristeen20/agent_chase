import OpenAI from "openai";
import type { TextToSpeech } from "./types.js";

export class OpenAITextToSpeech implements TextToSpeech {
  private client = new OpenAI();

  constructor(
    private voice: string,
    private model: string = "gpt-4o-mini-tts"
  ) {}

  async synthesize(text: string): Promise<Buffer> {
    const response = await this.client.audio.speech.create({
      model: this.model,
      voice: this.voice,
      input: text,
      response_format: "mp3",
    });
    return Buffer.from(await response.arrayBuffer());
  }
}
