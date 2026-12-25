import {
  AudioBufferSource,
  CanvasSource,
  Mp4OutputFormat,
  Output,
  Quality,
  StreamTarget,
  getFirstEncodableAudioCodec,
  type StreamTargetChunk,
} from "mediabunny";

const PICTURE = new Quality({ bitrate: 14e6, bitrateMode: "variable" });
const VOICE = new Quality({ bitrate: 192e3 });

export interface Mp4 {
  add(frame: number): Promise<void>;
  finish(sound: AudioBuffer): Promise<Blob>;
}

export async function openMp4(picture: HTMLCanvasElement, fps: number): Promise<Mp4> {
  const parts: Blob[] = [];
  const pile = new WritableStream<StreamTargetChunk>({
    write: ({ data }) => void parts.push(new Blob([data])),
  });
  const format = new Mp4OutputFormat({ fastStart: "in-memory" });
  const output = new Output({ format, target: new StreamTarget(pile, { chunked: true }) });
  const lens = new CanvasSource(picture, { codec: "avc", quality: PICTURE, keyFrameInterval: 2 });
  const codec = await getFirstEncodableAudioCodec(["aac", "opus"], { quality: VOICE });
  const voice = new AudioBufferSource({ codec: codec!, quality: VOICE });
  output.addVideoTrack(lens, { frameRate: fps });
  output.addAudioTrack(voice);
  await output.start();
  return {
    add: (frame) => lens.add(frame / fps, 1 / fps),
    async finish(sound) {
      lens.close();
      await voice.add(sound);
      voice.close();
      await output.finalize();
      return new Blob(parts, { type: format.mimeType });
    },
  };
}
