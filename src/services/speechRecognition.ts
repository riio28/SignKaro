import { SPOKEN_LANGUAGES } from '../signLanguages/characters';
import { SpokenLanguageCode } from '../signLanguages/types';

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      [alt: number]: { transcript: string; confidence: number };
    };
  };
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

function getSpeechCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export function isSpeechRecognitionSupported(): boolean {
  return getSpeechCtor() !== null;
}

export interface SpeechController {
  start: () => void;
  stop: () => void;
}

export function createSpeechRecognizer(params: {
  spokenLanguage: SpokenLanguageCode;
  continuous?: boolean;
  onTranscript: (text: string, isFinal: boolean, newFinalText?: string) => void;
  onError: (message: string) => void;
  onEnd: () => void;
}): SpeechController | null {
  const Ctor = getSpeechCtor();
  if (!Ctor) return null;

  const recognition = new Ctor();
  const langEntry = SPOKEN_LANGUAGES.find((l) => l.code === params.spokenLanguage);
  recognition.lang = langEntry?.speechRecognitionLang || 'en-US';
  recognition.continuous = params.continuous ?? true;
  recognition.interimResults = true;

  let finalizedCount = 0;

  recognition.onresult = (event) => {
    let finalStr = '';
    let interimStr = '';
    let newFinalStr = '';

    for (let i = 0; i < event.results.length; i++) {
      const result = event.results[i];
      const text = result[0]?.transcript || '';
      if (result.isFinal) {
        finalStr += text + ' ';
        if (i >= finalizedCount) {
          newFinalStr += text + ' ';
        }
      } else {
        interimStr += text + ' ';
      }
    }

    if (newFinalStr.trim()) {
      finalizedCount = event.results.length;
    }

    const combined = `${finalStr}${interimStr}`.trim();
    const lastResult = event.results[event.results.length - 1];
    params.onTranscript(combined, Boolean(lastResult?.isFinal), newFinalStr.trim());
  };

  recognition.onerror = (ev) => {
    if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
      params.onError(
        'Microphone access was blocked. Allow microphone permission in your browser or use text input.'
      );
    } else if (ev.error === 'no-speech') {
      params.onError('No speech detected. Try speaking closer to the microphone.');
    } else if (ev.error !== 'aborted') {
      params.onError(`Speech recognition error (${ev.error}). You can type text manually below.`);
    }
  };

  recognition.onend = () => {
    params.onEnd();
  };

  return {
    start: () => {
      try {
        recognition.start();
      } catch (err) {
        params.onError(
          err instanceof Error ? err.message : 'Unable to start speech recognition.'
        );
      }
    },
    stop: () => {
      try {
        recognition.stop();
      } catch {
        // Ignore stop when inactive
      }
    },
  };
}
