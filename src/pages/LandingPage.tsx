import React from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Globe,
  Hand,
  Languages,
  Mic,
  Sparkles,
  Video,
} from 'lucide-react';
import { BOT_CHARACTER_LIST } from '../signLanguages/characters';
import { BotCharacterId } from '../signLanguages/types';

export type AppRoute = 'landing' | 'dashboard' | 'translate' | 'call' | 'learn' | 'settings';

interface LandingPageProps {
  activeBot: BotCharacterId;
  onSelectBot: (bot: BotCharacterId) => void;
  onNavigate: (route: AppRoute) => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  activeBot,
  onSelectBot,
  onNavigate,
}) => {
  return (
    <div className="min-h-screen bg-[#070B18] text-slate-100">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="mx-auto flex max-w-7xl items-center justify-between gap-8 border-b border-slate-800/80 px-6 py-4">
        <button
          type="button"
          onClick={() => onNavigate('landing')}
          className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0"
        >
          SignBridge AI
        </button>

        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300">
          <a
            href="#modes"
            className="whitespace-nowrap shrink-0 transition-colors hover:text-white"
          >
            Platform
          </a>
          <a
            href="#characters"
            className="whitespace-nowrap shrink-0 transition-colors hover:text-white"
          >
            Characters
          </a>
          <a
            href="#pipeline"
            className="whitespace-nowrap shrink-0 transition-colors hover:text-white"
          >
            Architecture
          </a>
          <button
            type="button"
            onClick={() => onNavigate('learn')}
            className="whitespace-nowrap shrink-0 transition-colors hover:text-white"
          >
            Lessons
          </button>
        </nav>

        <div className="shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-500 whitespace-nowrap shrink-0"
          >
            Open Workspace
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </header>

      {/* Hero Section */}
      <section className="mx-auto max-w-7xl px-6 py-14 lg:py-20">
        <div className="grid items-stretch gap-10 lg:grid-cols-12">
          <div className="flex flex-col justify-center lg:col-span-6">
            <p className="mb-3 text-xs font-medium tracking-wide text-blue-400">
              Accessibility-First Communication Platform · ISL · ASL · BSL
            </p>
            <h1 className="font-display text-4xl font-bold tracking-tight text-white sm:text-5xl [text-wrap:balance]">
              Breaking Communication Barriers, One Sign at a Time.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300">
              SignBridge AI converts spoken English, Hindi, Kannada, Tamil, Telugu, Malayalam,
              Spanish, and French into grammatically accurate sign gloss and animated 3D sign
              language—spanning real-time translation, WebRTC video calls, and webcam sign
              coaching.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('translate')}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-500 whitespace-nowrap shrink-0"
              >
                <Mic className="h-4 w-4" />
                Launch Translate Mode
              </button>
              <button
                type="button"
                onClick={() => onNavigate('call')}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-5 py-3 text-sm font-semibold text-slate-100 transition-colors hover:border-slate-600 hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                <Video className="h-4 w-4 text-indigo-400" />
                Live Call Room
              </button>
              <button
                type="button"
                onClick={() => onNavigate('learn')}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-800 px-4 py-3 text-sm font-medium text-slate-300 transition-colors hover:border-slate-700 hover:text-white whitespace-nowrap shrink-0"
              >
                <BookOpen className="h-4 w-4 text-purple-400" />
                Learn Signs
              </button>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-4 border-t border-slate-800/90 pt-5 text-xs text-slate-400">
              <span>8 Spoken Languages</span>
              <span aria-hidden="true">·</span>
              <span>3 Sign Language Modules</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">108 Verified Reference Poses</span>
              <span aria-hidden="true">·</span>
              <span>4 Selectable 3D Characters</span>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-full min-h-[300px] overflow-hidden rounded-2xl border border-slate-800 bg-slate-900">
              <img
                src="/src/assets/images/hero_signbridge_studio_1796222421952.jpg"
                alt="SignBridge AI accessible communication studio"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#070B18] via-[#070B18]/30 to-transparent" />
              <div className="absolute inset-x-5 bottom-5 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-blue-300">
                    Unified Translation & Sign Engine
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-white">
                    Speech → Pivot → Gloss → 3D Avatar + Fingerspelling Fallback
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('dashboard')}
                  className="rounded-lg border border-white/20 bg-slate-950/80 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-900 whitespace-nowrap"
                >
                  View Dashboard
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Three Core Modes */}
      <section id="modes" className="mx-auto max-w-7xl border-t border-slate-800/80 px-6 py-14">
        <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">
              Three Integrated Communication Modes
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Built around one shared modular sign-language engine and conversational AI coach.
            </p>
          </div>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          <div className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-900/50 p-6">
            <div>
              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-blue-600/20 text-blue-400">
                <Languages className="h-5 w-5" />
              </div>
              <h3 className="font-display text-lg font-semibold text-white">
                01. Translate Mode
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                Speak or type in 8 spoken languages. Gemini converts utterances into an English
                pivot and native ISL, ASL, or BSL gloss grammar—rendering verified 3D signs with
                honest fingerspelling fallback.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('translate')}
              className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-blue-400 hover:text-blue-300"
            >
              Open Translate Workspace <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-900/50 p-6">
            <div>
              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-600/20 text-indigo-400">
                <Video className="h-5 w-5" />
              </div>
              <h3 className="font-display text-lg font-semibold text-white">
                02. Live Call Mode
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                Low-bandwidth WebRTC rooms transmit recognized captions and gloss metadata over a
                data channel—rendering the 3D signing interpreter locally on each participant’s
                screen.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('call')}
              className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-400 hover:text-indigo-300"
            >
              Enter Live Call Studio <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-900/50 p-6">
            <div>
              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-purple-600/20 text-purple-400">
                <Hand className="h-5 w-5" />
              </div>
              <h3 className="font-display text-lg font-semibold text-white">
                03. Learn Mode
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                Structured ISL, ASL, and BSL courses across 8 real-life categories plus A–Z
                fingerspelling labs, paired with live MediaPipe webcam hand-landmark feedback.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('learn')}
              className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-purple-400 hover:text-purple-300"
            >
              Start Learning Signs <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* Selectable Bot / Character Showcase */}
      <section id="characters" className="mx-auto max-w-7xl border-t border-slate-800/80 px-6 py-14">
        <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">
              Choose Your 3D Signing Character
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Select which bot or humanoid interpreter performs translations across every mode.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('translate')}
            className="text-xs font-semibold text-blue-400 hover:text-blue-300 whitespace-nowrap"
          >
            Test selected character in 3D →
          </button>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {BOT_CHARACTER_LIST.map((bot) => {
            const selected = bot.id === activeBot;
            return (
              <div
                key={bot.id}
                className={`flex flex-col overflow-hidden rounded-xl border transition-colors ${
                  selected
                    ? 'border-blue-500 bg-blue-950/25'
                    : 'border-slate-800 bg-slate-900/50'
                }`}
              >
                <div className="aspect-square w-full overflow-hidden bg-slate-950">
                  <img
                    src={bot.portraitUrl}
                    alt={`${bot.name} — ${bot.title}`}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover object-top"
                  />
                </div>
                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <div className="flex items-center justify-between">
                      <h3 className="font-display text-base font-semibold text-white">
                        {bot.name}
                      </h3>
                      <span className="text-xs text-slate-400">{bot.signingCadence}</span>
                    </div>
                    <p className="text-xs font-medium text-blue-400">{bot.title}</p>
                    <p className="mt-2 text-xs leading-relaxed text-slate-300">
                      {bot.description}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectBot(bot.id)}
                    className={`mt-4 w-full rounded-lg py-2 text-xs font-semibold transition-colors ${
                      selected
                        ? 'bg-blue-600 text-white'
                        : 'border border-slate-700 bg-slate-800/80 text-slate-200 hover:bg-slate-800'
                    }`}
                  >
                    {selected ? 'Selected for Translation' : `Choose ${bot.name}`}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Architecture Pipeline Section */}
      <section id="pipeline" className="mx-auto max-w-7xl border-t border-slate-800/80 px-6 py-14">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-6 sm:p-8">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-xl font-bold text-white sm:text-2xl">
                Linguistic Translation Pipeline
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                Sign languages have independent grammar—never word-for-word spoken substitution.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300">
              <Globe className="h-4 w-4 text-blue-400" />
              Plug-in grammar per sign language
            </span>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
            {[
              ['01', 'Speech Capture', 'Web Speech API or manual text'],
              ['02', 'Language Detect', 'Identifies 8 spoken languages'],
              ['03', 'English Pivot', 'Normalizes meaning cleanly'],
              ['04', 'Gloss Grammar', 'Applies ISL / ASL / BSL syntax'],
              ['05', 'Lexicon Check', 'Matches 108 verified signs'],
              ['06', '3D Renderer', 'Plays signs or A–Z fingerspell'],
            ].map(([num, title, desc]) => (
              <div
                key={num}
                className="rounded-xl border border-slate-800/90 bg-slate-950/60 p-4"
              >
                <div className="font-mono text-xs text-blue-400 tabular-nums">{num}</div>
                <div className="mt-1 text-sm font-semibold text-white">{title}</div>
                <div className="mt-1 text-xs text-slate-400">{desc}</div>
              </div>
            ))}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-slate-800 pt-5 text-xs text-slate-400">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              <span>
                Honest fallback transparency: out-of-lexicon words are always tagged as
                fingerspelling.
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-indigo-400" />
              <span>AI Coach included across translation & learning workflows.</span>
            </div>
          </div>
        </div>
      </section>

      <footer className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 border-t border-slate-800/80 px-6 py-6 text-xs text-slate-500">
        <span>SignBridge AI · Accessibility Communication Platform</span>
        <span>Breaking Communication Barriers, One Sign at a Time.</span>
      </footer>
    </div>
  );
};
