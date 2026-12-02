import fs from 'fs';
import path from 'path';
import { UserAppState, UserSettings } from '../src/signLanguages/types';

const DATA_DIR = path.resolve(process.cwd(), '.data');
const DB_PATH = path.join(DATA_DIR, 'signbridge-db.json');

export function createInitialSeedState(): UserAppState {
  const now = new Date().toISOString();
  return {
    settings: {
      displayName: 'Alex Rivera',
      spokenLanguage: 'auto',
      signLanguage: 'ASL',
      activeBot: 'kai',
      playbackSpeed: 1,
      highContrastCaptions: true,
      showGlossOverlay: true,
    },
    completedLessonIds: ['hello', 'thank-you', 'please', 'yes', 'no', 'num-1', 'num-2'],
    practiceScores: {
      hello: 91,
      'thank-you': 86,
      yes: 88,
      'num-1': 94,
    },
    favoriteSignIds: ['hello', 'thank-you', 'help', 'i-love-you', 'learn'],
    dailyStreak: 4,
    recentTranslations: [],
    recentActivity: [
      {
        id: 'sample-1',
        type: 'learn',
        title: 'Completed Lesson: Thank You',
        detail: 'ASL Beginner · Webcam hand-shape check 86% (Sample data)',
        signLanguage: 'ASL',
        timestamp: now,
        isSample: true,
      },
      {
        id: 'sample-2',
        type: 'translate',
        title: 'Translated: "Good morning, how can I help you?"',
        detail: 'English → ASL Gloss: GOOD-MORNING HOW I HELP YOU (Sample data)',
        signLanguage: 'ASL',
        timestamp: now,
        isSample: true,
      },
      {
        id: 'sample-3',
        type: 'favorite',
        title: 'Saved Favorite: Help',
        detail: 'Emergency signs · Two-handed lift cue (Sample data)',
        signLanguage: 'ASL',
        timestamp: now,
        isSample: true,
      },
    ],
  };
}

function ensureDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function loadAppState(): UserAppState {
  ensureDir();
  if (!fs.existsSync(DB_PATH)) {
    const initial = createInitialSeedState();
    saveAppState(initial);
    return initial;
  }
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as UserAppState;
    const validBots = ['kai', 'mina', 'maya', 'oliver'];
    const rawBot = parsed.settings?.activeBot as string | undefined;
    const safeBot = rawBot && validBots.includes(rawBot) ? parsed.settings.activeBot : 'kai';
    return {
      ...createInitialSeedState(),
      ...parsed,
      settings: {
        ...createInitialSeedState().settings,
        ...(parsed.settings || {}),
        activeBot: safeBot,
      },
    };
  } catch {
    const initial = createInitialSeedState();
    saveAppState(initial);
    return initial;
  }
}

export function saveAppState(state: UserAppState): void {
  ensureDir();
  const tmpPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(state, null, 2), 'utf-8');
  fs.renameSync(tmpPath, DB_PATH);
}

export function updateSettings(partial: Partial<UserSettings>): UserAppState {
  const current = loadAppState();
  const next: UserAppState = {
    ...current,
    settings: {
      ...current.settings,
      ...partial,
    },
  };
  saveAppState(next);
  return next;
}
