import { HAND_SHAPE_TARGETS, makePose, SIGN_ZONES } from './posePresets';
import { SHARED_LEXICON } from './sharedLexicon';
import { AlphabetLetterSpec, HandShapeType, SignLanguageModule } from './types';

const BSL_ALPHA_SHAPES: Record<string, { right: HandShapeType; left: HandShapeType; desc: string }> = {
  A: { right: 'point', left: 'open', desc: 'Touch dominant index to non-dominant thumb tip (vowel 1).' },
  B: { right: 'pinch', left: 'pinch', desc: 'Join both thumb-index rings facing each other.' },
  C: { right: 'cShape', left: 'flat', desc: 'Form a clear C curve with thumb and index.' },
  D: { right: 'cShape', left: 'point', desc: 'Touch thumb and index curve to upright non-dominant index.' },
  E: { right: 'point', left: 'open', desc: 'Touch dominant index to non-dominant index tip (vowel 2).' },
  F: { right: 'peace', left: 'peace', desc: 'Lay two dominant fingers across two non-dominant fingers.' },
  G: { right: 'fist', left: 'fist', desc: 'Rest dominant fist neatly on top of non-dominant fist.' },
  H: { right: 'flat', left: 'flat', desc: 'Brush dominant palm outward across upward non-dominant palm.' },
  I: { right: 'point', left: 'open', desc: 'Touch dominant index to middle fingertip (vowel 3).' },
  J: { right: 'point', left: 'open', desc: 'Trace down middle finger across palm toward thumb.' },
  K: { right: 'point', left: 'point', desc: 'Hook bent index knuckle against upright non-dominant index.' },
  L: { right: 'point', left: 'flat', desc: 'Lay dominant index finger across flat palm.' },
  M: { right: 'open', left: 'flat', desc: 'Place three middle fingertips onto open palm.' },
  N: { right: 'peace', left: 'flat', desc: 'Place two fingertips onto open palm.' },
  O: { right: 'point', left: 'open', desc: 'Touch dominant index to ring fingertip (vowel 4).' },
  P: { right: 'pinch', left: 'point', desc: 'Join fingertips to top of upright index forming P loop.' },
  Q: { right: 'ok', left: 'ok', desc: 'Hook dominant index onto non-dominant thumb-index ring.' },
  R: { right: 'point', left: 'flat', desc: 'Curl dominant index finger onto open palm.' },
  S: { right: 'point', left: 'point', desc: 'Lock dominant and non-dominant pinky fingers.' },
  T: { right: 'point', left: 'flat', desc: 'Tap dominant index to heel edge of open palm.' },
  U: { right: 'point', left: 'open', desc: 'Touch dominant index to pinky fingertip (vowel 5).' },
  V: { right: 'peace', left: 'flat', desc: 'Rest V fingers squarely onto open non-dominant palm.' },
  W: { right: 'open', left: 'open', desc: 'Interlock spread fingers of both hands.' },
  X: { right: 'point', left: 'point', desc: 'Cross both index fingers at midpoint.' },
  Y: { right: 'point', left: 'lShape', desc: 'Lay dominant index into web between thumb and index.' },
  Z: { right: 'flat', left: 'flat', desc: 'Angle flat dominant fingertips against non-dominant palm.' },
};

const bslAlphabet: Record<string, AlphabetLetterSpec> = Object.fromEntries(
  Object.entries(BSL_ALPHA_SHAPES).map(([letter, spec]) => [
    letter,
    {
      letter,
      handMode: 'two-handed',
      pose: makePose({
        right: { ...SIGN_ZONES.neutralFrontRight, handShape: spec.right },
        left: { ...SIGN_ZONES.neutralFrontLeft, handShape: spec.left },
        motion: letter === 'H' || letter === 'J' ? 'arc' : 'tap',
      }),
      description: `BSL 2-handed "${letter}": ${spec.desc}`,
      handTarget: HAND_SHAPE_TARGETS[spec.right],
    },
  ])
);

export const BSL_MODULE: SignLanguageModule = {
  code: 'BSL',
  name: 'British Sign Language',
  shortName: 'BSL',
  region: 'United Kingdom',
  handMode: 'two-handed',
  description:
    'Distinct British manual language using Topic-Comment ordering, lip patterns, and a two-handed manual alphabet.',
  grammarRules: {
    wordOrder: 'Topic – Comment (with time frame first)',
    tenseMarkerPlacement: 'Timeline markers (BEFORE / TODAY / TOMORROW) establish tense at clause start.',
    questionFormat: 'WH-question signs appear at end of sentence with brows drawn together.',
    negationRule: 'Head shake accompanying negated verb or explicit NO/NOT sign.',
    glossNotes: [
      'Topic precedes comment: COFFEE YOU WANT? rather than DO YOU WANT COFFEE?',
      'Uses thumbs-up affirmation for GOOD and YES.',
      'Two-handed fingerspelling vowel system maps A-E-I-O-U onto the five fingertips.',
    ],
  },
  fingerspellingNotes:
    'BSL uses a classic two-handed manual alphabet where vowels A, E, I, O, U tap the thumb through pinky.',
  alphabet: bslAlphabet,
  lexicon: SHARED_LEXICON,
};
