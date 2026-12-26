import OpenAI, { toFile } from "openai";
import type { SpeechToText } from "./types.js";

export class OpenAISpeechToText implements SpeechToText {
  private client = new OpenAI();

  constructor(
    private language: string,
    private model: string = "gpt-4o-transcribe"
  ) {}

  async transcribe(audio: Buffer): Promise<string> {
    const file = await toFile(audio, "audio.webm");
    const result = await this.client.audio.transcriptions.create({
      file,
      model: this.model,
      language: this.language,
    });
    return result.text;
  }
}
