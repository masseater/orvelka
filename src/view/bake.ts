import { NoBlending, type Node, NodeMaterial, QuadMesh, type RenderTarget, type WebGPURenderer } from "three/webgpu";

export function bake(renderer: WebGPURenderer, target: RenderTarget, picture: Node<"vec4">): void {
  const m = new NodeMaterial();
  m.fragmentNode = picture;
  m.blending = NoBlending;
  m.depthTest = m.depthWrite = false;
  const was = renderer.getRenderTarget();
  renderer.setRenderTarget(target);
  new QuadMesh(m).render(renderer);
  renderer.setRenderTarget(was);
  m.dispose();
}
