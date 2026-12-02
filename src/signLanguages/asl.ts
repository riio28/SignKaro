import { HAND_SHAPE_TARGETS, makePose, SIGN_ZONES } from './posePresets';
import { SHARED_LEXICON } from './sharedLexicon';
import { AlphabetLetterSpec, HandShapeType, SignLanguageModule } from './types';

const ASL_LETTER_SHAPES: Record<string, { shape: HandShapeType; desc: string }> = {
  A: { shape: 'fist', desc: 'Closed fist with thumb upright along index side.' },
  B: { shape: 'flat', desc: 'Four fingers straight together, thumb folded across palm.' },
  C: { shape: 'cShape', desc: 'Fingers and thumb curved into a clear C crescent.' },
  D: { shape: 'point', desc: 'Index straight up; thumb touches curled middle finger.' },
  E: { shape: 'claw', desc: 'Fingers curled downward resting above tucked thumb.' },
  F: { shape: 'ok', desc: 'Index and thumb form a circle; other three fingers raised.' },
  G: { shape: 'point', desc: 'Index and thumb extended horizontally parallel.' },
  H: { shape: 'peace', desc: 'Index and middle extended horizontally together.' },
  I: { shape: 'ily', desc: 'Pinky finger raised straight up; other fingers closed.' },
  J: { shape: 'ily', desc: 'Pinky raised and traces a J curve downward.' },
  K: { shape: 'peace', desc: 'Index and middle raised in V; thumb tucked between.' },
  L: { shape: 'lShape', desc: 'Index straight up and thumb straight out forming an L.' },
  M: { shape: 'fist', desc: 'Thumb tucked under first three folded fingers.' },
  N: { shape: 'fist', desc: 'Thumb tucked under first two folded fingers.' },
  O: { shape: 'pinch', desc: 'All fingertips curved together to meet thumb in an O.' },
  P: { shape: 'peace', desc: 'K-handshape angled downward.' },
  Q: { shape: 'point', desc: 'G-handshape angled downward.' },
  R: { shape: 'peace', desc: 'Index and middle fingers crossed upright.' },
  S: { shape: 'fist', desc: 'Tight closed fist with thumb across front of fingers.' },
  T: { shape: 'fist', desc: 'Closed fist with thumb tucked under index finger.' },
  U: { shape: 'peace', desc: 'Index and middle fingers straight up pressed together.' },
  V: { shape: 'peace', desc: 'Index and middle fingers spread apart in a V.' },
  W: { shape: 'open', desc: 'Index, middle, and ring fingers spread upright.' },
  X: { shape: 'point', desc: 'Index finger bent in a hook; other fingers closed.' },
  Y: { shape: 'ily', desc: 'Thumb and pinky extended wide; middle three fingers closed.' },
  Z: { shape: 'point', desc: 'Index finger traces a sharp Z in neutral space.' },
};

const aslAlphabet: Record<string, AlphabetLetterSpec> = Object.fromEntries(
  Object.entries(ASL_LETTER_SHAPES).map(([letter, info]) => [
    letter,
    {
      letter,
      handMode: 'one-handed',
      pose: makePose({
        right: { ...SIGN_ZONES.neutralFrontRight, handShape: info.shape },
        motion: letter === 'J' || letter === 'Z' ? 'arc' : 'static',
      }),
      description: `ASL 1-handed "${letter}": ${info.desc}`,
      handTarget: HAND_SHAPE_TARGETS[info.shape],
    },
  ])
);

export const ASL_MODULE: SignLanguageModule = {
  code: 'ASL',
  name: 'American Sign Language',
  shortName: 'ASL',
  region: 'United States & Canada',
  handMode: 'one-handed',
  description:
    'Visual-gestural language with Topic-Comment syntax, facial non-manual markers, and one-handed manual alphabet.',
  grammarRules: {
    wordOrder: 'Time – Topic – Comment (OSV / Topic-Comment)',
    tenseMarkerPlacement: 'Time signs (YESTERDAY, TODAY, TOMORROW) placed at sentence start.',
    questionFormat: 'WH-words (WHAT, WHERE, WHO, WHY) typically placed at the end with furrowed brows.',
    negationRule: 'Head shake + NOT / NO placed after predicate.',
    glossNotes: [
      'Omit English linking verbs (am, is, are, was, were) and articles (a, an, the).',
      'Use uppercase hyphenated gloss tokens (e.g., THANK-YOU, HOW-ARE-YOU).',
      'Place time words first: TOMORROW I SCHOOL GO.',
    ],
  },
  fingerspellingNotes:
    'ASL uses a compact one-handed manual alphabet held steadily near the dominant shoulder.',
  alphabet: aslAlphabet,
  lexicon: SHARED_LEXICON,
};
