import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Loader2,
  Mic,
  MicOff,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { AssistantPanel } from '../components/AssistantPanel';
import { BotSelectorBar } from '../components/BotSelectorBar';
import { SignAvatar3D } from '../components/SignAvatar3D';
import { useSignPlayer } from '../hooks/useSignPlayer';
import {
  createSpeechRecognizer,
  isSpeechRecognitionSupported,
  SpeechController,
} from '../services/speechRecognition';
import { translateSpeechOrText } from '../services/translationEngine';
import { SPOKEN_LANGUAGES } from '../signLanguages/characters';
import { getSignLanguageModule, SIGN_LANGUAGE_LIST } from '../signLanguages/registry';
import {
  BotCharacterId,
  SignLanguageCode,
  SpokenLanguageCode,
  TranslationResponse,
} from '../signLanguages/types';

interface TranslatePageProps {
  spokenLanguage: SpokenLanguageCode;
  signLanguage: SignLanguageCode;
  activeBot: BotCharacterId;
  defaultSpeed: 0.5 | 0.75 | 1 | 1.25;
  highContrastCaptions: boolean;
  showGlossOverlay: boolean;
  prefillPhrase?: string | null;
  onClearPrefill?: () => void;
  onChangeSpokenLanguage: (lang: SpokenLanguageCode) => void;
  onChangeSignLanguage: (lang: SignLanguageCode) => void;
  onSelectBot: (bot: BotCharacterId) => void;
  onTranslationComplete: () => void;
}

const QUICK_SAMPLE_PHRASES = [
  'Hello, my name is Riya. How are you?',
  'Please help me, I need water and a doctor.',
  'Tomorrow I will go to school to learn sign language.',
  'नमस्ते, आप कैसे हैं?',
];

export const TranslatePage: React.FC<TranslatePageProps> = ({
  spokenLanguage,
  signLanguage,
  activeBot,
  defaultSpeed,
  highContrastCaptions,
  showGlossOverlay,
  prefillPhrase,
  onClearPrefill,
  onChangeSpokenLanguage,
  onChangeSignLanguage,
  onSelectBot,
  onTranslationComplete,
}) => {
  const [inputText, setInputText] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [speechError, setSpeechError] = useState<string | null>(null);
  const [translateError, setTranslateError] = useState<string | null>(null);
  const [isTranslating, setIsTranslating] = useState(false);
  const [result, setResult] = useState<TranslationResponse | null>(null);

  const recognizerRef = useRef<SpeechController | null>(null);
  const speechSupported = isSpeechRecognitionSupported();

  const player = useSignPlayer(result?.steps ?? [], defaultSpeed);
  const activeModule = getSignLanguageModule(signLanguage);

  const handleTranslate = async (overrideText?: string, targetLang?: SignLanguageCode) => {
    const textToTranslate = (overrideText ?? inputText).trim();
    const langToUse = targetLang ?? signLanguage;
    if (!textToTranslate) {
      setTranslateError('Enter a sentence or speak into the microphone first.');
      return;
    }

    setTranslateError(null);
    setIsTranslating(true);
    try {
      const response = await translateSpeechOrText({
        text: textToTranslate,
        spokenLanguage,
        signLanguage: langToUse,
        recordHistory: true,
      });
      setResult(response);
      onTranslationComplete();
    } catch (err) {
      setTranslateError(
        err instanceof Error
          ? err.message
          : 'Unable to complete translation. Verify your Gemini API secret.'
      );
    } finally {
      setIsTranslating(false);
    }
  };

  useEffect(() => {
    if (prefillPhrase) {
      setInputText(prefillPhrase);
      handleTranslate(prefillPhrase);
      onClearPrefill?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefillPhrase]);

  useEffect(() => {
    return () => {
      recognizerRef.current?.stop();
    };
  }, []);

  const toggleRecording = () => {
    setSpeechError(null);
    if (isRecording) {
      recognizerRef.current?.stop();
      setIsRecording(false);
      return;
    }

    const ctrl = createSpeechRecognizer({
      spokenLanguage,
      continuous: true,
      onTranscript: (transcript) => {
        setInputText(transcript);
      },
      onError: (msg) => {
        setSpeechError(msg);
        setIsRecording(false);
      },
      onEnd: () => {
        setIsRecording(false);
      },
    });

    if (!ctrl) {
      setSpeechError(
        'Web Speech recognition is unavailable in this browser. Type your phrase below.'
      );
      return;
    }

    recognizerRef.current = ctrl;
    setIsRecording(true);
    ctrl.start();
  };

  const handleClear = () => {
    recognizerRef.current?.stop();
    setIsRecording(false);
    setInputText('');
    setResult(null);
    setSpeechError(null);
    setTranslateError(null);
  };

  const fingerspelledTokens = (result?.steps ?? [])
    .filter((s) => s.type === 'FINGERSPELL')
    .map((s) => s.token);

  return (
    <div className="space-y-5">
      {/* Header & Language Controls */}
      <div className="flex flex-col gap-4 rounded-xl border border-slate-800 bg-slate-900/50 p-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="font-display text-xl font-bold text-white">
            Translate Mode — Speech & Text to Sign
          </h1>
          <p className="text-xs text-slate-400">
            Pipeline: Speech Recognition → Language Detection → English Pivot → {signLanguage} Gloss
            → 3D Signer
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-xs text-slate-300">
            <span className="text-slate-400">Spoken</span>
            <select
              value={spokenLanguage}
              onChange={(e) => onChangeSpokenLanguage(e.target.value as SpokenLanguageCode)}
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-medium text-white focus:border-blue-500 focus:outline-none"
            >
              {SPOKEN_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.name} ({lang.nativeName})
                </option>
              ))}
            </select>
          </label>

          <div
            className="flex items-center rounded-lg border border-slate-800 bg-slate-950 p-1"
            role="group"
            aria-label="Target Sign Language"
          >
            {SIGN_LANGUAGE_LIST.map((mod) => {
              const active = mod.code === signLanguage;
              return (
                <button
                  key={mod.code}
                  type="button"
                  onClick={() => {
                    onChangeSignLanguage(mod.code);
                    if (inputText.trim()) {
                      handleTranslate(inputText, mod.code);
                    }
                  }}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {mod.code}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Select Bot / Character Strip */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
        <BotSelectorBar activeBot={activeBot} onSelectBot={onSelectBot} compact />
      </div>

      {/* Main Split Workspace */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left: Input + Pipeline + 3D Avatar Display */}
        <div className="space-y-5 lg:col-span-8">
          {/* Voice & Text Input Card */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-200">
                Spoken or Manual Input
              </span>
              <div className="flex items-center gap-2">
                {isRecording && (
                  <span className="text-xs font-medium text-rose-400">
                    Listening via microphone...
                  </span>
                )}
                {!speechSupported && (
                  <span className="text-xs text-amber-400">
                    Voice input unsupported in this browser — manual text ready
                  </span>
                )}
              </div>
            </div>

            <textarea
              rows={3}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  if (!isTranslating && inputText.trim()) {
                    handleTranslate();
                  }
                }
              }}
              placeholder="Speak with the microphone or type a phrase in English, Hindi, Kannada, Tamil, Telugu, Malayalam, Spanish, or French..."
              className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
            />

            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={toggleRecording}
                  className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                    isRecording
                      ? 'bg-rose-600 text-white hover:bg-rose-500'
                      : 'border border-slate-700 bg-slate-800 text-slate-100 hover:bg-slate-700'
                  }`}
                >
                  {isRecording ? (
                    <>
                      <MicOff className="h-4 w-4" />
                      Stop Microphone
                    </>
                  ) : (
                    <>
                      <Mic className="h-4 w-4 text-blue-400" />
                      Start Microphone
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleClear}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs font-medium text-slate-300 hover:text-white whitespace-nowrap"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear
                </button>
              </div>

              <button
                type="button"
                disabled={isTranslating || !inputText.trim()}
                onClick={() => handleTranslate()}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-500 disabled:opacity-45 whitespace-nowrap"
              >
                {isTranslating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Translating...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Translate to {signLanguage}
                  </>
                )}
              </button>
            </div>

            {/* Quick Test Utterances */}
            <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-800/80 pt-3">
              <span className="text-[11px] text-slate-400">Sample phrases:</span>
              {QUICK_SAMPLE_PHRASES.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => {
                    setInputText(p);
                    handleTranslate(p);
                  }}
                  className="rounded-md border border-slate-800 bg-slate-950 px-2.5 py-1 text-[11px] text-slate-300 hover:border-blue-500/50 hover:text-white"
                >
                  {p}
                </button>
              ))}
            </div>

            {speechError && (
              <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-950/30 px-3 py-2 text-xs text-amber-200">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                <span>{speechError}</span>
              </div>
            )}

            {translateError && (
              <div className="mt-3 flex items-start gap-2 rounded-lg border border-rose-500/40 bg-rose-950/40 px-3 py-2 text-xs text-rose-200">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                <span>{translateError}</span>
              </div>
            )}
          </div>

          {/* 3D Animated Signer Panel */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4 space-y-4">
            <SignAvatar3D
              activeBot={activeBot}
              pose={player.activePose}
              isPlaying={player.isPlaying}
              speed={player.speed}
              activeToken={player.activeTokenLabel}
              isFingerspelling={player.currentStep?.type === 'FINGERSPELL'}
              nonManualCue={player.currentStep?.nonManualCue}
              caption={
                result
                  ? `${result.englishPivot || result.originalText || ''}  —  [${signLanguage}: ${(result.glossSequence ?? []).join(' ')}]`
                  : 'Enter or speak a sentence above to see 3D sign language translation.'
              }
              highContrastCaptions={highContrastCaptions}
              showGlossOverlay={showGlossOverlay}
            />

            {/* Playback & Slow-Motion Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!result || (result.steps ?? []).length === 0}
                  onClick={player.isPlaying ? player.pause : player.play}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-40 whitespace-nowrap"
                >
                  {player.isPlaying ? (
                    <>
                      <Pause className="h-3.5 w-3.5" />
                      Pause
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5" />
                      Play
                    </>
                  )}
                </button>
                <button
                  type="button"
                  disabled={!result || (result.steps ?? []).length === 0}
                  onClick={player.replay}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700 disabled:opacity-40 whitespace-nowrap"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Replay
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <span className="text-xs text-slate-400 mr-1">Speed</span>
                {([0.5, 0.75, 1, 1.25] as const).map((sp) => (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => player.setSpeed(sp)}
                    className={`rounded-md px-2.5 py-1.5 font-mono text-xs tabular-nums transition-colors ${
                      player.speed === sp
                        ? 'bg-indigo-600 text-white'
                        : 'border border-slate-800 bg-slate-950 text-slate-400 hover:text-white'
                    }`}
                  >
                    {sp}x
                  </button>
                ))}
              </div>
            </div>

            {/* Translation Breakdown: Pivot, Gloss Tokens, Sign vs Fingerspelling */}
            {result ? (
              <div className="space-y-3 border-t border-slate-800 pt-4">
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
                    <div className="text-[11px] text-slate-400">Detected Language</div>
                    <div className="mt-0.5 text-sm font-semibold text-white">
                      {result.detectedLanguageName} ({result.detectedLanguageCode})
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3 sm:col-span-2">
                    <div className="text-[11px] text-slate-400">English Pivot Meaning</div>
                    <div className="mt-0.5 text-sm font-medium text-slate-100">
                      {result.englishPivot}
                    </div>
                  </div>
                </div>

                {/* Interactive Gloss Timeline */}
                <div>
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-slate-200">
                      {signLanguage} Gloss Sequence ({activeModule.grammarRules.wordOrder})
                    </span>
                    <span className="text-slate-400 tabular-nums">
                      {result.supportedCount} verified signs · {result.fingerspelledCount}{' '}
                      fingerspelled
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {(result.steps ?? []).map((step, idx) => {
                      const active = idx === player.currentIndex;
                      const isFallback = step.type === 'FINGERSPELL';
                      return (
                        <button
                          key={`${step.token}-${idx}`}
                          type="button"
                          onClick={() => player.jumpToStep(idx)}
                          className={`rounded-lg border px-3 py-2 text-left transition-colors ${
                            active
                              ? isFallback
                                ? 'border-amber-400 bg-amber-950/60 text-amber-100'
                                : 'border-blue-500 bg-blue-950/60 text-white'
                              : isFallback
                              ? 'border-amber-500/30 bg-slate-950 text-amber-300 hover:border-amber-400/60'
                              : 'border-slate-800 bg-slate-950 text-slate-200 hover:border-slate-600'
                          }`}
                        >
                          <div className="font-mono text-xs font-semibold">{step.token}</div>
                          <div className="mt-0.5 text-[10px] text-slate-400">
                            {isFallback
                              ? `Fingerspell (${(step.letters ?? []).join('-')})`
                              : 'Verified Sign'}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Current Step Instruction & Grammar Note */}
                {player.currentStep && (
                  <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3.5 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-white">
                        Current Sign: {player.currentStep.word} ({player.currentStep.token})
                      </span>
                      <span
                        className={
                          player.currentStep.type === 'FINGERSPELL'
                            ? 'text-amber-300'
                            : 'text-emerald-400'
                        }
                      >
                        {player.currentStep.type === 'FINGERSPELL'
                          ? `Fingerspelling Fallback (${activeModule.handMode})`
                          : 'Verified Pose Dataset'}
                      </span>
                    </div>
                    {player.currentStep.fallbackReason && (
                      <p className="mt-1 text-amber-200/90">
                        {player.currentStep.fallbackReason}
                      </p>
                    )}
                    <ul className="mt-2 list-disc space-y-1 pl-4 text-slate-300">
                      {(player.currentStep.steps ?? []).map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ul>
                    {result.grammarExplanation && (
                      <p className="mt-2 border-t border-slate-800 pt-2 text-slate-400">
                        {signLanguage} Grammar: {result.grammarExplanation}
                      </p>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="rounded-lg border border-dashed border-slate-800 bg-slate-950/40 p-4 text-xs text-slate-400">
                Grammar profile ready: {activeModule.name} uses{' '}
                <span className="text-slate-200">{activeModule.grammarRules.wordOrder}</span> and{' '}
                <span className="text-slate-200">{activeModule.handMode}</span> fingerspelling for
                out-of-vocabulary words.
              </div>
            )}
          </div>
        </div>

        {/* Right: Conversational AI Assistant */}
        <div className="lg:col-span-4">
          <AssistantPanel
            signLanguage={signLanguage}
            activeBot={activeBot}
            context={{
              originalText: result?.originalText,
              englishPivot: result?.englishPivot,
              glossSequence: result?.glossSequence,
              fingerspelledTokens: fingerspelledTokens,
            }}
            onTriggerSlowMotion={() => {
              player.setSpeed(0.5);
              player.replay();
            }}
            onTriggerFingerspelling={() => {
              const firstSpellIdx = result?.steps.findIndex((s) => s.type === 'FINGERSPELL') ?? -1;
              if (firstSpellIdx >= 0) {
                player.jumpToStep(firstSpellIdx);
              }
            }}
            onSwitchLanguage={() => {
              const nextOrder: Record<SignLanguageCode, SignLanguageCode> = {
                ISL: 'ASL',
                ASL: 'BSL',
                BSL: 'ISL',
              };
              const nextLang = nextOrder[signLanguage];
              onChangeSignLanguage(nextLang);
              if (inputText.trim()) {
                handleTranslate(inputText, nextLang);
              }
            }}
            onUseSuggestedPhrase={(phrase) => {
              setInputText(phrase);
              handleTranslate(phrase);
            }}
          />
        </div>
      </div>
    </div>
  );
};
