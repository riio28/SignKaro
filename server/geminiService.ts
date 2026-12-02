import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import {
  findLexiconEntry,
  getSignLanguageModule,
  resolveGlossTokensToSteps,
} from '../src/signLanguages/registry';
import {
  BotCharacterId,
  SignLanguageCode,
  SpokenLanguageCode,
  TranslationResponse,
} from '../src/signLanguages/types';
import { BOT_CHARACTERS, SPOKEN_LANGUAGES } from '../src/signLanguages/characters';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    const err = new Error(
      'GEMINI_API_KEY is not configured. Open Settings > Secrets in AI Studio and add a valid GEMINI_API_KEY.'
    ) as Error & { statusCode?: number };
    err.statusCode = 503;
    throw err;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function mapGeminiError(err: unknown): {
  status: number;
  message: string;
  transient: boolean;
  missingKey: boolean;
} {
  const raw = err instanceof Error ? err.message : String(err);
  let statusCode =
    (err as { statusCode?: number; status?: number })?.statusCode ??
    (err as { status?: number })?.status;

  let extractedMessage = raw;
  if (raw.trim().startsWith('{')) {
    try {
      const parsed = JSON.parse(raw) as {
        error?: { code?: number; message?: string; status?: string };
      };
      if (parsed?.error?.code) statusCode = parsed.error.code;
      if (parsed?.error?.message) extractedMessage = parsed.error.message;
    } catch {
      // Keep raw string
    }
  }

  if (raw.includes('GEMINI_API_KEY is not configured')) {
    return {
      status: 503,
      message: extractedMessage,
      transient: false,
      missingKey: true,
    };
  }

  if (
    statusCode === 503 ||
    raw.includes('high demand') ||
    raw.includes('UNAVAILABLE') ||
    raw.includes('timed out')
  ) {
    return {
      status: 503,
      message:
        'Gemini AI service is temporarily experiencing high demand. Please retry in a few seconds.',
      transient: true,
      missingKey: false,
    };
  }
  if (
    raw.includes('API_KEY_INVALID') ||
    raw.includes('PERMISSION_DENIED') ||
    statusCode === 400 ||
    statusCode === 403
  ) {
    return {
      status: 403,
      message:
        'Gemini API key was rejected or lacks permission. Please verify GEMINI_API_KEY in Settings > Secrets.',
      transient: false,
      missingKey: true,
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || statusCode === 429) {
    return {
      status: 429,
      message:
        'Gemini API rate limit or quota reached. Please wait a moment or check your billing quota in Settings > Secrets.',
      transient: true,
      missingKey: false,
    };
  }
  return {
    status: 500,
    message: `Translation service error: ${extractedMessage}`,
    transient: statusCode === 500 || statusCode === 502 || statusCode === 504,
    missingKey: false,
  };
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      const err = new Error(`${label} timed out after ${ms}ms`) as Error & { statusCode?: number };
      err.statusCode = 503;
      reject(err);
    }, ms);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

const CACHE_TTL_MS = 15 * 60 * 1000;
const MAX_CACHE_ENTRIES = 200;
const translationCache = new Map<string, { expiresAt: number; data: TranslationResponse }>();
const inflightTranslations = new Map<string, Promise<TranslationResponse>>();
const modelCooldownUntil = new Map<string, number>();

function getCachedTranslation(key: string): TranslationResponse | null {
  const hit = translationCache.get(key);
  if (!hit) return null;
  if (Date.now() > hit.expiresAt) {
    translationCache.delete(key);
    return null;
  }
  return hit.data;
}

function setCachedTranslation(key: string, data: TranslationResponse): void {
  if (translationCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = translationCache.keys().next().value;
    if (oldestKey) translationCache.delete(oldestKey);
  }
  translationCache.set(key, { expiresAt: Date.now() + CACHE_TTL_MS, data });
}

function getAvailableModels(): string[] {
  const now = Date.now();
  const candidates = ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'];
  return candidates.filter((m) => (modelCooldownUntil.get(m) ?? 0) <= now);
}

async function generateWithRetry(
  ai: GoogleGenAI,
  buildParams: (model: string) => Parameters<GoogleGenAI['models']['generateContent']>[0]
) {
  const availableModels = getAvailableModels();
  if (availableModels.length === 0) {
    const err = new Error(
      'Gemini AI service is temporarily experiencing high demand. Please retry in a few seconds.'
    ) as Error & { statusCode?: number };
    err.statusCode = 503;
    throw err;
  }

  let lastErr: unknown;
  for (let i = 0; i < availableModels.length; i++) {
    const model = availableModels[i];
    const timeoutMs = model === 'gemini-4-hydrogen' ? 9500 : 8500;
    try {
      return await withTimeout(
        ai.models.generateContent(buildParams(model)),
        timeoutMs,
        `Gemini (${model})`
      );
    } catch (err) {
      lastErr = err;
      const mapped = mapGeminiError(err);

      if (mapped.status === 429) {
        modelCooldownUntil.set(model, Date.now() + 45_000);
      } else if (mapped.status === 503) {
        modelCooldownUntil.set(model, Date.now() + 15_000);
      }

      if (mapped.missingKey) {
        console.error(`[SignBridge Gemini] Configuration error: ${mapped.message}`);
        throw err;
      }
      if (!mapped.transient || i === availableModels.length - 1) {
        throw err;
      }

      // Exponential backoff with small jitter before falling back to secondary model
      const backoffMs = 700 * (i + 1) + Math.floor(Math.random() * 200);
      await new Promise((r) => setTimeout(r, backoffMs));
    }
  }
  throw lastErr;
}

// Script & common-phrase helper used ONLY if upstream Gemini experiences a transient 503 outage
const MULTILINGUAL_PIVOT_PHRASES: Array<{
  pattern: RegExp;
  code: string;
  name: string;
  english: string;
}> = [
  { pattern: /नमस्ते|नमस्कार/i, code: 'hi', name: 'Hindi', english: 'Hello' },
  { pattern: /आप कैसे हैं|कैसे हो/i, code: 'hi', name: 'Hindi', english: 'How are you?' },
  { pattern: /धन्यवाद|शुक्रिया/i, code: 'hi', name: 'Hindi', english: 'Thank you' },
  { pattern: /मेरा नाम/i, code: 'hi', name: 'Hindi', english: 'My name' },
  { pattern: /मदद|सहायता/i, code: 'hi', name: 'Hindi', english: 'Help me' },
  { pattern: /पानी/i, code: 'hi', name: 'Hindi', english: 'Water' },
  { pattern: /ನಮಸ್ಕಾರ/i, code: 'kn', name: 'Kannada', english: 'Hello' },
  { pattern: /ಹೇಗಿದ್ದೀರಾ/i, code: 'kn', name: 'Kannada', english: 'How are you?' },
  { pattern: /ಧನ್ಯವಾದ/i, code: 'kn', name: 'Kannada', english: 'Thank you' },
  { pattern: /வணக்கம்/i, code: 'ta', name: 'Tamil', english: 'Hello' },
  { pattern: /நன்றி/i, code: 'ta', name: 'Tamil', english: 'Thank you' },
  { pattern: /நமஸ்காரம்|నమస్కారం/i, code: 'te', name: 'Telugu', english: 'Hello' },
  { pattern: /ధన్యవాదాలు/i, code: 'te', name: 'Telugu', english: 'Thank you' },
  { pattern: /നമസ്കാരം/i, code: 'ml', name: 'Malayalam', english: 'Hello' },
  { pattern: /നന്ദി/i, code: 'ml', name: 'Malayalam', english: 'Thank you' },
  { pattern: /\bhola\b/i, code: 'es', name: 'Spanish', english: 'Hello' },
  { pattern: /\b(como estas|cómo estás)\b/i, code: 'es', name: 'Spanish', english: 'How are you?' },
  { pattern: /\bgracias\b/i, code: 'es', name: 'Spanish', english: 'Thank you' },
  { pattern: /\bayuda\b/i, code: 'es', name: 'Spanish', english: 'Help' },
  { pattern: /\bbonjour\b/i, code: 'fr', name: 'French', english: 'Hello' },
  { pattern: /\bcomment allez-vous\b|\bça va\b/i, code: 'fr', name: 'French', english: 'How are you?' },
  { pattern: /\bmerci\b/i, code: 'fr', name: 'French', english: 'Thank you' },
  { pattern: /\baide\b/i, code: 'fr', name: 'French', english: 'Help' },
];

function detectScriptOrHint(
  text: string,
  hint: SpokenLanguageCode
): { code: string; name: string } {
  if (/[\u0900-\u097F]/.test(text)) return { code: 'hi', name: 'Hindi' };
  if (/[\u0C80-\u0CFF]/.test(text)) return { code: 'kn', name: 'Kannada' };
  if (/[\u0B80-\u0BFF]/.test(text)) return { code: 'ta', name: 'Tamil' };
  if (/[\u0C00-\u0C7F]/.test(text)) return { code: 'te', name: 'Telugu' };
  if (/[\u0D00-\u0D7F]/.test(text)) return { code: 'ml', name: 'Malayalam' };

  const hinted = SPOKEN_LANGUAGES.find((l) => l.code === hint && l.code !== 'auto');
  if (hinted) return { code: hinted.code, name: hinted.name };
  return { code: 'en', name: 'English' };
}

const PHRASE_MAP: Array<[RegExp, string]> = [
  [/\bgood morning\b/gi, ' GOOD-MORNING '],
  [/\bgood night\b/gi, ' GOOD-NIGHT '],
  [/\bhow are you\b/gi, ' YOU HOW-ARE-YOU '],
  [/\bthank you\b|\bthanks\b/gi, ' THANK-YOU '],
  [/\bexcuse me\b/gi, ' EXCUSE-ME '],
  [/\bnice to meet you\b/gi, ' NICE-MEET-YOU '],
  [/\bi love you\b/gi, ' ILY '],
  [/\bsign language\b/gi, ' SIGN '],
  [/\bwhat is your name\b|\bwhat's your name\b/gi, ' YOUR NAME WHAT '],
  [/\bmy name is\b/gi, ' I NAME '],
  [/\bi don'?t know\b/gi, ' I KNOW NOT '],
  [/\bi don'?t understand\b/gi, ' I UNDERSTAND NOT '],
  [/\bi am\b|\bi'm\b/gi, ' I '],
  [/\byou are\b|\byou're\b/gi, ' YOU '],
  [/\bwe are\b|\bwe're\b/gi, ' WE '],
];

const STOP_WORDS = new Set([
  'IS',
  'AM',
  'ARE',
  'WAS',
  'WERE',
  'BE',
  'BEEN',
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
  'DO',
  'DOES',
  'DID',
  'WILL',
  'SHALL',
  'WOULD',
  'MY',
]);

const TIME_TOKENS = new Set(['TODAY', 'TOMORROW', 'YESTERDAY', 'GOOD-MORNING', 'GOOD-NIGHT', 'TIME']);
const WH_TOKENS = new Set(['WHAT', 'WHERE', 'WHEN', 'WHO', 'WHY', 'HOW', 'HOW-ARE-YOU']);

function buildDeterministicFallback(params: {
  text: string;
  spokenLanguage: SpokenLanguageCode;
  signLanguage: SignLanguageCode;
}): TranslationResponse | null {
  const cleanText = params.text.trim();
  const detected = detectScriptOrHint(cleanText, params.spokenLanguage);

  let englishPivot = cleanText;
  let matchedMultilingual = false;
  if (detected.code !== 'en' || /\b(hola|gracias|bonjour|merci|como estas|comment allez)\b/i.test(cleanText)) {
    const parts: string[] = [];
    for (const entry of MULTILINGUAL_PIVOT_PHRASES) {
      if (entry.pattern.test(cleanText)) {
        parts.push(entry.english);
        detected.code = entry.code;
        detected.name = entry.name;
        matchedMultilingual = true;
      }
    }
    if (matchedMultilingual) {
      englishPivot = parts.join('. ');
    } else if (/[^\x00-\x7F]/.test(cleanText)) {
      // Cannot reliably pivot arbitrary non-Latin script without Gemini
      return null;
    }
  }

  let working = englishPivot;
  for (const [regex, replacement] of PHRASE_MAP) {
    working = working.replace(regex, replacement);
  }

  const rawWords = working
    .replace(/[^a-zA-Z0-9\s-]/g, ' ')
    .split(/\s+/)
    .map((w) => w.toUpperCase().trim())
    .filter(Boolean);

  const module = getSignLanguageModule(params.signLanguage);
  const timeList: string[] = [];
  const whList: string[] = [];
  const coreList: string[] = [];

  for (const w of rawWords) {
    if (w === 'MY' && !rawWords.includes('I')) {
      coreList.push('I');
      continue;
    }
    if (STOP_WORDS.has(w)) continue;

    const match = findLexiconEntry(module, w);
    const token = match ? match.gloss : w;

    if (TIME_TOKENS.has(token)) {
      timeList.push(token);
    } else if (WH_TOKENS.has(token)) {
      whList.push(token);
    } else {
      coreList.push(token);
    }
  }

  // Apply basic ISL SOV vs ASL/BSL topic-comment ordering and collapse adjacent duplicates
  const rawOrdered = [...timeList, ...coreList, ...whList];
  const glossSequence = rawOrdered.filter(
    (token, idx) => idx === 0 || token !== rawOrdered[idx - 1]
  );
  if (glossSequence.length === 0) {
    const fallbackWord = cleanText.replace(/[^a-zA-Z]/g, '').toUpperCase();
    if (fallbackWord) glossSequence.push(fallbackWord);
  }

  const { steps, supportedCount, fingerspelledCount } = resolveGlossTokensToSteps(
    glossSequence,
    params.signLanguage
  );

  const hasQuestion = /\?/.test(cleanText) || whList.length > 0;
  return {
    originalText: cleanText,
    detectedLanguageCode: detected.code,
    detectedLanguageName: detected.name,
    englishPivot,
    signLanguage: params.signLanguage,
    glossSequence,
    nonManualMarkers: hasQuestion
      ? ['Raised or furrowed eyebrows for question', 'Clear eye contact with listener']
      : ['Natural facial expression', 'Steady posture and clear hand transitions'],
    grammarExplanation: `${module.name} grammar applied (${module.grammarRules.wordOrder}; local linguistic fallback active while Gemini recovers from high demand).`,
    steps,
    supportedCount,
    fingerspelledCount,
    timestamp: new Date().toISOString(),
  };
}

export async function runTranslationPipeline(params: {
  text: string;
  spokenLanguage: SpokenLanguageCode;
  signLanguage: SignLanguageCode;
}): Promise<TranslationResponse> {
  const ai = getGeminiClient();
  const cleanText = params.text.trim();
  const cacheKey = `${params.signLanguage}::${params.spokenLanguage}::${cleanText.toLowerCase()}`;

  const cached = getCachedTranslation(cacheKey);
  if (cached) {
    return { ...cached, timestamp: new Date().toISOString() };
  }

  const inflight = inflightTranslations.get(cacheKey);
  if (inflight) {
    return inflight;
  }

  const runPromise = (async (): Promise<TranslationResponse> => {
    const targetModule = getSignLanguageModule(params.signLanguage);
    const availableGlosses = Object.keys(targetModule.lexicon).join(', ');
    const spokenLangInfo = SPOKEN_LANGUAGES.find((l) => l.code === params.spokenLanguage);

    const systemInstruction = [
      `You are the SignBridge AI linguistic translation engine.`,
      `Execute this strict linguistic pipeline:`,
      `1. Language Detection: Identify the actual spoken language of the user's input (hint: "${spokenLangInfo?.name ?? 'Auto-Detect'}").`,
      `2. Pivot Translation: Translate the input cleanly into natural English (the pivot language).`,
      `3. Sign Gloss Conversion for ${targetModule.name} (${targetModule.code}):`,
      `   - Remember: ${targetModule.code} is an independent visual language, NOT word-for-word English.`,
      `   - Word order rule: ${targetModule.grammarRules.wordOrder}`,
      `   - Tense placement: ${targetModule.grammarRules.tenseMarkerPlacement}`,
      `   - Question format: ${targetModule.grammarRules.questionFormat}`,
      `   - Negation rule: ${targetModule.grammarRules.negationRule}`,
      `   - Additional rules: ${targetModule.grammarRules.glossNotes.join(' ')}`,
      `4. Preferred verified gloss vocabulary (use these exact uppercase gloss tokens whenever semantically accurate):`,
      `   [${availableGlosses}]`,
      `   - For any proper noun, name, or concept not in the list above, output a clean single uppercase word token (e.g. "BANGALORE", "RIYA", "COMPUTER") so the SignBridge renderer will honestly fingerspell it.`,
      `   - Do NOT invent fake compound tokens that aren't in the list unless standard.`,
    ].join('\n');

    try {
    const response = await generateWithRetry(ai, (model) => {
      const baseConfig = {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            detectedLanguageCode: {
              type: Type.STRING,
              description:
                'ISO 639-1 code of detected spoken language (e.g., en, hi, kn, ta, te, ml, es, fr).',
            },
            detectedLanguageName: {
              type: Type.STRING,
              description: 'Human-readable name of detected spoken language.',
            },
            englishPivot: {
              type: Type.STRING,
              description: 'Accurate English pivot translation of the input utterance.',
            },
            glossSequence: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: `Ordered array of uppercase ${targetModule.code} gloss tokens following ${targetModule.code} grammar.`,
            },
            nonManualMarkers: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description:
                'Facial expressions, eyebrow cues, or head movements required by sign grammar.',
            },
            grammarExplanation: {
              type: Type.STRING,
              description: `Concise 1-2 sentence explanation of how ${targetModule.code} grammar structured this gloss.`,
            },
          },
          required: [
            'detectedLanguageCode',
            'detectedLanguageName',
            'englishPivot',
            'glossSequence',
            'nonManualMarkers',
            'grammarExplanation',
          ],
        },
      };

      return {
        model,
        contents: `Input utterance: "${cleanText}"`,
        config:
          model === 'gemini-4-hydrogen'
            ? { ...baseConfig, thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
            : baseConfig,
      };
    });

    const jsonText = (response.text ?? '').trim();
    const parsed = JSON.parse(jsonText) as {
      detectedLanguageCode?: string;
      detectedLanguageName?: string;
      englishPivot?: string;
      glossSequence?: string[];
      nonManualMarkers?: string[];
      grammarExplanation?: string;
    };

    const normalizedGlosses = (Array.isArray(parsed.glossSequence) ? parsed.glossSequence : [])
      .map((g) => String(g).toUpperCase().trim())
      .filter(Boolean);

    const { steps, supportedCount, fingerspelledCount } = resolveGlossTokensToSteps(
      normalizedGlosses,
      params.signLanguage
    );

      const result: TranslationResponse = {
        originalText: cleanText,
        detectedLanguageCode: parsed.detectedLanguageCode || 'en',
        detectedLanguageName: parsed.detectedLanguageName || 'English',
        englishPivot: parsed.englishPivot || cleanText,
        signLanguage: params.signLanguage,
        glossSequence: normalizedGlosses,
        nonManualMarkers: Array.isArray(parsed.nonManualMarkers) ? parsed.nonManualMarkers : [],
        grammarExplanation: parsed.grammarExplanation || '',
        steps,
        supportedCount,
        fingerspelledCount,
        timestamp: new Date().toISOString(),
      };
      setCachedTranslation(cacheKey, result);
      return result;
    } catch (err) {
      const mapped = mapGeminiError(err);
      if (!mapped.missingKey && mapped.transient) {
        const fallback = buildDeterministicFallback(params);
        if (fallback && fallback.steps.length > 0) {
          return fallback;
        }
      }
      const wrapped = new Error(mapped.message) as Error & { statusCode?: number };
      wrapped.statusCode = mapped.status;
      throw wrapped;
    }
  })();

  inflightTranslations.set(cacheKey, runPromise);
  try {
    return await runPromise;
  } finally {
    inflightTranslations.delete(cacheKey);
  }
}

export async function runAssistantChat(params: {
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
  const ai = getGeminiClient();
  const bot = BOT_CHARACTERS[params.activeBot] ?? BOT_CHARACTERS.maya;
  const module = getSignLanguageModule(params.signLanguage);

  const contextLines = [
    `Active signing bot character: ${bot.name} (${bot.title} — ${bot.description}).`,
    `Active sign language: ${module.name} (${module.code}, ${module.handMode} fingerspelling).`,
    params.context?.originalText ? `Last spoken/input text: "${params.context.originalText}"` : '',
    params.context?.englishPivot ? `English pivot: "${params.context.englishPivot}"` : '',
    params.context?.glossSequence?.length
      ? `Current gloss sequence: ${params.context.glossSequence.join(' ')}`
      : '',
    params.context?.fingerspelledTokens?.length
      ? `Words that fell back to fingerspelling (not in verified dataset): ${params.context.fingerspelledTokens.join(', ')}`
      : '',
    params.context?.currentLessonWord
      ? `User is currently studying lesson: "${params.context.currentLessonWord}"`
      : '',
  ]
    .filter(Boolean)
    .join('\n');

  const conversationSnippet = (params.history || [])
    .slice(-6)
    .map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.text}`)
    .join('\n');

  const systemInstruction = [
    `You are the SignBridge AI Accessibility & Sign Coach assistant, speaking alongside the 3D signer ${bot.name}.`,
    `Help the user understand sign meanings, step-by-step hand/non-manual execution, why fingerspelling was needed (because missing words fall back honestly to A-Z fingerspelling), correct unclear speech transcripts, or suggest simpler alternative phrases using common signs.`,
    `Keep answers concise (2-4 clear sentences), practical, and honest about sign linguistics (handshape alone isn't everything—movement, location, and facial expressions matter).`,
    contextLines,
  ].join('\n\n');

  try {
    const response = await generateWithRetry(ai, (model) => {
      const baseConfig = {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            reply: {
              type: Type.STRING,
              description: 'Helpful, concise, plain-language response for the user.',
            },
            suggestedAction: {
              type: Type.STRING,
              description: 'One of: slow_motion, fingerspell, switch_language, none',
            },
            suggestedPhrase: {
              type: Type.STRING,
              description: 'Optional clearer or simpler English phrase the user can re-translate.',
            },
          },
          required: ['reply', 'suggestedAction'],
        },
      };

      return {
        model,
        contents: `${conversationSnippet ? conversationSnippet + '\n' : ''}User: ${params.message}`,
        config:
          model === 'gemini-4-hydrogen'
            ? { ...baseConfig, thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
            : baseConfig,
      };
    });

    const parsed = JSON.parse((response.text ?? '{}').trim()) as {
      reply?: string;
      suggestedAction?: 'slow_motion' | 'fingerspell' | 'switch_language' | 'none';
      suggestedPhrase?: string;
    };

    return {
      reply: parsed.reply || 'I can help explain any sign or slow down the playback for you.',
      suggestedAction: parsed.suggestedAction || 'none',
      suggestedPhrase: parsed.suggestedPhrase || undefined,
    };
  } catch (err) {
    const mapped = mapGeminiError(err);
    if (!mapped.missingKey && mapped.transient) {
      const glossNote = params.context?.glossSequence?.length
        ? `The current ${module.code} sequence is ${params.context.glossSequence.join(' ')}. `
        : '';
      const spellNote = params.context?.fingerspelledTokens?.length
        ? `Words like ${params.context.fingerspelledTokens.join(', ')} are fingerspelled letter-by-letter (${module.handMode}) because they are names or outside the verified sign dataset.`
        : `${module.name} relies on ${module.grammarRules.wordOrder}, plus clear facial expressions and non-manual cues.`;
      return {
        reply: `${glossNote}${spellNote} You can switch playback to 0.5x speed to inspect every hand transition closely.`,
        suggestedAction: 'slow_motion',
      };
    }
    const wrapped = new Error(mapped.message) as Error & { statusCode?: number };
    wrapped.statusCode = mapped.status;
    throw wrapped;
  }
}
