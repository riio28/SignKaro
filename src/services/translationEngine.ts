import {
  findLexiconEntry,
  getSignLanguageModule,
  resolveGlossTokensToSteps,
} from '../signLanguages/registry';
import {
  BotCharacterId,
  SignLanguageCode,
  SpokenLanguageCode,
  TranslationResponse,
  UserAppState,
  UserSettings,
} from '../signLanguages/types';

const CLIENT_PHRASE_RULES: Array<[RegExp, string]> = [
  [/\bgood morning\b/gi, ' GOOD-MORNING '],
  [/\bgood night\b/gi, ' GOOD-NIGHT '],
  [/\bhow are you\b/gi, ' YOU HOW-ARE-YOU '],
  [/\bthank you\b|\bthanks\b/gi, ' THANK-YOU '],
  [/\bexcuse me\b/gi, ' EXCUSE-ME '],
  [/\bnice to meet you\b/gi, ' NICE-MEET-YOU '],
  [/\bi love you\b/gi, ' ILY '],
  [/\bsign language\b/gi, ' SIGN '],
  [/\bmy name is\b/gi, ' I NAME '],
  [/\bi am\b|\bi'm\b/gi, ' I '],
  [/\byou are\b|\byou're\b/gi, ' YOU '],
];

const CLIENT_STOP_WORDS = new Set([
  'IS',
  'AM',
  'ARE',
  'THE',
  'A',
  'AN',
  'TO',
  'OF',
  'IN',
  'ON',
  'AT',
  'FOR',
  'WITH',
  'AND',
  'MY',
]);

function clientSideLocalTranslate(params: {
  text: string;
  spokenLanguage: SpokenLanguageCode;
  signLanguage: SignLanguageCode;
}): TranslationResponse {
  const cleanText = params.text.trim();
  let working = cleanText;
  for (const [regex, replacement] of CLIENT_PHRASE_RULES) {
    working = working.replace(regex, replacement);
  }

  const words = working
    .replace(/[^a-zA-Z0-9\s-]/g, ' ')
    .split(/\s+/)
    .map((w) => w.toUpperCase().trim())
    .filter(Boolean);

  const module = getSignLanguageModule(params.signLanguage);
  const glossSequence: string[] = [];
  for (const w of words) {
    if (CLIENT_STOP_WORDS.has(w)) continue;
    const match = findLexiconEntry(module, w);
    const token = match ? match.gloss : w;
    if (glossSequence[glossSequence.length - 1] !== token) {
      glossSequence.push(token);
    }
  }

  if (glossSequence.length === 0) {
    const fallbackWord = cleanText.replace(/[^a-zA-Z]/g, '').toUpperCase();
    if (fallbackWord) glossSequence.push(fallbackWord);
  }

  const { steps, supportedCount, fingerspelledCount } = resolveGlossTokensToSteps(
    glossSequence,
    params.signLanguage
  );

  return {
    originalText: cleanText,
    detectedLanguageCode: params.spokenLanguage === 'auto' ? 'en' : params.spokenLanguage,
    detectedLanguageName: 'English',
    englishPivot: cleanText,
    signLanguage: params.signLanguage,
    glossSequence,
    nonManualMarkers: ['Natural facial expression', 'Clear eye contact'],
    grammarExplanation: `${module.name} grammar applied (${module.grammarRules.wordOrder}; local sign gloss resolution).`,
    steps,
    supportedCount,
    fingerspelledCount,
    timestamp: new Date().toISOString(),
  };
}

class NonJsonHttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function handleJson<T>(res: Response): Promise<T> {
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    const raw = await res.text().catch(() => '');
    throw new NonJsonHttpError(
      res.status,
      res.ok
        ? 'Unexpected non-JSON response from server.'
        : raw || `Request failed with status ${res.status}`
    );
  }

  let data: unknown;
  try {
    data = await res.json();
  } catch {
    throw new Error(`Invalid JSON response from server (HTTP ${res.status}).`);
  }

  if (!res.ok) {
    const message =
      (data as { error?: string })?.error ||
      `Request failed with status ${res.status}`;
    throw new Error(message);
  }
  return data as T;
}

export async function fetchHealth(): Promise<{
  ok: boolean;
  geminiConfigured: boolean;
  lexiconCount: number;
}> {
  const res = await fetch('/api/health');
  return handleJson(res);
}

export async function fetchAppState(): Promise<UserAppState> {
  const res = await fetch('/api/state');
  return handleJson(res);
}

export async function updateAppSettings(
  patch: Partial<UserSettings>
): Promise<UserAppState> {
  const res = await fetch('/api/settings', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  });
  return handleJson(res);
}

export async function translateSpeechOrText(params: {
  text: string;
  spokenLanguage: SpokenLanguageCode;
  signLanguage: SignLanguageCode;
  recordHistory?: boolean;
}): Promise<TranslationResponse> {
  try {
    const res = await fetch('/api/translate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const data = await handleJson<TranslationResponse>(res);
    return {
      ...data,
      glossSequence: Array.isArray(data.glossSequence) ? data.glossSequence : [],
      nonManualMarkers: Array.isArray(data.nonManualMarkers) ? data.nonManualMarkers : [],
      steps: Array.isArray(data.steps) ? data.steps : [],
    };
  } catch (err) {
    if (err instanceof NonJsonHttpError || (err instanceof TypeError && /fetch/i.test(err.message))) {
      return clientSideLocalTranslate(params);
    }
    throw err;
  }
}

export async function askAssistant(params: {
  message: string;
  signLanguage: SignLanguageCode;
  activeBot: BotCharacterId;
  context?: {
    originalText?: string;
    englishPivot?: string;
    glossSequence?: string[];
    fingerspelledTokens?: string[];
    currentLessonWord?: string;
  };
  history?: { role: 'user' | 'assistant'; text: string }[];
}): Promise<{
  reply: string;
  suggestedAction?: 'slow_motion' | 'fingerspell' | 'switch_language' | 'none';
  suggestedPhrase?: string;
}> {
  const res = await fetch('/api/assistant', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  return handleJson(res);
}

export async function recordLessonProgress(params: {
  lessonId: string;
  lessonWord: string;
  signLanguage: SignLanguageCode;
  score?: number;
  markComplete?: boolean;
}): Promise<UserAppState> {
  const res = await fetch('/api/progress', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  return handleJson(res);
}

export async function toggleFavoriteSign(params: {
  signId: string;
  signWord: string;
  signLanguage: SignLanguageCode;
}): Promise<UserAppState> {
  const res = await fetch('/api/favorites/toggle', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  return handleJson(res);
}

export async function resetAppState(): Promise<UserAppState> {
  const res = await fetch('/api/state/reset', { method: 'POST' });
  return handleJson(res);
}
