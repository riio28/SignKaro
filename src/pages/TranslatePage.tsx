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
    if (isTranslating) return;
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
      <div className="flex flex-col gap-4 rounded-3xl border border-[#EADEC9] bg-gradient-to-r from-[#FDF6E1] via-[#FFFDF9] to-[#FCF0F4] p-5 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#2D2522]">
            Translate Mode — Speech & Text to Sign
          </h1>
          <p className="mt-0.5 text-xs text-[#635955]">
            Pipeline: Speech Capture → Language Detection → English Pivot → {signLanguage} Gloss
            → Maya 3D Stage
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-xs text-[#635955]">
            <span className="text-[#8B7F79]">Spoken</span>
            <select
              value={spokenLanguage}
              onChange={(e) => onChangeSpokenLanguage(e.target.value as SpokenLanguageCode)}
              className="rounded-xl border border-[#E6DACA] bg-[#FFFFFF] px-3 py-2 text-xs font-medium text-[#2D2522] focus:border-[#C79546] focus:outline-none"
            >
              {SPOKEN_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.name} ({lang.nativeName})
                </option>
              ))}
            </select>
          </label>

          <div
            className="flex items-center rounded-xl border border-[#EAE0CE] bg-[#FFFDF8] p-1"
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
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap ${
                    active
                      ? 'bg-[#2D2522] text-[#FFFDF8]'
                      : 'text-[#635955] hover:bg-[#FDF4DC] hover:text-[#2D2522]'
                  }`}
                >
                  {mod.code}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Featured Maya Bar */}
      <div className="rounded-2xl border border-[#EBE2D5] bg-[#FFFDF9]/95 px-5 py-3.5">
        <BotSelectorBar activeBot={activeBot} onSelectBot={onSelectBot} compact />
      </div>

      {/* Main Split Workspace */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left: Input + Pipeline + 3D Avatar Display */}
        <div className="space-y-5 lg:col-span-8">
          {/* Voice & Text Input Card */}
          <div className="rounded-2xl border border-[#EBE2D5] bg-[#FFFDF9] p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#2D2522]">
                Spoken or Manual Input
              </span>
              <div className="flex items-center gap-2">
                {isRecording && (
                  <span className="text-xs font-medium text-[#B04B66]">
                    Listening via microphone...
                  </span>
                )}
                {!speechSupported && (
                  <span className="text-xs text-[#9E6126]">
                    Voice input unavailable in this browser — type manually below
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
              className="w-full rounded-xl border border-[#E6DACA] bg-[#FFFFFF] p-3.5 text-sm text-[#2D2522] placeholder-[#A3968E] focus:border-[#C79546] focus:outline-none"
            />

            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={toggleRecording}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold whitespace-nowrap ${
                    isRecording
                      ? 'bg-[#B94D68] text-[#FFFDF8] hover:bg-[#9E3D55]'
                      : 'border border-[#E7DCC9] bg-[#FDF6E3] text-[#2D2522] hover:bg-[#F9EAC1]'
                  }`}
                >
                  {isRecording ? (
                    <>
                      <MicOff className="h-4 w-4" />
                      Stop Microphone
                    </>
                  ) : (
                    <>
                      <Mic className="h-4 w-4 text-[#9A6826]" />
                      Start Microphone
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleClear}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#EBE2D5] bg-[#FFFDF8] px-3 py-2 text-xs font-medium text-[#635955] hover:bg-[#FCF0F4] hover:text-[#2D2522] whitespace-nowrap"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear
                </button>
              </div>

              <button
                type="button"
                disabled={isTranslating || !inputText.trim()}
                onClick={() => handleTranslate()}
                className="inline-flex items-center gap-2 rounded-xl bg-[#2D2522] px-5 py-2.5 text-xs font-semibold text-[#FFFDF8] hover:bg-[#463A35] disabled:opacity-45 whitespace-nowrap"
              >
                {isTranslating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin text-[#F3D487]" />
                    Translating...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4 text-[#F3D487]" />
                    Translate to {signLanguage}
                  </>
                )}
              </button>
            </div>

            {/* Quick Test Utterances */}
            <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-[#EFE7DA] pt-3">
              <span className="text-[11px] text-[#8B7F79]">Try a phrase:</span>
              {QUICK_SAMPLE_PHRASES.map((p, i) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => {
                    setInputText(p);
                    handleTranslate(p);
                  }}
                  className={`rounded-xl border px-2.5 py-1 text-[11px] text-[#524640] hover:text-[#2D2522] ${
                    i % 2 === 0
                      ? 'border-[#EDE1CB] bg-[#FDF8EA] hover:bg-[#F9ECC3]'
                      : 'border-[#EEDCE2] bg-[#FDF3F6] hover:bg-[#F9E1E8]'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>

            {speechError && (
              <div className="mt-3 flex items-start gap-2 rounded-xl border border-[#EBD2AD] bg-[#FDF5E2] px-3 py-2 text-xs text-[#7B521A]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#B68232]" />
                <span>{speechError}</span>
              </div>
            )}

            {translateError && (
              <div className="mt-3 flex items-start gap-2 rounded-xl border border-[#EBC0CB] bg-[#FDF0F3] px-3 py-2 text-xs text-[#8D3B50]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#B94D68]" />
                <span>{translateError}</span>
              </div>
            )}
          </div>

          {/* 3D Animated Maya Studio Panel */}
          <div className="rounded-2xl border border-[#EBE2D5] bg-[#FFFDF9] p-4 sm:p-5 space-y-4">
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
                  : 'Enter or speak a sentence above to see Maya sign it in 3D.'
              }
              highContrastCaptions={highContrastCaptions}
              showGlossOverlay={showGlossOverlay}
            />

            {/* Playback & Slow-Motion Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EFE7DA] pt-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!result || (result.steps ?? []).length === 0}
                  onClick={player.isPlaying ? player.pause : player.play}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#2D2522] px-3.5 py-2 text-xs font-semibold text-[#FFFDF8] hover:bg-[#463A35] disabled:opacity-40 whitespace-nowrap"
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
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#E7DCC9] bg-[#FDF6E3] px-3 py-2 text-xs font-medium text-[#2D2522] hover:bg-[#F9EAC1] disabled:opacity-40 whitespace-nowrap"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Replay
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <span className="text-xs text-[#8B7F79] mr-1">Speed</span>
                {([0.5, 0.75, 1, 1.25] as const).map((sp) => (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => player.setSpeed(sp)}
                    className={`rounded-lg px-2.5 py-1.5 font-mono text-xs tabular-nums ${
                      player.speed === sp
                        ? 'bg-gradient-to-r from-[#F6E2AA] to-[#F4D3DD] font-semibold text-[#2D2522]'
                        : 'border border-[#EBE2D5] bg-[#FFFDF8] text-[#635955] hover:text-[#2D2522]'
                    }`}
                  >
                    {sp}x
                  </button>
                ))}
              </div>
            </div>

            {/* Translation Breakdown: Pivot, Gloss Tokens, Sign vs Fingerspelling */}
            {result ? (
              <div className="space-y-3 border-t border-[#EFE7DA] pt-4">
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="rounded-xl border border-[#EDE2CF] bg-[#FDF8EA]/70 p-3">
                    <div className="text-[11px] text-[#8B7F79]">Detected Language</div>
                    <div className="mt-0.5 text-sm font-semibold text-[#2D2522]">
                      {result.detectedLanguageName} ({result.detectedLanguageCode})
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#EEDEE4] bg-[#FDF3F6]/70 p-3 sm:col-span-2">
                    <div className="text-[11px] text-[#8B7F79]">English Pivot Meaning</div>
                    <div className="mt-0.5 text-sm font-medium text-[#2D2522]">
                      {result.englishPivot}
                    </div>
                  </div>
                </div>

                {/* Interactive Gloss Timeline */}
                <div>
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#2D2522]">
                      {signLanguage} Gloss Sequence ({activeModule.grammarRules.wordOrder})
                    </span>
                    <span className="text-[#8B7F79] tabular-nums">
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
                          className={`rounded-xl border px-3 py-2 text-left ${
                            active
                              ? isFallback
                                ? 'border-[#DF9EB1] bg-[#FCE7EE] text-[#2D2522] shadow-xs'
                                : 'border-[#DFBE78] bg-[#FDF1CB] text-[#2D2522] shadow-xs'
                              : isFallback
                              ? 'border-[#EFE0E5] bg-[#FDF6F8] text-[#8B475C] hover:border-[#DF9EB1]'
                              : 'border-[#EDE4D5] bg-[#FFFDF9] text-[#524640] hover:border-[#DFBE78]'
                          }`}
                        >
                          <div className="font-mono text-xs font-semibold">{step.token}</div>
                          <div className="mt-0.5 text-[10px] text-[#8B7F79]">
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
                  <div className="rounded-xl border border-[#EDE3D4] bg-[#FCF9F2] p-3.5 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-[#2D2522]">
                        Current Sign: {player.currentStep.word} ({player.currentStep.token})
                      </span>
                      <span
                        className={
                          player.currentStep.type === 'FINGERSPELL'
                            ? 'font-medium text-[#9E5269]'
                            : 'font-medium text-[#4A7C64]'
                        }
                      >
                        {player.currentStep.type === 'FINGERSPELL'
                          ? `Fingerspelling Fallback (${activeModule.handMode})`
                          : 'Verified Pose Dataset'}
                      </span>
                    </div>
                    {player.currentStep.fallbackReason && (
                      <p className="mt-1 text-[#8B475C]">
                        {player.currentStep.fallbackReason}
                      </p>
                    )}
                    <ul className="mt-2 list-disc space-y-1 pl-4 text-[#635955]">
                      {(player.currentStep.steps ?? []).map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ul>
                    {result.grammarExplanation && (
                      <p className="mt-2 border-t border-[#EAE0CE] pt-2 text-[#756A64]">
                        {signLanguage} Grammar: {result.grammarExplanation}
                      </p>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-[#E6DACA] bg-[#FDF8EC]/55 p-4 text-xs text-[#635955]">
                Grammar profile ready: {activeModule.name} uses{' '}
                <span className="font-medium text-[#2D2522]">
                  {activeModule.grammarRules.wordOrder}
                </span>{' '}
                and{' '}
                <span className="font-medium text-[#2D2522]">
                  {activeModule.handMode} fingerspelling
                </span>
                .
              </div>
            )}
          </div>
        </div>

        {/* Right: Conversational AI Sign Coach */}
        <div className="lg:col-span-4">
          <AssistantPanel
            signLanguage={signLanguage}
            activeBot={activeBot}
            context={
              result
                ? {
                    originalText: result.originalText,
                    englishPivot: result.englishPivot,
                    glossSequence: result.glossSequence ?? [],
                    fingerspelledTokens,
                  }
                : undefined
            }
            onTriggerSlowMotion={() => player.setSpeed(0.5)}
            onTriggerFingerspelling={() => {
              const firstIdx = (result?.steps ?? []).findIndex((s) => s.type === 'FINGERSPELL');
              if (firstIdx >= 0) {
                player.jumpToStep(firstIdx);
              }
            }}
            onSwitchLanguage={() => {
              const order: SignLanguageCode[] = ['ISL', 'ASL', 'BSL'];
              const next = order[(order.indexOf(signLanguage) + 1) % order.length];
              onChangeSignLanguage(next);
              if (inputText.trim()) {
                handleTranslate(inputText, next);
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
