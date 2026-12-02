import { HAND_SHAPE_TARGETS, makePose, SIGN_ZONES } from './posePresets';
import { SHARED_LEXICON } from './sharedLexicon';
import { AlphabetLetterSpec, HandShapeType, SignLanguageModule } from './types';

const TWO_HANDED_LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

const ISL_ALPHA_SHAPES: Record<string, { right: HandShapeType; left: HandShapeType; desc: string }> = {
  A: { right: 'point', left: 'open', desc: 'Point dominant index to non-dominant thumb tip.' },
  B: { right: 'pinch', left: 'pinch', desc: 'Touch both pinched thumb-index circles together.' },
  C: { right: 'cShape', left: 'flat', desc: 'Form a clear C curve visible in front of chest.' },
  D: { right: 'cShape', left: 'point', desc: 'Place curved dominant hand tips against upright index.' },
  E: { right: 'point', left: 'open', desc: 'Point dominant index to non-dominant index fingertip.' },
  F: { right: 'peace', left: 'peace', desc: 'Cross two dominant fingers over two non-dominant fingers.' },
  G: { right: 'fist', left: 'fist', desc: 'Stack dominant fist upright onto non-dominant fist.' },
  H: { right: 'flat', left: 'flat', desc: 'Sweep dominant palm smoothly across upward non-dominant palm.' },
  I: { right: 'point', left: 'open', desc: 'Point dominant index to tip of non-dominant middle finger.' },
  J: { right: 'point', left: 'open', desc: 'Slide dominant index from middle fingertip down palm to thumb.' },
  K: { right: 'point', left: 'point', desc: 'Hook bent dominant index against upright non-dominant index.' },
  L: { right: 'flat', left: 'flat', desc: 'Lay dominant index side along open non-dominant palm.' },
  M: { right: 'peace', left: 'flat', desc: 'Rest three fingertips onto open non-dominant palm.' },
  N: { right: 'peace', left: 'flat', desc: 'Rest two fingertips onto open non-dominant palm.' },
  O: { right: 'point', left: 'open', desc: 'Point dominant index to tip of non-dominant ring finger.' },
  P: { right: 'pinch', left: 'point', desc: 'Form loop with dominant fingers against top of upright index.' },
  Q: { right: 'ok', left: 'ok', desc: 'Hook dominant finger into rounded thumb-index loop.' },
  R: { right: 'point', left: 'flat', desc: 'Curve dominant index onto center of open palm.' },
  S: { right: 'point', left: 'point', desc: 'Link both pinky fingers cleanly together.' },
  T: { right: 'point', left: 'flat', desc: 'Touch dominant index to lower edge of open palm.' },
  U: { right: 'point', left: 'open', desc: 'Point dominant index to tip of non-dominant pinky finger.' },
  V: { right: 'peace', left: 'flat', desc: 'Spread V fingers onto open non-dominant palm.' },
  W: { right: 'open', left: 'open', desc: 'Interlock open spread fingers of both hands.' },
  X: { right: 'point', left: 'point', desc: 'Cross both index fingers in an X shape.' },
  Y: { right: 'point', left: 'lShape', desc: 'Place dominant index into the crook of non-dominant thumb and index.' },
  Z: { right: 'flat', left: 'flat', desc: 'Touch flat fingertips to non-dominant palm at right angle.' },
};

const islAlphabet: Record<string, AlphabetLetterSpec> = Object.fromEntries(
  TWO_HANDED_LETTERS.map((letter) => {
    const spec = ISL_ALPHA_SHAPES[letter];
    return [
      letter,
      {
        letter,
        handMode: 'two-handed',
        pose: makePose({
          right: { ...SIGN_ZONES.neutralFrontRight, handShape: spec.right },
          left: { ...SIGN_ZONES.neutralFrontLeft, handShape: spec.left },
          motion: letter === 'H' || letter === 'J' ? 'arc' : 'tap',
        }),
        description: `ISL 2-handed "${letter}": ${spec.desc}`,
        handTarget: HAND_SHAPE_TARGETS[spec.right],
      },
    ];
  })
);

export const ISL_MODULE: SignLanguageModule = {
  code: 'ISL',
  name: 'Indian Sign Language',
  shortName: 'ISL',
  region: 'India',
  handMode: 'two-handed',
  description:
    'Independent South Asian sign language with Subject-Object-Verb structure, final WH-markers, and two-handed fingerspelling.',
  grammarRules: {
    wordOrder: 'Subject – Object – Verb (SOV)',
    tenseMarkerPlacement: 'Time indicators appear at start; aspect markers (FINISH / ALREADY) follow the verb.',
    questionFormat: 'WH-question signs appear at the end of the clause with raised/furrowed eyebrow cue.',
    negationRule: 'Negation sign (NO / NOT) placed immediately after the verb.',
    glossNotes: [
      'Follow SOV ordering: I WATER DRINK (not I DRINK WATER).',
      'Omit copula verbs (is/am/are) and prepositions where spatial placement handles relation.',
      'Use Namaste greeting posture for HELLO when welcoming.',
    ],
  },
  fingerspellingNotes:
    'ISL predominantly uses a two-handed manual alphabet (with vowel taps along the five fingertips of the non-dominant hand).',
  alphabet: islAlphabet,
  lexicon: SHARED_LEXICON,
};
