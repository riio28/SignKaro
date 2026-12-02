import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { NEUTRAL_POSE } from '../signLanguages/posePresets';
import { JointPose, ResolvedSignStep } from '../signLanguages/types';

export function useSignPlayer(
  steps: ResolvedSignStep[],
  initialSpeed: 0.5 | 0.75 | 1 | 1.25 = 1
) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [letterIndex, setLetterIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState<0.5 | 0.75 | 1 | 1.25>(initialSpeed);
  const timerRef = useRef<number | null>(null);

  const clearTimer = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => {
    setSpeed(initialSpeed);
  }, [initialSpeed]);

  // Auto-play when new steps arrive
  useEffect(() => {
    clearTimer();
    setCurrentIndex(0);
    setLetterIndex(0);
    setIsPlaying(steps.length > 0);
    return clearTimer;
  }, [steps]);

  const currentStep = steps[currentIndex] ?? null;

  useEffect(() => {
    clearTimer();
    if (!isPlaying || !currentStep) return;

    const isFingerspell =
      currentStep.type === 'FINGERSPELL' &&
      Array.isArray(currentStep.letterPoses) &&
      currentStep.letterPoses.length > 0;

    const stepDuration = isFingerspell
      ? Math.round(620 / speed)
      : Math.round((currentStep.durationMs || 1350) / speed);

    timerRef.current = window.setTimeout(() => {
      if (isFingerspell && letterIndex + 1 < currentStep.letterPoses!.length) {
        setLetterIndex((prev) => prev + 1);
      } else if (currentIndex + 1 < steps.length) {
        setCurrentIndex((prev) => prev + 1);
        setLetterIndex(0);
      } else {
        setIsPlaying(false);
      }
    }, stepDuration);

    return clearTimer;
  }, [isPlaying, currentIndex, letterIndex, currentStep, steps.length, speed]);

  const activePose: JointPose = useMemo(() => {
    if (!currentStep) return NEUTRAL_POSE;
    if (
      currentStep.type === 'FINGERSPELL' &&
      currentStep.letterPoses &&
      currentStep.letterPoses[letterIndex]
    ) {
      return currentStep.letterPoses[letterIndex].pose;
    }
    return currentStep.pose;
  }, [currentStep, letterIndex]);

  const activeTokenLabel = useMemo(() => {
    if (!currentStep) return '';
    if (
      currentStep.type === 'FINGERSPELL' &&
      currentStep.letterPoses &&
      currentStep.letterPoses[letterIndex]
    ) {
      return `${currentStep.token} (${currentStep.letterPoses[letterIndex].letter})`;
    }
    return currentStep.token;
  }, [currentStep, letterIndex]);

  const play = useCallback(() => {
    if (steps.length === 0) return;
    if (currentIndex >= steps.length - 1 && !isPlaying) {
      const step = steps[currentIndex];
      const atEndOfLetters =
        step?.type !== 'FINGERSPELL' ||
        !step.letterPoses ||
        letterIndex >= step.letterPoses.length - 1;
      if (atEndOfLetters) {
        setCurrentIndex(0);
        setLetterIndex(0);
      }
    }
    setIsPlaying(true);
  }, [steps, currentIndex, isPlaying, letterIndex]);

  const pause = useCallback(() => {
    setIsPlaying(false);
  }, []);

  const replay = useCallback(() => {
    if (steps.length === 0) return;
    setCurrentIndex(0);
    setLetterIndex(0);
    setIsPlaying(true);
  }, [steps.length]);

  const jumpToStep = useCallback(
    (index: number) => {
      if (index < 0 || index >= steps.length) return;
      setCurrentIndex(index);
      setLetterIndex(0);
      setIsPlaying(true);
    },
    [steps.length]
  );

  return {
    currentIndex,
    letterIndex,
    currentStep,
    activePose,
    activeTokenLabel,
    isPlaying,
    speed,
    setSpeed,
    play,
    pause,
    replay,
    jumpToStep,
  };
}
