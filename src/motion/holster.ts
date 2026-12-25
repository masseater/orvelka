import { Euler, Matrix4, Quaternion, Vector3, type Bone } from "three/webgpu";
import { clamp } from "#/math.ts";
import { ease, mix } from "./keyframes.ts";
import type { Kit } from "./kit.ts";
import { chain } from "./leg.ts";
import type { Deed } from "./perform.ts";
import { barWay } from "./winch.ts";

export const NIL = 0.0001;
const UP = new Vector3(0, 1, 0);
const SLUNG = new Quaternion()
  .setFromAxisAngle(UP, -Math.PI / 2)
  .multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), Math.PI / 2));
const PEG = { size: 1.2, at: -0.85 };
const SLING = { at: [-1.5, 1.6, -2.9], turn: [0.1, Math.PI, 0.5] } as const;

interface Dock {
  bone: Bone;
  at: Vector3;
  way: Quaternion;
  size: number;
}

function dockOf(bones: Record<string, Bone>): Dock | null {
  if (bones["keel"]) return { bone: bones["keel"], at: new Vector3(), way: SLUNG, size: 1 };
  if (!bones["barFR"]) return null;
  const { way, face } = barWay("barFR");
  return {
    bone: bones["barFR"],
    at: way.clone().multiplyScalar(PEG.at),
    way: new Quaternion().setFromRotationMatrix(
      new Matrix4().makeBasis(face, way.clone().cross(face), way),
    ),
    size: PEG.size,
  };
}

export class Holster {
  private readonly kit: Kit;
  private readonly dock: Dock | null;
  private stow = 0;
  private clutch = 0;

  constructor(kit: Kit) {
    this.kit = kit;
    this.dock = dockOf(kit.rig.bones);
  }

  get slung(): number {
    return Math.max(this.stow, this.clutch);
  }

  unseen(act: () => void): void {
    const { rig, body, p } = this.kit;
    const { gun, blade } = rig.bones;
    const drawn = !this.dock && this.stow > 0.3 && p.blade <= 0.5;
    if (gun && drawn) {
      gun.position.copy(body.rest["gun"]!);
      gun.quaternion.identity();
    }
    const away = drawn ? undefined : this.slung > 0.3 ? gun : this.dock && blade;
    const size = away?.scale.x ?? 1;
    away?.scale.setScalar(NIL);
    act();
    away?.scale.setScalar(size);
  }

  trade(deed: Deed | null): void {
    this.stow = clamp(this.stow + (this.kit.p.blade > 0.5 ? 0.22 : -0.22), 0, 1);
    if (!this.dock) return;
    const busy = !!deed && !deed.armed;
    this.clutch = clamp(
      this.clutch + (deed?.armed ? 0.34 : busy ? -0.34 : this.stow > 0 ? 0 : -0.17),
      0,
      1,
    );
  }

  sheathe(): void {
    const { rig, body, style } = this.kit;
    const gun = rig.bones["gun"];
    const k = ease(this.slung);
    if (!gun || k < 0.01) return;
    gun.position.copy(body.rest["gun"]!);
    const chest = chain(rig.bones["chest"]!, new Matrix4());
    const hand = chain(rig.bones["wristR"]!, new Matrix4());
    const pos = new Vector3();
    const q = new Quaternion();
    const one = new Vector3(1, 1, 1);
    chest
      .clone()
      .invert()
      .multiply(hand)
      .multiply(new Matrix4().makeTranslation(gun.position))
      .decompose(pos, q, new Vector3());
    const arc = Math.sin(k * Math.PI);
    const { at, turn } = style.sling ?? SLING;
    pos.lerp(new Vector3(...at), k);
    const round = body.around(pos.clone().add(new Vector3(-3 * arc, -0.6 * arc, 0)), -1, 1.7, 0);
    pos.lerp(round, ease(arc * 1.6));
    q.slerp(new Quaternion().setFromEuler(new Euler(...turn)), k * k);
    hand
      .invert()
      .multiply(chest)
      .multiply(new Matrix4().compose(pos, q, one))
      .decompose(gun.position, gun.quaternion, new Vector3());
  }

  unship(hold = false): void {
    const { rig, body } = this.kit;
    const { blade, wristR } = rig.bones;
    const { dock } = this;
    if (!dock || !blade || !wristR) return;
    const home = body.rest["blade"]!;
    const k = ease(this.stow);
    dock.bone.scale.setScalar(1);
    const berth = chain(dock.bone, new Matrix4());
    dock.bone.scale.setScalar(k > 0.01 ? NIL : 1);
    blade.scale.setScalar(k > 0.01 ? mix(dock.size, 1, k) : NIL);
    blade.position.copy(home);
    blade.quaternion.identity();
    if (k > 0.99) return;
    const pose = (m: Matrix4): [Vector3, Quaternion] => {
      const [at, turn] = [new Vector3(), new Quaternion()];
      m.decompose(at, turn, new Vector3());
      return [at, turn];
    };
    const one = new Vector3(1, 1, 1);
    const chest = chain(rig.bones["chest"]!, new Matrix4());
    const inv = chest.clone().invert();
    const [, way] = pose(berth);
    const slot = dock.at.clone().applyMatrix4(berth);
    way.multiply(dock.way);
    const hand = chain(wristR, new Matrix4());
    const [palm, turn] = pose(hand.clone().multiply(new Matrix4().makeTranslation(home)));
    const arc = Math.sin(k * Math.PI);
    const at = slot.lerp(palm, k).applyMatrix4(inv);
    const round = body.around(
      at.clone().add(new Vector3(-1.4 * arc, 2.4 * arc, -0.4 * arc)),
      -1,
      1.1,
      0,
    );
    at.lerp(round, ease(arc * 1.4));
    way.slerp(turn, k);
    if (hold && this.clutch > 0.02)
      return body.wield(
        "R",
        home,
        body.around(at, -1, 1.1, 0).applyMatrix4(chest),
        new Vector3(0, 0, 1).applyQuaternion(way),
        new Vector3(0, 1, 0).applyQuaternion(way),
        ease(this.clutch),
      );
    at.applyMatrix4(chest);
    if (k > 0.01)
      hand
        .invert()
        .multiply(new Matrix4().compose(at, way, one))
        .decompose(blade.position, blade.quaternion, new Vector3());
  }
}
