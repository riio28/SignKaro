import {
  ArmPose,
  FacialExpression,
  FingerExtensionTarget,
  HandShapeType,
  JointPose,
  MotionStyle,
} from './types';

export const REST_LEFT_ARM: ArmPose = {
  shoulder: [-0.22, 0.06, 0.14],
  elbow: [-1.55, -0.14, -0.34],
  wrist: [-0.22, -1.35, -0.05],
  handShape: 'cup',
};

export const REST_RIGHT_ARM: ArmPose = {
  shoulder: [-0.22, -0.06, -0.14],
  elbow: [-1.55, 0.14, 0.34],
  wrist: [-0.22, 1.35, 0.05],
  handShape: 'cup',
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
  open: { thumb: 0.92, index: 0.96, middle: 0.96, ring: 0.96, pinky: 0.96 },
  flat: { thumb: 0.58, index: 0.96, middle: 0.96, ring: 0.96, pinky: 0.96 },
  fist: { thumb: 0.25, index: 0.08, middle: 0.08, ring: 0.08, pinky: 0.08 },
  point: { thumb: 0.28, index: 0.96, middle: 0.08, ring: 0.08, pinky: 0.08 },
  pinch: { thumb: 0.45, index: 0.45, middle: 0.25, ring: 0.14, pinky: 0.14 },
  peace: { thumb: 0.25, index: 0.96, middle: 0.96, ring: 0.08, pinky: 0.08 },
  thumbsUp: { thumb: 0.96, index: 0.08, middle: 0.08, ring: 0.08, pinky: 0.08 },
  ily: { thumb: 0.96, index: 0.96, middle: 0.08, ring: 0.08, pinky: 0.96 },
  cup: { thumb: 0.72, index: 0.68, middle: 0.66, ring: 0.64, pinky: 0.62 },
  ok: { thumb: 0.45, index: 0.45, middle: 0.92, ring: 0.92, pinky: 0.92 },
  lShape: { thumb: 0.96, index: 0.96, middle: 0.08, ring: 0.08, pinky: 0.08 },
  cShape: { thumb: 0.68, index: 0.62, middle: 0.62, ring: 0.62, pinky: 0.62 },
  claw: { thumb: 0.66, index: 0.54, middle: 0.54, ring: 0.54, pinky: 0.54 },
};

/** Common spatial signing zones with lifted forearms and prominent upright palms */
export const SIGN_ZONES = {
  foreheadRight: {
    shoulder: [-0.74, -0.08, -0.22] as [number, number, number],
    elbow: [-2.06, 0.14, 0.18] as [number, number, number],
    wrist: [-0.1, 2.72, 0.0] as [number, number, number],
  },
  chinRight: {
    shoulder: [-0.48, -0.1, -0.12] as [number, number, number],
    elbow: [-2.26, 0.18, 0.36] as [number, number, number],
    wrist: [-0.18, 0.52, 0.05] as [number, number, number],
  },
  chestCenterRight: {
    shoulder: [-0.34, -0.12, -0.1] as [number, number, number],
    elbow: [-2.28, 0.22, 0.44] as [number, number, number],
    wrist: [-0.1, 0.45, 0.08] as [number, number, number],
  },
  chestCenterLeft: {
    shoulder: [-0.34, 0.12, 0.1] as [number, number, number],
    elbow: [-2.28, -0.22, -0.44] as [number, number, number],
    wrist: [-0.1, -0.45, -0.08] as [number, number, number],
  },
  neutralFrontRight: {
    shoulder: [-0.28, -0.05, -0.18] as [number, number, number],
    elbow: [-2.46, 0.08, 0.14] as [number, number, number],
    wrist: [-0.14, 2.85, 0.0] as [number, number, number],
  },
  neutralFrontLeft: {
    shoulder: [-0.28, 0.05, 0.18] as [number, number, number],
    elbow: [-2.46, -0.08, -0.14] as [number, number, number],
    wrist: [-0.14, -2.85, 0.0] as [number, number, number],
  },
  highWaveRight: {
    shoulder: [-0.55, -0.06, -0.32] as [number, number, number],
    elbow: [-2.22, 0.08, 0.1] as [number, number, number],
    wrist: [-0.08, 2.95, 0.0] as [number, number, number],
  },
  shoulderLeftRight: {
    shoulder: [-0.38, 0.16, -0.05] as [number, number, number],
    elbow: [-2.28, 0.32, 0.46] as [number, number, number],
    wrist: [-0.1, 0.35, 0.0] as [number, number, number],
  },
};
