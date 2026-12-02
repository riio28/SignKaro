import { BotCharacterId, BotCharacterProfile, SpokenLanguageCode } from './types';

export const BOT_CHARACTERS: Record<BotCharacterId, BotCharacterProfile> = {
  maya: {
    id: 'maya',
    name: 'Maya',
    title: 'Warm Sign Coach',
    rigStyle: 'maya',
    portraitUrl: '/assets/aistudio/image_3400ddb4.png',
    accentHex: '#D49A42',
    secondaryHex: '#FDF4DB',
    description:
      'Expressive sign interpreter in a soft buttercream jacket and round glasses, tuned for natural finger articulation and warm facial cues.',
    signingCadence: 'Smooth expressive flow',
    bestFor: 'Real-time translation, live calls & webcam coaching',
  },
  kai: {
    id: 'kai',
    name: 'Kai',
    title: 'Friendly Companion',
    rigStyle: 'kai',
    portraitUrl: '/assets/aistudio/image_bad46b29.png',
    accentHex: '#6E8FB3',
    secondaryHex: '#EEF4FA',
    description:
      'Approachable studio character in a navy jacket and white tee with clear, relaxed signing gestures.',
    signingCadence: 'Natural friendly pace',
    bestFor: 'Everyday conversations & quick greetings',
  },
  mina: {
    id: 'mina',
    name: 'Mina',
    title: 'Expressive Interpreter',
    rigStyle: 'mina',
    portraitUrl: '/assets/aistudio/image_912cbe52.png',
    accentHex: '#C77D92',
    secondaryHex: '#FCEDF1',
    description:
      'Expressive interpreter with crisp handshape clarity and attentive non-manual facial cues.',
    signingCadence: 'Fluid expressive flow',
    bestFor: 'Live calls & conversational dialogue',
  },
  oliver: {
    id: 'oliver',
    name: 'Oliver',
    title: 'Studio Mentor',
    rigStyle: 'oliver',
    portraitUrl: '/assets/aistudio/image_dee79a68.png',
    accentHex: '#8E829C',
    secondaryHex: '#F3EEE8',
    description:
      'Calm, methodical mentor in a knit cardigan and turtleneck ideal for structured lessons and practice.',
    signingCadence: 'Measured teaching pace',
    bestFor: 'Learn Mode lessons & webcam drills',
  },
};

export const PRIMARY_BOT: BotCharacterProfile = BOT_CHARACTERS.maya;
export const BOT_CHARACTER_LIST: BotCharacterProfile[] = [BOT_CHARACTERS.maya];

export interface SpokenLanguageOption {
  code: SpokenLanguageCode;
  name: string;
  nativeName: string;
  speechRecognitionLang: string;
}

export const SPOKEN_LANGUAGES: SpokenLanguageOption[] = [
  { code: 'auto', name: 'Auto-Detect', nativeName: 'Automatic', speechRecognitionLang: 'en-US' },
  { code: 'en', name: 'English', nativeName: 'English', speechRecognitionLang: 'en-US' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', speechRecognitionLang: 'hi-IN' },
  { code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ', speechRecognitionLang: 'kn-IN' },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்', speechRecognitionLang: 'ta-IN' },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు', speechRecognitionLang: 'te-IN' },
  { code: 'ml', name: 'Malayalam', nativeName: 'മലയാളം', speechRecognitionLang: 'ml-IN' },
  { code: 'es', name: 'Spanish', nativeName: 'Español', speechRecognitionLang: 'es-ES' },
  { code: 'fr', name: 'French', nativeName: 'Français', speechRecognitionLang: 'fr-FR' },
];
