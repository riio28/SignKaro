import { ASL_MODULE } from './asl';
import { BSL_MODULE } from './bsl';
import { ISL_MODULE } from './isl';
import { NEUTRAL_POSE } from './posePresets';
import { ALL_LEXICON_ENTRIES } from './sharedLexicon';
import {
  ResolvedSignStep,
  SignLanguageCode,
  SignLanguageModule,
  SignLexiconEntry,
  SignVariantData,
} from './types';

export const SIGN_LANGUAGE_REGISTRY: Record<SignLanguageCode, SignLanguageModule> = {
  ISL: ISL_MODULE,
  ASL: ASL_MODULE,
  BSL: BSL_MODULE,
};

export const SIGN_LANGUAGE_LIST: SignLanguageModule[] = [
  SIGN_LANGUAGE_REGISTRY.ISL,
  SIGN_LANGUAGE_REGISTRY.ASL,
  SIGN_LANGUAGE_REGISTRY.BSL,
];

export function getSignLanguageModule(code: SignLanguageCode): SignLanguageModule {
  return SIGN_LANGUAGE_REGISTRY[code] ?? SIGN_LANGUAGE_REGISTRY.ASL;
}

export function getVariantForLanguage(
  entry: SignLexiconEntry,
  language: SignLanguageCode
): SignVariantData {
  return entry.variants[language] ?? entry.defaultVariant;
}

/** Lookup a lexicon sign by gloss or synonym */
export function findLexiconEntry(
  module: SignLanguageModule,
  rawToken: string
): SignLexiconEntry | undefined {
  const cleaned = rawToken.toUpperCase().replace(/[^A-Z0-9-]/g, '').trim();
  if (!cleaned) return undefined;

  if (module.lexicon[cleaned]) {
    return module.lexicon[cleaned];
  }

  // Try matching stripped hyphen or synonym
  for (const entry of Object.values(module.lexicon)) {
    if (entry.gloss === cleaned || entry.word.toUpperCase() === cleaned) {
      return entry;
    }
    if (entry.synonyms.some((syn) => syn === cleaned)) {
      return entry;
    }
  }
  return undefined;
}

/**
 * Resolves an array of AI-generated sign gloss tokens into verified Sign steps
 * or honest Fingerspelling fallback steps when a word is outside the verified lexicon.
 */
export function resolveGlossTokensToSteps(
  glossTokens: string[],
  signLanguage: SignLanguageCode
): { steps: ResolvedSignStep[]; supportedCount: number; fingerspelledCount: number } {
  const module = getSignLanguageModule(signLanguage);
  const steps: ResolvedSignStep[] = [];
  let supportedCount = 0;
  let fingerspelledCount = 0;

  for (const raw of glossTokens) {
    const token = raw.toUpperCase().trim();
    if (!token) continue;

    const match = findLexiconEntry(module, token);
    if (match) {
      const variant = getVariantForLanguage(match, signLanguage);
      supportedCount += 1;
      steps.push({
        token: match.gloss,
        type: 'SIGN',
        signId: match.id,
        word: match.word,
        meaning: match.meaning,
        pose: variant.pose,
        durationMs: variant.durationMs,
        steps: variant.steps,
        nonManualCue: variant.nonManualCue,
      });
    } else {
      const letters = token
        .replace(/[^A-Z]/g, '')
        .split('')
        .filter((l) => Boolean(module.alphabet[l]));

      if (letters.length === 0) continue;

      fingerspelledCount += 1;
      const letterPoses = letters.map((letter) => ({
        letter,
        pose: module.alphabet[letter]?.pose ?? NEUTRAL_POSE,
        description: module.alphabet[letter]?.description ?? `Fingerspell ${letter}`,
      }));

      steps.push({
        token,
        type: 'FINGERSPELL',
        word: token.charAt(0) + token.slice(1).toLowerCase(),
        letters,
        pose: letterPoses[0]?.pose ?? NEUTRAL_POSE,
        letterPoses,
        durationMs: Math.max(1200, letters.length * 620),
        steps: letterPoses.map((lp) => lp.description),
        nonManualCue: `Mouth "${token.toLowerCase()}" clearly while fingerspelling in ${signLanguage}.`,
        fallbackReason: `"${token}" is not in the 108-sign verified dataset; rendered via ${signLanguage} ${module.handMode} fingerspelling.`,
      });
    }
  }

  return { steps, supportedCount, fingerspelledCount };
}

export function getLexiconCount(): number {
  return ALL_LEXICON_ENTRIES.length;
}
