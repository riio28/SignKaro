import {
  BotCharacterId,
  SignLanguageCode,
  SpokenLanguageCode,
  TranslationResponse,
  UserAppState,
  UserSettings,
} from '../signLanguages/types';

async function handleJson<T>(res: Response): Promise<T> {
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    const raw = await res.text().catch(() => '');
    throw new Error(
      res.ok
        ? 'Unexpected non-JSON response from server. Please refresh and try again.'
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
