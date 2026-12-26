export interface TextToSpeech {
  synthesize(text: string): Promise<Buffer>;
}
