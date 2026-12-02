import {
  ArmPose,
  FacialExpression,
  FingerExtensionTarget,
  HandShapeType,
  JointPose,
  MotionStyle,
} from './types';

export const REST_LEFT_ARM: ArmPose = {
  shoulder: [0.12, 0.05, 0.16],
  elbow: [-0.35, 0.0, -0.15],
  wrist: [0.0, 0.0, 0.0],
  handShape: 'flat',
};

export const REST_RIGHT_ARM: ArmPose = {
  shoulder: [0.12, -0.05, -0.16],
  elbow: [-0.35, 0.0, 0.15],
  wrist: [0.0, 0.0, 0.0],
  handShape: 'flat',
};

export const NEUTRAL_POSE: JointPose = {
  left: REST_LEFT_ARM,
  right: REST_RIGHT_ARM,
  headTilt: 0,
  headNod: 0,
  torsoLean: 0,
  motion: 'static',
  expression: 'neutral',
};

export function makePose(config: {
  right: Partial<ArmPose>;
  left?: Partial<ArmPose>;
  headTilt?: number;
  headNod?: number;
  torsoLean?: number;
  motion?: MotionStyle;
  expression?: FacialExpression;
}): JointPose {
  return {
    left: { ...REST_LEFT_ARM, ...(config.left || {}) },
    right: { ...REST_RIGHT_ARM, ...config.right },
    headTilt: config.headTilt ?? 0,
    headNod: config.headNod ?? 0,
    torsoLean: config.torsoLean ?? 0,
    motion: config.motion ?? 'static',
    expression: config.expression ?? 'neutral',
  };
}

export const HAND_SHAPE_TARGETS: Record<HandShapeType, FingerExtensionTarget> = {
  open: { thumb: 0.9, index: 0.95, middle: 0.95, ring: 0.95, pinky: 0.95 },
  flat: { thumb: 0.55, index: 0.95, middle: 0.95, ring: 0.95, pinky: 0.95 },
  fist: { thumb: 0.25, index: 0.1, middle: 0.1, ring: 0.1, pinky: 0.1 },
  point: { thumb: 0.3, index: 0.95, middle: 0.1, ring: 0.1, pinky: 0.1 },
  pinch: { thumb: 0.45, index: 0.45, middle: 0.25, ring: 0.15, pinky: 0.15 },
  peace: { thumb: 0.25, index: 0.95, middle: 0.95, ring: 0.1, pinky: 0.1 },
  thumbsUp: { thumb: 0.95, index: 0.1, middle: 0.1, ring: 0.1, pinky: 0.1 },
  ily: { thumb: 0.95, index: 0.95, middle: 0.1, ring: 0.1, pinky: 0.95 },
  cup: { thumb: 0.7, index: 0.65, middle: 0.65, ring: 0.65, pinky: 0.65 },
  ok: { thumb: 0.45, index: 0.45, middle: 0.9, ring: 0.9, pinky: 0.9 },
  lShape: { thumb: 0.95, index: 0.95, middle: 0.1, ring: 0.1, pinky: 0.1 },
  cShape: { thumb: 0.65, index: 0.6, middle: 0.6, ring: 0.6, pinky: 0.6 },
  claw: { thumb: 0.65, index: 0.55, middle: 0.55, ring: 0.55, pinky: 0.55 },
};

/** Common spatial signing zones for upper-body articulation */
export const SIGN_ZONES = {
  foreheadRight: {
    shoulder: [-0.95, -0.15, -0.32] as [number, number, number],
    elbow: [-1.45, 0.2, 0.25] as [number, number, number],
    wrist: [0.15, 0.2, 0.0] as [number, number, number],
  },
  chinRight: {
    shoulder: [-0.62, -0.22, -0.18] as [number, number, number],
    elbow: [-1.48, 0.32, 0.38] as [number, number, number],
    wrist: [-0.15, 0.25, 0.0] as [number, number, number],
  },
  chestCenterRight: {
    shoulder: [-0.42, -0.28, -0.15] as [number, number, number],
    elbow: [-1.3, 0.38, 0.42] as [number, number, number],
    wrist: [0.0, 0.3, 0.1] as [number, number, number],
  },
  chestCenterLeft: {
    shoulder: [-0.42, 0.28, 0.15] as [number, number, number],
    elbow: [-1.3, -0.38, -0.42] as [number, number, number],
    wrist: [0.0, -0.3, -0.1] as [number, number, number],
  },
  neutralFrontRight: {
    shoulder: [-0.55, -0.1, -0.25] as [number, number, number],
    elbow: [-1.15, 0.12, 0.2] as [number, number, number],
    wrist: [0.1, 0.0, 0.0] as [number, number, number],
  },
  neutralFrontLeft: {
    shoulder: [-0.55, 0.1, 0.25] as [number, number, number],
    elbow: [-1.15, -0.12, -0.2] as [number, number, number],
    wrist: [0.1, 0.0, 0.0] as [number, number, number],
  },
  highWaveRight: {
    shoulder: [-1.05, -0.1, -0.58] as [number, number, number],
    elbow: [-1.1, 0.1, 0.15] as [number, number, number],
    wrist: [0.15, 0.0, 0.0] as [number, number, number],
  },
  shoulderLeftRight: {
    shoulder: [-0.5, 0.2, -0.05] as [number, number, number],
    elbow: [-1.35, 0.52, 0.45] as [number, number, number],
    wrist: [0.0, 0.2, 0.0] as [number, number, number],
  },
};
