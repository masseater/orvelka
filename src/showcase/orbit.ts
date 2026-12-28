import { PerspectiveCamera, Vector3 } from "three/webgpu";

export type CameraPreset = "quarter" | "front" | "side" | "back" | "top";

export const LENS = 42;

const PRESETS: Record<CameraPreset, { yaw: number; pitch: number; scale: number }> = {
  quarter: { yaw: 0.58, pitch: 0.34, scale: 1 },
  front: { yaw: 0, pitch: 0.16, scale: 0.95 },
  side: { yaw: Math.PI / 2, pitch: 0.14, scale: 1 },
  back: { yaw: Math.PI, pitch: 0.24, scale: 1 },
  top: { yaw: 0.01, pitch: 1.38, scale: 1.15 },
};

const spreadOf = (pts: Map<number, { x: number; y: number }>): number => {
  const [a, b] = [...pts.values()];
  if (!a || !b) return 0;
  return Math.hypot(b.x - a.x, b.y - a.y);
};

export class OrbitRig {
  readonly camera: PerspectiveCamera;
  readonly target = new Vector3(0, 9, 0);
  yaw = PRESETS.quarter.yaw;
  pitch = PRESETS.quarter.pitch;
  distance = 40;
  private baseDistance = 40;
  private baseYaw = PRESETS.quarter.yaw;
  private basePitch = PRESETS.quarter.pitch;
  private baseTarget = new Vector3(0, 9, 0);
  private readonly pointers = new Map<number, { x: number; y: number }>();
  private pinchDist = 0;
  private lastTap = 0;
  private moved = false;
  private readonly element: HTMLElement;
  private readonly onChange: (() => void) | undefined;

  constructor(element: HTMLElement, onChange?: () => void) {
    this.element = element;
    this.onChange = onChange;
    this.camera = new PerspectiveCamera(LENS, 16 / 9, 0.5, 3000);
    this.bind();
    this.apply();
  }

  get held(): boolean {
    return this.pointers.size > 0;
  }

  private bind(): void {
    this.element.addEventListener("pointerdown", (e) => {
      if ((e.target as HTMLElement).closest("button, select, input")) return;
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      this.element.setPointerCapture(e.pointerId);
      if (this.pointers.size === 1) {
        this.moved = false;
      } else if (this.pointers.size === 2) {
        this.moved = true;
        this.pinchDist = spreadOf(this.pointers);
      }
    });
    this.element.addEventListener("pointermove", (e) => {
      const prev = this.pointers.get(e.pointerId);
      if (!prev) return;
      const dx = e.clientX - prev.x;
      const dy = e.clientY - prev.y;
      prev.x = e.clientX;
      prev.y = e.clientY;
      if (this.pointers.size >= 2) {
        const nextDist = spreadOf(this.pointers);
        if (this.pinchDist > 0 && nextDist > 0) {
          this.distance = Math.max(4, Math.min(360, this.distance * (this.pinchDist / nextDist)));
          this.apply();
        }
        this.pinchDist = nextDist;
        this.moved = true;
        return;
      }
      if (Math.hypot(dx, dy) > 2) this.moved = true;
      this.yaw -= dx * 0.008;
      this.pitch = Math.max(-0.25, Math.min(1.48, this.pitch + dy * 0.008));
      this.apply();
    });
    const end = (e: PointerEvent): void => {
      if (!this.pointers.has(e.pointerId)) return;
      this.pointers.delete(e.pointerId);
      if (this.pointers.size < 2) this.pinchDist = 0;
      if (
        e.type === "pointerup" &&
        e.pointerType === "touch" &&
        !this.moved &&
        this.pointers.size === 0
      ) {
        const now = performance.now();
        if (now - this.lastTap < 300) {
          this.lastTap = 0;
          this.reset();
        } else {
          this.lastTap = now;
        }
      }
    };
    this.element.addEventListener("pointerup", end);
    this.element.addEventListener("pointercancel", end);
    this.element.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        const factor = Math.exp(e.deltaY * 0.0012);
        this.distance = Math.max(4, Math.min(360, this.distance * factor));
        this.apply();
      },
      { passive: false },
    );
    this.element.addEventListener("dblclick", (e) => {
      if ((e.target as HTMLElement).closest("button, select, input")) return;
      this.reset();
    });
  }

  resize(width: number, height: number): void {
    this.camera.aspect = width / Math.max(1, height);
    this.camera.updateProjectionMatrix();
  }

  adopt(pos: Vector3, target: readonly [number, number, number]): void {
    this.target.set(target[0], target[1], target[2]);
    this.baseTarget.copy(this.target);
    const offset = pos.clone().sub(this.target);
    const dist = Math.max(4, offset.length());
    this.distance = dist;
    this.baseDistance = dist;
    this.pitch = Math.max(
      -0.25,
      Math.min(1.48, Math.asin(Math.max(-1, Math.min(1, offset.y / dist)))),
    );
    this.yaw = Math.atan2(offset.x, offset.z);
    this.baseYaw = this.yaw;
    this.basePitch = this.pitch;
    this.apply();
  }

  preset(name: CameraPreset): void {
    const p = PRESETS[name];
    this.yaw = p.yaw;
    this.pitch = p.pitch;
    this.distance = this.baseDistance * p.scale;
    this.apply();
  }

  reset(): void {
    this.yaw = this.baseYaw;
    this.pitch = this.basePitch;
    this.distance = this.baseDistance;
    this.target.copy(this.baseTarget);
    this.apply();
  }

  follow(x: number, y: number, z: number): void {
    this.target.set(x, y, z);
    this.apply();
  }

  apply(): void {
    const cp = Math.cos(this.pitch);
    this.camera.position.set(
      this.target.x + Math.sin(this.yaw) * cp * this.distance,
      this.target.y + Math.sin(this.pitch) * this.distance,
      this.target.z + Math.cos(this.yaw) * cp * this.distance,
    );
    this.camera.lookAt(this.target);
    this.onChange?.();
  }
}
