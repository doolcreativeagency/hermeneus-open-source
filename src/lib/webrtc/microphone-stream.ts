import { getMicrophoneStream } from "@/lib/webrtc/audio-devices";

export class MicrophoneStreamManager {
  private stream: MediaStream | null = null;

  async acquire(deviceId?: string) {
    this.release();
    this.stream = await getMicrophoneStream(deviceId);
    return this.stream;
  }

  getStream() {
    return this.stream;
  }

  release() {
    this.stream?.getTracks().forEach((track) => track.stop());
    this.stream = null;
  }

  transferStream() {
    const stream = this.stream;
    this.stream = null;
    return stream;
  }
}
