import {
  AudioBufferSource,
  CanvasSource,
  Mp4OutputFormat,
  Output,
  Quality,
  StreamTarget,
  getFirstEncodableAudioCodec,
  getFirstEncodableVideoCodec,
  type StreamTargetChunk,
} from "mediabunny";

const PICTURE = 14e6;
const VOICE = new Quality({ bitrate: 192e3 });

export interface Mp4 {
  add(frame: number): Promise<void>;
  finish(sound?: AudioBuffer): Promise<Blob>;
  cancel(): Promise<void>;
}

async function voiceFor(output: Output): Promise<AudioBufferSource> {
  const codec = await getFirstEncodableAudioCodec(["aac", "opus"], { quality: VOICE });
  const voice = new AudioBufferSource({ codec: codec!, quality: VOICE });
  output.addAudioTrack(voice);
  return voice;
}

export async function openMp4(
  picture: HTMLCanvasElement,
  fps: number,
  { bitrate = PICTURE, mute = false }: { bitrate?: number; mute?: boolean } = {},
): Promise<Mp4> {
  const parts: Blob[] = [];
  const pile = new WritableStream<StreamTargetChunk>({
    write: ({ data }) => void parts.push(new Blob([data])),
  });
  const format = new Mp4OutputFormat({ fastStart: "in-memory" });
  const output = new Output({ format, target: new StreamTarget(pile, { chunked: true }) });
  const quality = new Quality({ bitrate, bitrateMode: "variable" });
  const { width, height } = picture;
  const codec = await getFirstEncodableVideoCodec(["avc", "hevc", "av1", "vp9"], {
    width,
    height,
    quality,
  });
  if (!codec) throw new DOMException("映像を圧縮できない", "NotSupportedError");
  const lens = new CanvasSource(picture, { codec, quality, keyFrameInterval: 2 });
  output.addVideoTrack(lens, { frameRate: fps });
  const voice = mute ? null : await voiceFor(output);
  await output.start();
  return {
    add: (frame) => lens.add(frame / fps, 1 / fps),
    async finish(sound) {
      lens.close();
      if (sound) await voice?.add(sound);
      voice?.close();
      await output.finalize();
      return new Blob(parts, { type: format.mimeType });
    },
    cancel: () => output.cancel(),
  };
}
