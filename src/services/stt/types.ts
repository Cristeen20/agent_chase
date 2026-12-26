export interface SpeechToText {
  transcribe(audio: Buffer): Promise<string>;
}
