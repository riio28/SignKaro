import { FilesetResolver, HandLandmarker, NormalizedLandmark } from '@mediapipe/tasks-vision';
import { FingerExtensionTarget } from '../signLanguages/types';

let cachedLandmarker: HandLandmarker | null = null;
let initPromise: Promise<HandLandmarker> | null = null;

const HAND_CONNECTIONS: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [0, 17], [17, 18], [18, 19], [19, 20],
];

export async function getHandLandmarker(): Promise<HandLandmarker> {
  if (cachedLandmarker) return cachedLandmarker;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    const vision = await FilesetResolver.forVisionTasks(
      'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/wasm'
    );
    const landmarker = await HandLandmarker.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath:
          'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
        delegate: 'GPU',
      },
      runningMode: 'VIDEO',
      numHands: 2,
    });
    cachedLandmarker = landmarker;
    return landmarker;
  })();

  try {
    return await initPromise;
  } catch (err) {
    initPromise = null;
    throw err;
  }
}

function dist(a: NormalizedLandmark, b: NormalizedLandmark): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const dz = (a.z ?? 0) - (b.z ?? 0);
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

/**
 * Estimates normalized finger openness [0..1] from 21 MediaPipe hand landmarks.
 */
export function extractFingerExtensions(landmarks: NormalizedLandmark[]): FingerExtensionTarget {
  const wrist = landmarks[0];
  const palmSize = Math.max(0.05, dist(wrist, landmarks[9]));

  const fingerRatio = (tipIdx: number, pipIdx: number) => {
    const tipDist = dist(wrist, landmarks[tipIdx]) / palmSize;
    const pipDist = dist(wrist, landmarks[pipIdx]) / palmSize;
    const raw = (tipDist - pipDist * 0.65) / 0.85;
    return Math.max(0, Math.min(1, raw));
  };

  // Thumb uses distance from pinky MCP (17) normalized by palm size
  const thumbSpan = dist(landmarks[4], landmarks[17]) / palmSize;
  const thumb = Math.max(0, Math.min(1, (thumbSpan - 0.55) / 0.95));

  return {
    thumb,
    index: fingerRatio(8, 6),
    middle: fingerRatio(12, 10),
    ring: fingerRatio(16, 14),
    pinky: fingerRatio(20, 18),
  };
}

export function compareHandPoseToTarget(
  detected: FingerExtensionTarget,
  target: FingerExtensionTarget
): {
  score: number;
  feedback: 'Good job!' | 'Try adjusting your hand position' | 'Practice again';
  detail: string;
} {
  const keys: (keyof Pick<
    FingerExtensionTarget,
    'thumb' | 'index' | 'middle' | 'ring' | 'pinky'
  >)[] = ['thumb', 'index', 'middle', 'ring', 'pinky'];

  let totalDiff = 0;
  let worstFinger = 'hand';
  let worstDiff = 0;

  for (const k of keys) {
    const d = Math.abs(detected[k] - target[k]);
    totalDiff += d;
    if (d > worstDiff) {
      worstDiff = d;
      worstFinger = k;
    }
  }

  const avgDiff = totalDiff / keys.length;
  const score = Math.round(Math.max(0, Math.min(100, (1 - avgDiff * 1.18) * 100)));

  if (score >= 78) {
    return {
      score,
      feedback: 'Good job!',
      detail: 'Your hand shape closely matches the reference posture.',
    };
  }
  if (score >= 54) {
    return {
      score,
      feedback: 'Try adjusting your hand position',
      detail: `Check your ${worstFinger} finger alignment and keep palm clearly facing camera.`,
    };
  }
  return {
    score,
    feedback: 'Practice again',
    detail: `Adjust your ${worstFinger} curl and center your hand inside the frame.`,
  };
}

export function drawHandLandmarksOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  hands: NormalizedLandmark[][]
) {
  ctx.clearRect(0, 0, width, height);
  for (const landmarks of hands) {
    ctx.strokeStyle = 'rgba(59, 130, 246, 0.9)';
    ctx.lineWidth = 2.5;
    for (const [startIdx, endIdx] of HAND_CONNECTIONS) {
      const a = landmarks[startIdx];
      const b = landmarks[endIdx];
      if (!a || !b) continue;
      ctx.beginPath();
      ctx.moveTo((1 - a.x) * width, a.y * height);
      ctx.lineTo((1 - b.x) * width, b.y * height);
      ctx.stroke();
    }

    for (let i = 0; i < landmarks.length; i++) {
      const lm = landmarks[i];
      const x = (1 - lm.x) * width;
      const y = lm.y * height;
      ctx.beginPath();
      ctx.arc(x, y, i === 0 || i % 4 === 0 ? 4.5 : 3, 0, Math.PI * 2);
      ctx.fillStyle = i % 4 === 0 ? '#a855f7' : '#e0f2fe';
      ctx.fill();
    }
  }
}
