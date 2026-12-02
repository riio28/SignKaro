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
      <div className="flex flex-col gap-4 rounded-xl border border-slate-800 bg-slate-900/50 p-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="font-display text-xl font-bold text-white">
            Learn Mode — Interactive Sign Language Curriculum
          </h1>
          <p className="text-xs text-slate-400">
            {activeModule.name} ({activeModule.handMode} fingerspelling) · {filteredLessons.length}{' '}
            lessons matching filter
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex rounded-lg border border-slate-800 bg-slate-950 p-1">
            {SIGN_LANGUAGE_LIST.map((mod) => (
              <button
                key={mod.code}
                type="button"
                onClick={() => onChangeSignLanguage(mod.code)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                  signLanguage === mod.code
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {mod.code}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setFingerspellLabOpen((v) => !v)}
            className={`rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
              fingerspellLabOpen
                ? 'border-purple-500 bg-purple-950/60 text-purple-200'
                : 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
            }`}
          >
            {fingerspellLabOpen ? 'Back to Category Lessons' : `${signLanguage} Fingerspelling A–Z`}
          </button>
        </div>
      </div>

      {/* Tutor Bot / Character Selector */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
        <BotSelectorBar activeBot={activeBot} onSelectBot={onSelectBot} compact />
      </div>

      {/* Category & Level Filter Bars (hidden when A-Z Fingerspelling Lab is open) */}
      {!fingerspellLabOpen ? (
        <div className="flex flex-col gap-3 rounded-xl border border-slate-800 bg-slate-900/50 p-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  selectedCategory === cat
                    ? 'bg-blue-600 text-white'
                    : 'border border-slate-800 bg-slate-950 text-slate-400 hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/80 pt-3">
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-slate-400 mr-1">Level</span>
              {LEVELS.map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setSelectedLevel(lvl)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium capitalize ${
                    selectedLevel === lvl
                      ? 'bg-indigo-600 text-white'
                      : 'border border-slate-800 bg-slate-950 text-slate-400 hover:text-white'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
            <div className="text-xs text-slate-400 tabular-nums">
              Lesson {lessonIndex + 1} of {Math.max(1, filteredLessons.length)}
            </div>
          </div>
        </div>
      ) : (
        /* Fingerspelling A-Z Interactive Grid */
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-sm font-semibold text-white">
                {signLanguage} Fingerspelling Alphabet ({activeModule.handMode})
              </h2>
              <p className="text-xs text-slate-400">{activeModule.fingerspellingNotes}</p>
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
                className={`h-9 w-9 rounded-lg font-mono text-xs font-semibold transition-colors ${
                  activeLetter === letter
                    ? 'bg-purple-600 text-white'
                    : 'border border-slate-800 bg-slate-950 text-slate-300 hover:border-purple-500/50'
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
        {/* Left: 3D Demonstration + Lesson Steps */}
        <div className="space-y-4 lg:col-span-7">
          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4 space-y-4">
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

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsPlaying((p) => !p)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-500"
                >
                  <Play className="h-3.5 w-3.5" />
                  {isPlaying ? 'Pause' : 'Play'}
                </button>
                <button
                  type="button"
                  onClick={() => setSlowMode((s) => !s)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
                    slowMode
                      ? 'border-indigo-500 bg-indigo-950/60 text-indigo-200'
                      : 'border-slate-700 bg-slate-800 text-slate-200'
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
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700 disabled:opacity-40"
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
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700 disabled:opacity-40"
                  >
                    Next
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>

            {!fingerspellLabOpen && (
              <div className="space-y-3 border-t border-slate-800 pt-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="text-xs text-slate-400">
                      {currentLesson.category} · {currentLesson.level} ·{' '}
                      {currentVariant.twoHanded ? 'Two-handed' : 'One-handed'}
                    </div>
                    <h2 className="mt-0.5 font-display text-lg font-bold text-white">
                      {currentLesson.word} ({currentLesson.gloss})
                    </h2>
                    <p className="mt-1 text-xs text-slate-300">{currentLesson.meaning}</p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleToggleFavorite}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium ${
                        isFavorited
                          ? 'border-rose-500/60 bg-rose-950/50 text-rose-200'
                          : 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
                      }`}
                    >
                      <Heart className={`h-3.5 w-3.5 ${isFavorited ? 'fill-rose-400 text-rose-400' : ''}`} />
                      {isFavorited ? 'Favorited' : 'Favorite'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSaveScoreOrComplete(true)}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold ${
                        isCompleted
                          ? 'border border-emerald-500/40 bg-emerald-950/50 text-emerald-300'
                          : 'bg-emerald-600 text-white hover:bg-emerald-500'
                      }`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {isCompleted ? 'Completed' : 'Mark Complete'}
                    </button>
                  </div>
                </div>

                <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3 text-xs">
                  <div className="font-semibold text-slate-200">Step-by-step instructions</div>
                  <ol className="mt-1.5 list-decimal space-y-1 pl-4 text-slate-300">
                    {currentVariant.steps.map((s, idx) => (
                      <li key={idx}>{s}</li>
                    ))}
                  </ol>
                  <div className="mt-2 border-t border-slate-800 pt-2 text-slate-400">
                    Non-manual expression: {currentVariant.nonManualCue}
                  </div>
                  {typeof bestScore === 'number' && (
                    <div className="mt-1 text-blue-300 tabular-nums">
                      Best webcam hand-shape score: {bestScore}%
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: MediaPipe Webcam Practice + AI Coach */}
        <div className="space-y-4 lg:col-span-5">
          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-sm font-semibold text-white">
                  Webcam Hand-Landmark Practice
                </h2>
                <p className="text-[11px] text-slate-400">
                  Powered by MediaPipe Hand Landmarker (21 keypoints)
                </p>
              </div>
              <button
                type="button"
                disabled={landmarkerLoading}
                onClick={webcamActive ? stopWebcamPractice : startWebcamPractice}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold ${
                  webcamActive
                    ? 'bg-rose-600 text-white hover:bg-rose-500'
                    : 'bg-purple-600 text-white hover:bg-purple-500'
                }`}
              >
                {webcamActive ? (
                  <>
                    <CameraOff className="h-3.5 w-3.5" />
                    Stop Camera
                  </>
                ) : (
                  <>
                    <Camera className="h-3.5 w-3.5" />
                    {landmarkerLoading ? 'Loading Model...' : 'Practice with Webcam'}
                  </>
                )}
              </button>
            </div>

            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg border border-slate-800 bg-slate-950">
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
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-4 text-center text-xs text-slate-400">
                  <Camera className="h-6 w-6 text-slate-500" />
                  <span>
                    Click “Practice with Webcam” to compare your hand pose against the{' '}
                    <strong className="text-slate-200">
                      {fingerspellLabOpen ? `Letter ${activeLetter}` : currentLesson.word}
                    </strong>{' '}
                    reference pose.
                  </span>
                </div>
              )}
            </div>

            {webcamError && (
              <div className="flex items-start gap-2 rounded-lg border border-rose-500/40 bg-rose-950/40 px-3 py-2 text-xs text-rose-200">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                <span>{webcamError}</span>
              </div>
            )}

            {/* Similarity Score & Feedback */}
            <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-white">{practiceFeedback}</span>
                <span className="font-mono text-sm font-bold text-blue-400 tabular-nums">
                  {similarityScore !== null ? `${similarityScore}%` : '—'}
                </span>
              </div>
              {practiceDetail && (
                <p className="mt-1 text-xs text-slate-400">{practiceDetail}</p>
              )}
              {similarityScore !== null && !fingerspellLabOpen && (
                <button
                  type="button"
                  onClick={() => handleSaveScoreOrComplete(similarityScore >= 75)}
                  className="mt-2.5 inline-flex items-center gap-1.5 rounded-md border border-blue-500/40 bg-blue-950/40 px-3 py-1.5 text-xs font-medium text-blue-200 hover:bg-blue-900/50"
                >
                  <RotateCcw className="h-3 w-3" />
                  Save Score ({similarityScore}%)
                </button>
              )}
              <p className="mt-2.5 border-t border-slate-800/80 pt-2 text-[11px] leading-relaxed text-slate-500">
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
