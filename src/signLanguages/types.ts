export type SignLanguageCode = 'ISL' | 'ASL' | 'BSL';

export type SpokenLanguageCode =
  | 'auto'
  | 'en'
  | 'hi'
  | 'kn'
  | 'ta'
  | 'te'
  | 'ml'
  | 'es'
  | 'fr';

export type BotCharacterId = 'kai' | 'mina' | 'maya' | 'oliver';

export type LearningLevel = 'beginner' | 'intermediate' | 'advanced';

export type LearningCategory =
  | 'Alphabet'
  | 'Numbers'
  | 'Greetings'
  | 'Everyday communication'
  | 'Family'
  | 'Food'
  | 'Education'
  | 'Emergency signs';

export type HandShapeType =
  | 'open'
  | 'flat'
  | 'fist'
  | 'point'
  | 'pinch'
  | 'peace'
  | 'thumbsUp'
  | 'ily'
  | 'cup'
  | 'ok'
  | 'lShape'
  | 'cShape'
  | 'claw';

export type MotionStyle =
  | 'static'
  | 'wave'
  | 'tap'
  | 'circle'
  | 'push'
  | 'pull'
  | 'arc'
  | 'nod'
  | 'oscillate';

export type FacialExpression =
  | 'neutral'
  | 'smile'
  | 'question'
  | 'emphatic'
  | 'concerned';

export interface ArmPose {
  /** [x, y, z] Euler radians for shoulder joint */
  shoulder: [number, number, number];
  /** [x, y, z] Euler radians for elbow joint */
  elbow: [number, number, number];
  /** [x, y, z] Euler radians for wrist joint */
  wrist: [number, number, number];
  handShape: HandShapeType;
}

export interface JointPose {
  left: ArmPose;
  right: ArmPose;
  headTilt: number;
  headNod: number;
  torsoLean: number;
  motion: MotionStyle;
  expression: FacialExpression;
}

/** Expected finger curl openness (0 = curled/closed, 1 = fully extended) for MediaPipe matching */
export interface FingerExtensionTarget {
  thumb: number;
  index: number;
  middle: number;
  ring: number;
  pinky: number;
  palmOrientation?: 'forward' | 'side' | 'up' | 'down' | 'any';
}

export interface SignVariantData {
  pose: JointPose;
  durationMs: number;
  steps: string[];
  nonManualCue: string;
  twoHanded: boolean;
  handTarget: FingerExtensionTarget;
}

export interface SignLexiconEntry {
  id: string;
  gloss: string;
  word: string;
  synonyms: string[];
  meaning: string;
  category: LearningCategory;
  level: LearningLevel;
  datasetSource: 'sample-verified-pose';
  variants: Partial<Record<SignLanguageCode, SignVariantData>>;
  defaultVariant: SignVariantData;
}

export interface AlphabetLetterSpec {
  letter: string;
  handMode: 'one-handed' | 'two-handed';
  pose: JointPose;
  description: string;
  handTarget: FingerExtensionTarget;
}

export interface SignLanguageGrammarConfig {
  wordOrder: string;
  tenseMarkerPlacement: string;
  questionFormat: string;
  negationRule: string;
  glossNotes: string[];
}

export interface SignLanguageModule {
  code: SignLanguageCode;
  name: string;
  shortName: string;
  region: string;
  handMode: 'one-handed' | 'two-handed';
  description: string;
  grammarRules: SignLanguageGrammarConfig;
  fingerspellingNotes: string;
  alphabet: Record<string, AlphabetLetterSpec>;
  lexicon: Record<string, SignLexiconEntry>;
}

export interface BotCharacterProfile {
  id: BotCharacterId;
  name: string;
  title: string;
  rigStyle: 'kai' | 'mina' | 'maya' | 'oliver';
  portraitUrl: string;
  accentHex: string;
  secondaryHex: string;
  description: string;
  signingCadence: string;
  bestFor: string;
}

export interface ResolvedSignStep {
  token: string;
  type: 'SIGN' | 'FINGERSPELL';
  signId?: string;
  word: string;
  meaning?: string;
  letters?: string[];
  pose: JointPose;
  letterPoses?: { letter: string; pose: JointPose; description: string }[];
  durationMs: number;
  steps: string[];
  nonManualCue: string;
  fallbackReason?: string;
}

export interface TranslationResponse {
  originalText: string;
  detectedLanguageCode: string;
  detectedLanguageName: string;
  englishPivot: string;
  signLanguage: SignLanguageCode;
  glossSequence: string[];
  nonManualMarkers: string[];
  grammarExplanation: string;
  steps: ResolvedSignStep[];
  supportedCount: number;
  fingerspelledCount: number;
  timestamp: string;
}

export interface UserSettings {
  displayName: string;
  spokenLanguage: SpokenLanguageCode;
  signLanguage: SignLanguageCode;
  activeBot: BotCharacterId;
  playbackSpeed: 0.5 | 0.75 | 1 | 1.25;
  highContrastCaptions: boolean;
  showGlossOverlay: boolean;
}

export interface ActivityEntry {
  id: string;
  type: 'translate' | 'learn' | 'call' | 'favorite';
  title: string;
  detail: string;
  signLanguage: SignLanguageCode;
  timestamp: string;
  isSample?: boolean;
}

export interface UserAppState {
  settings: UserSettings;
  completedLessonIds: string[];
  practiceScores: Record<string, number>;
  favoriteSignIds: string[];
  dailyStreak: number;
  recentTranslations: TranslationResponse[];
  recentActivity: ActivityEntry[];
}
