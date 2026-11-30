export type Seg = 'torso' | 'upperArm' | 'forearm' | 'hand' | 'thigh' | 'shin' | 'foot';
export type SideJoint =
  | 'hip' | 'knee' | 'ankle' | 'toe' | 'heel'
  | 'shoulder' | 'elbow' | 'wrist' | 'knuckle' | 'head';

export interface SidePose {
  thigh: number;
  shin: number;
  foot: number;
  torso: number;
  upperArm: number;
  forearm: number;
  hand: number;
  head: number;
  uaScale: number;
  faScale: number;
}

export type Tone = 'primary' | 'secondary';

export interface SideGlow {
  seg: Seg;
  side: 'front' | 'back';
  t?: [number, number];
  tone?: Tone;
}

export type SideProp =
  | { kind: 'plate'; at: SideJoint; r: number; dx?: number; dy?: number }
  | { kind: 'dumbbell'; at: SideJoint }
  | { kind: 'handle'; at: SideJoint }
  | { kind: 'cable'; from: [number, number]; to: SideJoint }
  | { kind: 'rect'; x: number; y: number; w: number; h: number; rot?: number }
  | { kind: 'pad'; seg: Seg; side: 'front' | 'back'; t: number; r?: number }
  | { kind: 'bar'; at: [number, number] }
  | { kind: 'ground'; y?: number };

export interface Limb3 {
  phi: number;
  theta: number;
}
export interface ArmPose { upper: Limb3; fore: Limb3 }
export interface LegPose { thigh: Limb3; shin: Limb3 }

export interface FrontPose {
  armR: ArmPose;
  armL?: ArmPose;
  legR: LegPose;
  legL?: LegPose;
  shrug: number;
  twist: number;
  reach?: [number, number];
}

export type FrontRegion =
  | 'delt-front' | 'delt-side' | 'delt-rear' | 'chest' | 'lats' | 'traps-upper' | 'traps-mid'
  | 'abs' | 'obliques' | 'biceps' | 'triceps' | 'adductors' | 'abductors' | 'quads' | 'forearm';

export interface FrontGlow { region: FrontRegion; tone?: Tone }

export type FrontProp =
  | { kind: 'dumbbells' }
  | { kind: 'handles' }
  | { kind: 'bar'; cable?: boolean }
  | { kind: 'pullup-bar' }
  | { kind: 'seat' }
  | { kind: 'knee-pads' }
  | { kind: 'cable-from'; from: [number, number] };

export type Tempo = [number, number, number, number];

export type AnimSpec =
  | {
      rig: 'side';
      anchor: SideJoint;
      path: SidePose[];
      glow: SideGlow[];
      props?: SideProp[];
      tempo?: Tempo;
      view?: string;
    }
  | {
      rig: 'front';
      view: 'front' | 'back';
      anchor?: 'hip' | 'wrist';
      seated?: boolean;
      path: FrontPose[];
      glow: FrontGlow[];
      props?: FrontProp[];
      tempo?: Tempo;
    };

export const STANDING: SidePose = {
  thigh: 0, shin: 0, foot: 90, torso: 180, upperArm: 0, forearm: 0, hand: 0, head: NaN,
  uaScale: 1, faScale: 1,
};

export const sp = (p: Partial<SidePose>): SidePose => {
  const pose = { ...STANDING, ...p };
  if (p.hand === undefined) pose.hand = pose.forearm;
  return pose;
};

const L = (phi: number, theta = 0): Limb3 => ({ phi, theta });
export const limb = L;

export const fp = (p: {
  arm?: [number, number, number, number];
  armL?: [number, number, number, number];
  leg?: [number, number, number, number];
  legL?: [number, number, number, number];
  shrug?: number;
  twist?: number;
  reach?: [number, number];
  seated?: boolean;
}): FrontPose => {
  const arm = p.arm ?? [6, 0, 8, 0];
  const seatedLeg: [number, number, number, number] = [90, 84, 0, 0];
  const leg = p.leg ?? (p.seated ? seatedLeg : [3, 0, 2, 0]);
  const mk = (a: number[]): ArmPose => ({ upper: L(a[0], a[1]), fore: L(a[2], a[3]) });
  const mkLeg = (a: number[]): LegPose => ({ thigh: L(a[0], a[1]), shin: L(a[2], a[3]) });
  return {
    armR: mk(arm),
    armL: p.armL ? mk(p.armL) : undefined,
    legR: mkLeg(leg),
    legL: p.legL ? mkLeg(p.legL) : undefined,
    shrug: p.shrug ?? 0,
    twist: p.twist ?? 0,
    reach: p.reach,
  };
};
