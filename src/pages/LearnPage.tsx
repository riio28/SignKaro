import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  CameraOff,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Heart,
  Play,
  RotateCcw,
} from 'lucide-react';
import { AssistantPanel } from '../components/AssistantPanel';
import { BotSelectorBar } from '../components/BotSelectorBar';
import { SignAvatar3D } from '../components/SignAvatar3D';
import {
  compareHandPoseToTarget,
  drawHandLandmarksOverlay,
  extractFingerExtensions,
  getHandLandmarker,
} from '../services/handLandmarkMatcher';
import { recordLessonProgress, toggleFavoriteSign } from '../services/translationEngine';
import {
  getSignLanguageModule,
  getVariantForLanguage,
  SIGN_LANGUAGE_LIST,
} from '../signLanguages/registry';
import { ALL_LEXICON_ENTRIES } from '../signLanguages/sharedLexicon';
import {
  BotCharacterId,
  LearningCategory,
  LearningLevel,
  SignLanguageCode,
  UserAppState,
} from '../signLanguages/types';

interface LearnPageProps {
  appState: UserAppState;
  onChangeSignLanguage: (lang: SignLanguageCode) => void;
  onSelectBot: (bot: BotCharacterId) => void;
  onStateUpdated: (next: UserAppState) => void;
}

const CATEGORIES: ('All' | LearningCategory)[] = [
  'All',
  'Alphabet',
  'Numbers',
  'Greetings',
  'Everyday communication',
  'Family',
  'Food',
  'Education',
  'Emergency signs',
];

const LEVELS: ('all' | LearningLevel)[] = ['all', 'beginner', 'intermediate', 'advanced'];

export const LearnPage: React.FC<LearnPageProps> = ({
  appState,
  onChangeSignLanguage,
  onSelectBot,
  onStateUpdated,
}) => {
  const { settings, completedLessonIds, favoriteSignIds, practiceScores } = appState;
  const signLanguage = settings.signLanguage;
  const activeBot = settings.activeBot;
  const activeModule = getSignLanguageModule(signLanguage);

  const [selectedCategory, setSelectedCategory] = useState<'All' | LearningCategory>('Greetings');
  const [selectedLevel, setSelectedLevel] = useState<'all' | LearningLevel>('all');
  const [fingerspellLabOpen, setFingerspellLabOpen] = useState(false);
  const [activeLetter, setActiveLetter] = useState('A');
  const [lessonIndex, setLessonIndex] = useState(0);

  const [isPlaying, setIsPlaying] = useState(true);
  const [slowMode, setSlowMode] = useState(false);

  // Webcam MediaPipe state
  const [webcamActive, setWebcamActive] = useState(false);
  const [landmarkerLoading, setLandmarkerLoading] = useState(false);
  const [webcamError, setWebcamError] = useState<string | null>(null);
  const [similarityScore, setSimilarityScore] = useState<number | null>(null);
  const [practiceFeedback, setPracticeFeedback] = useState<string>(
    'Open webcam and show the handshape to check similarity.'
  );
  const [practiceDetail, setPracticeDetail] = useState<string>('');

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number>(0);

  const filteredLessons = useMemo(() => {
    return ALL_LEXICON_ENTRIES.filter((entry) => {
      const catOk = selectedCategory === 'All' || entry.category === selectedCategory;
      const lvlOk = selectedLevel === 'all' || entry.level === selectedLevel;
      return catOk && lvlOk;
    });
  }, [selectedCategory, selectedLevel]);

  useEffect(() => {
    setLessonIndex(0);
  }, [selectedCategory, selectedLevel]);

  const currentLesson = filteredLessons[lessonIndex] ?? ALL_LEXICON_ENTRIES[0];
  const currentVariant = getVariantForLanguage(currentLesson, signLanguage);

  const activeAlphabetSpec = activeModule.alphabet[activeLetter];

  const activePose = fingerspellLabOpen
    ? activeAlphabetSpec?.pose ?? currentVariant.pose
    : currentVariant.pose;

  const activeTarget = fingerspellLabOpen
    ? activeAlphabetSpec?.handTarget ?? currentVariant.handTarget
    : currentVariant.handTarget;

  const activeTargetRef = useRef(activeTarget);
  activeTargetRef.current = activeTarget;

  const stopWebcamPractice = () => {
    cancelAnimationFrame(rafRef.current);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) videoRef.current.srcObject = null;
    setWebcamActive(false);
  };

  useEffect(() => {
    return () => stopWebcamPractice();
  }, []);

  const startWebcamPractice = async () => {
    setWebcamError(null);
    setLandmarkerLoading(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480, facingMode: 'user' },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      const handLandmarker = await getHandLandmarker();
      setWebcamActive(true);
      setLandmarkerLoading(false);

      let lastVideoTime = -1;
      const detectLoop = () => {
        const video = videoRef.current;
        const canvas = overlayCanvasRef.current;
        if (!video || !canvas || !streamRef.current) return;

        if (video.readyState >= 2 && video.currentTime !== lastVideoTime) {
          lastVideoTime = video.currentTime;
          canvas.width = video.videoWidth || 640;
          canvas.height = video.videoHeight || 480;
          const ctx = canvas.getContext('2d');

          const res = handLandmarker.detectForVideo(video, performance.now());
          if (ctx) {
            drawHandLandmarksOverlay(ctx, canvas.width, canvas.height, res.landmarks || []);
          }

          if (res.landmarks && res.landmarks.length > 0) {
            const detected = extractFingerExtensions(res.landmarks[0]);
            const evalRes = compareHandPoseToTarget(detected, activeTargetRef.current);
            setSimilarityScore(evalRes.score);
            setPracticeFeedback(evalRes.feedback);
            setPracticeDetail(evalRes.detail);
          } else {
            setSimilarityScore(null);
            setPracticeFeedback('No hand detected yet');
            setPracticeDetail('Hold your hand clearly centered in front of the webcam.');
          }
        }
        rafRef.current = requestAnimationFrame(detectLoop);
      };

      rafRef.current = requestAnimationFrame(detectLoop);
    } catch (err) {
      setLandmarkerLoading(false);
      stopWebcamPractice();
      setWebcamError(
        err instanceof Error
          ? `Webcam / MediaPipe unavailable: ${err.message}`
          : 'Unable to access webcam for hand tracking.'
      );
    }
  };

  const handleSaveScoreOrComplete = async (markComplete: boolean) => {
    const next = await recordLessonProgress({
      lessonId: currentLesson.id,
      lessonWord: currentLesson.word,
      signLanguage,
      score: similarityScore ?? undefined,
      markComplete,
    });
    onStateUpdated(next);
  };

  const handleToggleFavorite = async () => {
    const next = await toggleFavoriteSign({
      signId: currentLesson.id,
      signWord: currentLesson.word,
      signLanguage,
    });
    onStateUpdated(next);
  };

  const isCompleted = completedLessonIds.includes(currentLesson.id);
  const isFavorited = favoriteSignIds.includes(currentLesson.id);
  const bestScore = practiceScores[currentLesson.id];

  return (
    <div className="space-y-5">
      {/* Header + Language & Mode Toggle */}
      <div className="flex flex-col gap-4 rounded-3xl border border-[#EADEC9] bg-gradient-to-r from-[#FDF6E1] via-[#FFFDF9] to-[#FCF0F4] p-5 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#2D2522]">
            Learn Mode — Interactive Sign Language Curriculum
          </h1>
          <p className="mt-0.5 text-xs text-[#635955]">
            {activeModule.name} ({activeModule.handMode} fingerspelling) · {filteredLessons.length}{' '}
            lessons matching filter
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex rounded-xl border border-[#EAE0CE] bg-[#FFFDF8] p-1">
            {SIGN_LANGUAGE_LIST.map((mod) => (
              <button
                key={mod.code}
                type="button"
                onClick={() => onChangeSignLanguage(mod.code)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  signLanguage === mod.code
                    ? 'bg-[#2D2522] text-[#FFFDF8]'
                    : 'text-[#635955] hover:bg-[#FDF4DC] hover:text-[#2D2522]'
                }`}
              >
                {mod.code}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setFingerspellLabOpen((v) => !v)}
            className={`rounded-xl border px-3.5 py-2 text-xs font-semibold whitespace-nowrap ${
              fingerspellLabOpen
                ? 'border-[#DF9EB1] bg-[#FCE7EE] text-[#2D2522]'
                : 'border-[#EAD4BA] bg-[#FDF5DC] text-[#2D2522] hover:bg-[#F9EAC1]'
            }`}
          >
            {fingerspellLabOpen ? 'Back to Category Lessons' : `${signLanguage} Fingerspelling A–Z`}
          </button>
        </div>
      </div>

      {/* Featured Maya Card */}
      <div className="rounded-2xl border border-[#EBE2D5] bg-[#FFFDF9]/95 px-5 py-3.5">
        <BotSelectorBar activeBot={activeBot} onSelectBot={onSelectBot} compact />
      </div>

      {/* Category & Level Filter Bars (hidden when A-Z Fingerspelling Lab is open) */}
      {!fingerspellLabOpen ? (
        <div className="flex flex-col gap-3 rounded-2xl border border-[#EBE2D5] bg-[#FFFDF9] p-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-xl px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
                  selectedCategory === cat
                    ? 'bg-gradient-to-r from-[#F6E2AA] to-[#F4D3DD] font-semibold text-[#2D2522]'
                    : 'border border-[#EBE2D5] bg-[#FCF9F2] text-[#635955] hover:bg-[#FDF4DC] hover:text-[#2D2522]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EFE7DA] pt-3">
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-[#8B7F79] mr-1">Level</span>
              {LEVELS.map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setSelectedLevel(lvl)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium capitalize ${
                    selectedLevel === lvl
                      ? 'bg-[#2D2522] text-[#FFFDF8]'
                      : 'border border-[#EBE2D5] bg-[#FCF9F2] text-[#635955] hover:text-[#2D2522]'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
            <div className="text-xs text-[#8B7F79] tabular-nums">
              Lesson {lessonIndex + 1} of {Math.max(1, filteredLessons.length)}
            </div>
          </div>
        </div>
      ) : (
        /* Fingerspelling A-Z Interactive Grid */
        <div className="rounded-2xl border border-[#EBE2D5] bg-[#FFFDF9] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-sm font-semibold text-[#2D2522]">
                {signLanguage} Fingerspelling Alphabet ({activeModule.handMode})
              </h2>
              <p className="text-xs text-[#635955]">{activeModule.fingerspellingNotes}</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map((letter) => (
              <button
                key={letter}
                type="button"
                onClick={() => {
                  setActiveLetter(letter);
                  setIsPlaying(true);
                }}
                className={`h-9 w-9 rounded-xl font-mono text-xs font-semibold ${
                  activeLetter === letter
                    ? 'bg-gradient-to-br from-[#F6E2AA] to-[#F4D3DD] text-[#2D2522] border border-[#DFBE78]'
                    : 'border border-[#EBE2D5] bg-[#FCF9F2] text-[#635955] hover:border-[#DFBE78] hover:text-[#2D2522]'
                }`}
              >
                {letter}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Main Lesson & Webcam Practice Grid */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left: 3D Maya Demonstration + Lesson Steps */}
        <div className="space-y-4 lg:col-span-7">
          <div className="rounded-2xl border border-[#EBE2D5] bg-[#FFFDF9] p-4 sm:p-5 space-y-4">
            <SignAvatar3D
              activeBot={activeBot}
              pose={activePose}
              isPlaying={isPlaying}
              speed={slowMode ? 0.5 : 1}
              activeToken={fingerspellLabOpen ? `LETTER-${activeLetter}` : currentLesson.gloss}
              isFingerspelling={fingerspellLabOpen}
              nonManualCue={
                fingerspellLabOpen
                  ? activeAlphabetSpec?.description
                  : currentVariant.nonManualCue
              }
              caption={
                fingerspellLabOpen
                  ? activeAlphabetSpec?.description
                  : `${currentLesson.word} — ${currentLesson.meaning}`
              }
              highContrastCaptions={settings.highContrastCaptions}
              showGlossOverlay={settings.showGlossOverlay}
              compact
            />

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EFE7DA] pt-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsPlaying((p) => !p)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#2D2522] px-3.5 py-2 text-xs font-semibold text-[#FFFDF8] hover:bg-[#463A35]"
                >
                  <Play className="h-3.5 w-3.5" />
                  {isPlaying ? 'Pause' : 'Play'}
                </button>
                <button
                  type="button"
                  onClick={() => setSlowMode((s) => !s)}
                  className={`rounded-xl border px-3 py-2 text-xs font-medium ${
                    slowMode
                      ? 'border-[#DFBE78] bg-[#FDF1CB] text-[#2D2522]'
                      : 'border-[#E7DCC9] bg-[#FDF8EB] text-[#635955] hover:text-[#2D2522]'
                  }`}
                >
                  {slowMode ? 'Slow Motion (0.5x)' : 'Normal Speed (1x)'}
                </button>
              </div>

              {!fingerspellLabOpen && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={lessonIndex === 0}
                    onClick={() => setLessonIndex((i) => Math.max(0, i - 1))}
                    className="inline-flex items-center gap-1 rounded-xl border border-[#E7DCC9] bg-[#FFFDF8] px-3 py-2 text-xs font-medium text-[#2D2522] hover:bg-[#FDF4DC] disabled:opacity-40"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={lessonIndex >= filteredLessons.length - 1}
                    onClick={() =>
                      setLessonIndex((i) => Math.min(filteredLessons.length - 1, i + 1))
                    }
                    className="inline-flex items-center gap-1 rounded-xl border border-[#E7DCC9] bg-[#FFFDF8] px-3 py-2 text-xs font-medium text-[#2D2522] hover:bg-[#FDF4DC] disabled:opacity-40"
                  >
                    Next
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>

            {!fingerspellLabOpen && (
              <div className="space-y-3 border-t border-[#EFE7DA] pt-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="text-xs text-[#8B7F79]">
                      {currentLesson.category} · {currentLesson.level} ·{' '}
                      {currentVariant.twoHanded ? 'Two-handed' : 'One-handed'}
                    </div>
                    <h2 className="mt-0.5 font-display text-lg font-bold text-[#2D2522]">
                      {currentLesson.word} ({currentLesson.gloss})
                    </h2>
                    <p className="mt-1 text-xs text-[#635955]">{currentLesson.meaning}</p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleToggleFavorite}
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium ${
                        isFavorited
                          ? 'border-[#E6B2C2] bg-[#FCE8EE] text-[#8B3D54]'
                          : 'border-[#E7DCC9] bg-[#FFFDF8] text-[#635955] hover:bg-[#FCF0F4]'
                      }`}
                    >
                      <Heart
                        className={`h-3.5 w-3.5 ${
                          isFavorited ? 'fill-[#C66B82] text-[#C66B82]' : ''
                        }`}
                      />
                      {isFavorited ? 'Favorited' : 'Favorite'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSaveScoreOrComplete(true)}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold ${
                        isCompleted
                          ? 'border border-[#BDD9CA] bg-[#ECF6F0] text-[#35634D]'
                          : 'bg-[#4A7C64] text-[#FFFDF8] hover:bg-[#3A6551]'
                      }`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {isCompleted ? 'Completed' : 'Mark Complete'}
                    </button>
                  </div>
                </div>

                <div className="rounded-xl border border-[#EDE3D4] bg-[#FCF9F2] p-3.5 text-xs">
                  <div className="font-semibold text-[#2D2522]">Step-by-step instructions</div>
                  <ol className="mt-1.5 list-decimal space-y-1 pl-4 text-[#635955]">
                    {currentVariant.steps.map((s, idx) => (
                      <li key={idx}>{s}</li>
                    ))}
                  </ol>
                  <div className="mt-2 border-t border-[#EAE0CE] pt-2 text-[#756A64]">
                    Non-manual expression: {currentVariant.nonManualCue}
                  </div>
                  {typeof bestScore === 'number' && (
                    <div className="mt-1 font-medium text-[#9A6826] tabular-nums">
                      Best webcam hand-shape score: {bestScore}%
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: MediaPipe Webcam Practice + Maya Coach */}
        <div className="space-y-4 lg:col-span-5">
          <div className="rounded-2xl border border-[#EBE2D5] bg-[#FFFDF9] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-sm font-semibold text-[#2D2522]">
                  Webcam Hand-Landmark Practice
                </h2>
                <p className="text-[11px] text-[#8B7F79]">
                  Powered by MediaPipe Hand Landmarker (21 keypoints)
                </p>
              </div>
              <button
                type="button"
                disabled={landmarkerLoading}
                onClick={webcamActive ? stopWebcamPractice : startWebcamPractice}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold whitespace-nowrap ${
                  webcamActive
                    ? 'bg-[#B94D68] text-[#FFFDF8] hover:bg-[#9E3D55]'
                    : 'bg-[#2D2522] text-[#FFFDF8] hover:bg-[#463A35]'
                }`}
              >
                {webcamActive ? (
                  <>
                    <CameraOff className="h-3.5 w-3.5" />
                    Stop Camera
                  </>
                ) : (
                  <>
                    <Camera className="h-3.5 w-3.5 text-[#F3D487]" />
                    {landmarkerLoading ? 'Loading Model...' : 'Practice with Webcam'}
                  </>
                )}
              </button>
            </div>

            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-[#EDE3D4] bg-[#FDF6E7]">
              <video
                ref={videoRef}
                playsInline
                muted
                className="h-full w-full -scale-x-100 object-cover"
              />
              <canvas
                ref={overlayCanvasRef}
                className="pointer-events-none absolute inset-0 h-full w-full object-cover"
              />
              {!webcamActive && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-4 text-center text-xs text-[#635955]">
                  <Camera className="h-6 w-6 text-[#B68232]" />
                  <span>
                    Click “Practice with Webcam” to compare your hand pose against{' '}
                    <strong className="text-[#2D2522]">
                      {fingerspellLabOpen ? `Letter ${activeLetter}` : currentLesson.word}
                    </strong>
                    .
                  </span>
                </div>
              )}
            </div>

            {webcamError && (
              <div className="flex items-start gap-2 rounded-xl border border-[#EBC0CB] bg-[#FDF0F3] px-3 py-2 text-xs text-[#8D3B50]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#B94D68]" />
                <span>{webcamError}</span>
              </div>
            )}

            {/* Similarity Score & Feedback */}
            <div className="rounded-xl border border-[#EDE3D4] bg-[#FCF9F2] p-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#2D2522]">{practiceFeedback}</span>
                <span className="font-mono text-sm font-bold text-[#9A6826] tabular-nums">
                  {similarityScore !== null ? `${similarityScore}%` : '—'}
                </span>
              </div>
              {practiceDetail && (
                <p className="mt-1 text-xs text-[#635955]">{practiceDetail}</p>
              )}
              {similarityScore !== null && !fingerspellLabOpen && (
                <button
                  type="button"
                  onClick={() => handleSaveScoreOrComplete(similarityScore >= 75)}
                  className="mt-2.5 inline-flex items-center gap-1.5 rounded-xl border border-[#EAD4BA] bg-[#FDF5DC] px-3 py-1.5 text-xs font-medium text-[#2D2522] hover:bg-[#F9EAC1]"
                >
                  <RotateCcw className="h-3 w-3" />
                  Save Score ({similarityScore}%)
                </button>
              )}
              <p className="mt-2.5 border-t border-[#EAE0CE] pt-2 text-[11px] leading-relaxed text-[#8B7F79]">
                Honest accuracy note: Hand landmarks measure static finger shape only. Complete sign
                communication also depends on trajectory movement, facial expressions, and body
                posture.
              </p>
            </div>
          </div>

          <AssistantPanel
            signLanguage={signLanguage}
            activeBot={activeBot}
            context={{
              currentLessonWord: fingerspellLabOpen
                ? `Fingerspelling letter ${activeLetter}`
                : currentLesson.word,
            }}
            onTriggerSlowMotion={() => setSlowMode(true)}
            onTriggerFingerspelling={() => setFingerspellLabOpen(true)}
          />
        </div>
      </div>
    </div>
  );
};
