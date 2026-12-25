import { clamp, pass, vec4 } from "three/tsl";
import { RenderPipeline, type Camera, type Scene, type WebGPURenderer } from "three/webgpu";
import { Bloom } from "./bloom.ts";
import { GLINT, GLOW, glareOf, grade, occlude, shaded, withNormals } from "./look.ts";
import { f1, f3 } from "./node.ts";

export interface Cutout {
  render(): void;
  dispose(): void;
}

export function createCutout(renderer: WebGPURenderer, scene: Scene, camera: Camera): Cutout {
  const seen = pass(scene, camera, { samples: 0 });
  withNormals(seen);
  const open = occlude(seen, camera, true);
  open.useTemporalFiltering = true;
  const glow = new Bloom(glareOf(seen, GLINT.still), ...GLOW);
  const figure = seen.getTextureNode("output");
  const lit = shaded(f3(figure.rgb), f1(open.getTextureNode().r));
  const drawn = new RenderPipeline(
    renderer,
    vec4(clamp(grade(renderer, f3(lit.add(glow.rgb))), 0, 1), figure.a),
  );
  drawn.outputColorTransform = false;
  return {
    render: () => drawn.render(),
    dispose: () => [seen, open, glow, drawn].forEach((h) => h.dispose()),
  };
}
