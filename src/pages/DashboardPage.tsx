import React from 'react';
import {
  ArrowRight,
  BookOpen,
  Flame,
  Heart,
  Languages,
  Sparkles,
  Video,
} from 'lucide-react';
import { BotSelectorBar } from '../components/BotSelectorBar';
import { getSignLanguageModule } from '../signLanguages/registry';
import { ALL_LEXICON_ENTRIES } from '../signLanguages/sharedLexicon';
import { BotCharacterId, UserAppState } from '../signLanguages/types';
import { AppRoute } from './LandingPage';

interface DashboardPageProps {
  appState: UserAppState;
  onSelectBot: (bot: BotCharacterId) => void;
  onNavigate: (route: AppRoute) => void;
  onQuickTranslate: (phrase: string) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  appState,
  onSelectBot,
  onNavigate,
  onQuickTranslate,
}) => {
  const {
    settings,
    completedLessonIds,
    favoriteSignIds,
    dailyStreak,
    recentTranslations,
    recentActivity,
  } = appState;

  const activeModule = getSignLanguageModule(settings.signLanguage);
  const totalLessons = ALL_LEXICON_ENTRIES.length;
  const completedCount = completedLessonIds.length;
  const progressPct = Math.min(100, Math.round((completedCount / totalLessons) * 100));

  const favoriteEntries = favoriteSignIds
    .map((id) => ALL_LEXICON_ENTRIES.find((e) => e.id === id))
    .filter((e): e is NonNullable<typeof e> => Boolean(e));

  const samplePhrases = [
    'Hello, how are you today?',
    'Please help me find the doctor.',
    'I want water and food.',
  ];

  return (
    <div className="space-y-6">
      {/* Welcome & Selected Language Summary */}
      <div className="flex flex-col gap-4 rounded-3xl border border-[#EADEC9] bg-gradient-to-r from-[#FDF6E1] via-[#FFFDF9] to-[#FCF0F4] p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-medium text-[#9A6826]">
            Active Language: {activeModule.name} ({activeModule.code})
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-[#2D2522] sm:text-3xl">
            Welcome back, {settings.displayName}
          </h1>
          <p className="mt-1 text-sm text-[#635955]">
            Breaking Communication Barriers, One Sign at a Time.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('translate')}
            className="inline-flex items-center gap-2 rounded-xl bg-[#2D2522] px-4 py-2.5 text-xs font-semibold text-[#FFFDF8] hover:bg-[#463A35] whitespace-nowrap"
          >
            <Languages className="h-4 w-4 text-[#F3D487]" />
            Translate Speech
          </button>
          <button
            type="button"
            onClick={() => onNavigate('call')}
            className="inline-flex items-center gap-2 rounded-xl border border-[#EAD4BA] bg-[#FFFDF8] px-4 py-2.5 text-xs font-semibold text-[#2D2522] hover:bg-[#FDF5DC] whitespace-nowrap"
          >
            <Video className="h-4 w-4 text-[#9A6826]" />
            Start Live Call
          </button>
          <button
            type="button"
            onClick={() => onNavigate('learn')}
            className="inline-flex items-center gap-2 rounded-xl border border-[#EBD1DA] bg-[#FCF0F4] px-4 py-2.5 text-xs font-semibold text-[#2D2522] hover:bg-[#F8E2E9] whitespace-nowrap"
          >
            <BookOpen className="h-4 w-4 text-[#9E5269]" />
            Continue Learning
          </button>
        </div>
      </div>

      {/* Metrics Strip */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#EBE2D5] bg-[#FFFDF9] p-5">
          <div className="text-xs text-[#8B7F79]">Learning Progress</div>
          <div className="mt-1.5 flex items-baseline justify-between">
            <span className="font-display text-2xl font-bold text-[#2D2522] tabular-nums">
              {progressPct}%
            </span>
            <span className="text-xs text-[#8B7F79] tabular-nums">
              {completedCount} / {totalLessons} signs
            </span>
          </div>
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#F3EAD8]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#DFAC4F] to-[#DE95A9] transition-all"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        <div className="rounded-2xl border border-[#EBE2D5] bg-[#FFFDF9] p-5">
          <div className="text-xs text-[#8B7F79]">Completed Lessons</div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="font-display text-2xl font-bold text-[#2D2522] tabular-nums">
              {completedCount}
            </span>
            <span className="text-xs text-[#8B7F79]">across 8 categories</span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('learn')}
            className="mt-3 text-xs font-semibold text-[#9A6826] hover:text-[#784E16]"
          >
            Open Learn Mode →
          </button>
        </div>

        <div className="rounded-2xl border border-[#EBE2D5] bg-[#FFFDF9] p-5">
          <div className="flex items-center justify-between text-xs text-[#8B7F79]">
            <span>Daily Learning Streak</span>
            <Flame className="h-4 w-4 text-[#C8892B]" aria-hidden="true" />
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="font-display text-2xl font-bold text-[#2D2522] tabular-nums">
              {dailyStreak} days
            </span>
            <span className="text-xs text-[#8B7F79]">active practice</span>
          </div>
          <p className="mt-3 text-xs text-[#8B7F79]">
            Complete a webcam sign check to extend streak.
          </p>
        </div>

        <div className="rounded-2xl border border-[#EBE2D5] bg-[#FFFDF9] p-5">
          <div className="flex items-center justify-between text-xs text-[#8B7F79]">
            <span>Favorite Signs</span>
            <Heart className="h-4 w-4 text-[#C66B82]" aria-hidden="true" />
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="font-display text-2xl font-bold text-[#2D2522] tabular-nums">
              {favoriteEntries.length}
            </span>
            <span className="text-xs text-[#8B7F79]">saved in {activeModule.code}</span>
          </div>
          <p className="mt-3 text-xs text-[#8B7F79]">
            Pin signs during lessons for rapid practice.
          </p>
        </div>
      </div>

      {/* Maya Active Interpreter Bar */}
      <div className="rounded-2xl border border-[#EBE2D5] bg-[#FFFDF9] p-5">
        <BotSelectorBar activeBot={settings.activeBot} onSelectBot={onSelectBot} />
      </div>

      {/* Two-Column Details: Recent Translations + Favorites & Activity */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Recently Translated Phrases */}
        <div className="rounded-2xl border border-[#EBE2D5] bg-[#FFFDF9] p-5 lg:col-span-6">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-semibold text-[#2D2522]">
                Recently Translated Phrases
              </h2>
              <p className="text-xs text-[#8B7F79]">
                {recentTranslations.length > 0
                  ? 'Live history from your translation engine'
                  : 'Sample quick-start phrases (translate one to record live history)'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('translate')}
              className="text-xs font-semibold text-[#9A6826] hover:text-[#784E16]"
            >
              Translate New
            </button>
          </div>

          {recentTranslations.length > 0 ? (
            <div className="space-y-2.5">
              {recentTranslations.slice(0, 5).map((item, idx) => (
                <button
                  key={`${item.timestamp}-${idx}`}
                  type="button"
                  onClick={() => onQuickTranslate(item.originalText)}
                  className="flex w-full items-center justify-between rounded-xl border border-[#EDE3D3] bg-[#FDF8EB]/65 px-3.5 py-3 text-left hover:border-[#DFC697] hover:bg-[#FDF3D7]"
                >
                  <div className="min-w-0 pr-3">
                    <div className="truncate text-sm font-medium text-[#2D2522]">
                      “{item.originalText}”
                    </div>
                    <div className="mt-0.5 truncate font-mono text-xs text-[#9A6826]">
                      {item.signLanguage}: {(item.glossSequence ?? []).join(' ')}
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-[#8B7F79]" />
                </button>
              ))}
            </div>
          ) : (
            <div className="space-y-2.5">
              {samplePhrases.map((phrase) => (
                <button
                  key={phrase}
                  type="button"
                  onClick={() => onQuickTranslate(phrase)}
                  className="flex w-full items-center justify-between rounded-xl border border-[#EDE3D3] bg-[#FDF8EB]/65 px-3.5 py-3 text-left hover:border-[#DFC697] hover:bg-[#FDF3D7]"
                >
                  <div>
                    <div className="text-sm font-medium text-[#2D2522]">“{phrase}”</div>
                    <div className="mt-0.5 text-xs text-[#8B7F79]">
                      Sample phrase · Click to translate in {settings.signLanguage}
                    </div>
                  </div>
                  <Sparkles className="h-4 w-4 shrink-0 text-[#B68232]" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Favorite Signs & Recent Activity */}
        <div className="space-y-6 lg:col-span-6">
          <div className="rounded-2xl border border-[#EBE2D5] bg-[#FFFDF9] p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-[#2D2522]">
                Favorite Signs
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('learn')}
                className="text-xs font-semibold text-[#9E5269] hover:text-[#78364A]"
              >
                Practice in Learn Mode
              </button>
            </div>
            {favoriteEntries.length > 0 ? (
              <div className="grid gap-2 sm:grid-cols-2">
                {favoriteEntries.slice(0, 6).map((entry) => (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => onQuickTranslate(entry.word)}
                    className="flex items-center justify-between rounded-xl border border-[#EEDCE2] bg-[#FDF3F6]/70 px-3 py-2 text-left hover:border-[#E2BECA] hover:bg-[#FCE8EE]"
                  >
                    <div>
                      <div className="text-xs font-semibold text-[#2D2522]">{entry.word}</div>
                      <div className="font-mono text-[11px] text-[#8B7F79]">
                        {entry.gloss} · {entry.category}
                      </div>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 text-[#8B7F79]" />
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#8B7F79]">
                No favorite signs yet. Open Learn Mode and tap Favorite on any lesson.
              </p>
            )}
          </div>

          <div className="rounded-2xl border border-[#EBE2D5] bg-[#FFFDF9] p-5">
            <h2 className="mb-3 font-display text-base font-semibold text-[#2D2522]">
              Recent Activity
            </h2>
            <div className="divide-y divide-[#F0E8DA]">
              {recentActivity.slice(0, 5).map((act) => (
                <div key={act.id} className="py-2.5 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#2D2522]">{act.title}</span>
                    <span className="text-[11px] text-[#8B7F79] tabular-nums shrink-0">
                      {act.signLanguage}
                      {act.isSample ? ' · Sample' : ''}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-[#635955]">{act.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
