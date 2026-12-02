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
import { motion } from 'motion/react';
import { PRIMARY_BOT } from '../signLanguages/characters';
import { BotCharacterId } from '../signLanguages/types';

export type AppRoute = 'landing' | 'dashboard' | 'translate' | 'call' | 'learn' | 'settings';

interface LandingPageProps {
  activeBot: BotCharacterId;
  onSelectBot: (bot: BotCharacterId) => void;
  onNavigate: (route: AppRoute) => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onNavigate,
}) => {
  const maya = PRIMARY_BOT;

  return (
    <div className="min-h-screen text-[#2D2522]">
      {/* Strict 3-Zone Top Bar */}
      <header className="mx-auto flex max-w-7xl items-center justify-between gap-8 border-b border-[#EBE2D5] px-6 py-4">
        <button
          type="button"
          onClick={() => onNavigate('landing')}
          className="font-display text-xl font-bold tracking-tight text-[#2D2522] whitespace-nowrap shrink-0"
        >
          SignBridge AI
        </button>

        <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-[#635955]">
          <a
            href="#modes"
            className="whitespace-nowrap shrink-0 hover:text-[#2D2522]"
          >
            Platform
          </a>
          <a
            href="#maya"
            className="whitespace-nowrap shrink-0 hover:text-[#2D2522]"
          >
            Meet Maya
          </a>
          <a
            href="#pipeline"
            className="whitespace-nowrap shrink-0 hover:text-[#2D2522]"
          >
            Pipeline
          </a>
          <button
            type="button"
            onClick={() => onNavigate('learn')}
            className="whitespace-nowrap shrink-0 hover:text-[#2D2522]"
          >
            Lessons
          </button>
        </nav>

        <div className="shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="inline-flex items-center gap-2 rounded-xl bg-[#2D2522] px-4 py-2 text-xs font-semibold text-[#FFFDF8] hover:bg-[#463A35] whitespace-nowrap shrink-0"
          >
            Open Workspace
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </header>

      {/* Hero Section */}
      <section className="mx-auto max-w-7xl px-6 py-14 lg:py-20">
        <div className="grid items-stretch gap-10 lg:grid-cols-12">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-col justify-center lg:col-span-6"
          >
            <p className="mb-3 text-xs font-medium tracking-wide text-[#9A6826]">
              Accessibility-First Sign Platform · ISL · ASL · BSL
            </p>
            <h1 className="font-display text-4xl font-bold tracking-tight text-[#2D2522] sm:text-5xl [text-wrap:balance]">
              Breaking Communication Barriers, One Sign at a Time.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#635955]">
              SignBridge AI transforms spoken English, Hindi, Kannada, Tamil, Telugu, Malayalam,
              Spanish, and French into grammatically structured sign gloss—performed live by Maya
              across speech translation, video calls, and webcam sign practice.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('translate')}
                className="inline-flex items-center gap-2 rounded-xl bg-[#2D2522] px-5 py-3 text-sm font-semibold text-[#FFFDF8] hover:bg-[#463A35] whitespace-nowrap shrink-0"
              >
                <Mic className="h-4 w-4 text-[#F3D487]" />
                Translate with Maya
              </button>
              <button
                type="button"
                onClick={() => onNavigate('call')}
                className="inline-flex items-center gap-2 rounded-xl border border-[#EAD4BA] bg-[#FDF5DC] px-5 py-3 text-sm font-semibold text-[#2D2522] hover:bg-[#F9EAC1] whitespace-nowrap shrink-0"
              >
                <Video className="h-4 w-4 text-[#9A6826]" />
                Live Call Room
              </button>
              <button
                type="button"
                onClick={() => onNavigate('learn')}
                className="inline-flex items-center gap-2 rounded-xl border border-[#EBD1DA] bg-[#FCF0F4] px-4 py-3 text-sm font-medium text-[#2D2522] hover:bg-[#F8E2E9] whitespace-nowrap shrink-0"
              >
                <BookOpen className="h-4 w-4 text-[#9E5269]" />
                Learn Signs
              </button>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-4 border-t border-[#EBE2D5] pt-5 text-xs text-[#7E726C]">
              <span>8 Spoken Languages</span>
              <span aria-hidden="true">·</span>
              <span>3 Sign Language Modules</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">121 Verified Reference Signs</span>
              <span aria-hidden="true">·</span>
              <span>Guided by Maya 3D</span>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-6"
          >
            <div className="relative h-full min-h-[320px] overflow-hidden rounded-3xl border border-[#EAE0CE] bg-[#FDF6E4] shadow-sm">
              <img
                src="/src/assets/images/hero_signbridge_studio_1796222421952.jpg"
                alt="SignBridge AI accessible communication studio"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#2D2522]/85 via-[#2D2522]/25 to-transparent" />
              <div className="absolute inset-x-5 bottom-5 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-[#F7DF9C]">
                    Unified Translation & Sign Engine
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-[#FFFDF8]">
                    Speech → Pivot → Gloss → Maya 3D + Fingerspelling Fallback
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('dashboard')}
                  className="rounded-xl border border-[#FFFDF8]/30 bg-[#FFFDF8]/95 px-3.5 py-2 text-xs font-semibold text-[#2D2522] hover:bg-[#FDF4DC] whitespace-nowrap"
                >
                  View Dashboard
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Three Core Modes */}
      <section id="modes" className="mx-auto max-w-7xl border-t border-[#EBE2D5] px-6 py-16">
        <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#2D2522] sm:text-3xl">
              Three Integrated Communication Modes
            </h2>
            <p className="mt-1 text-sm text-[#635955]">
              One serene workspace linking live speech translation, accessible calls, and webcam
              practice.
            </p>
          </div>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          <div className="flex flex-col justify-between rounded-2xl border border-[#EAE0CC] bg-gradient-to-br from-[#FDF7E4] to-[#FFFDF9] p-6">
            <div>
              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-[#F6E3AF] text-[#8B5D19]">
                <Languages className="h-5 w-5" />
              </div>
              <h3 className="font-display text-lg font-semibold text-[#2D2522]">
                01. Translate Mode
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#635955]">
                Speak or type in 8 spoken languages. Our engine converts utterances into native ISL,
                ASL, or BSL gloss grammar—performed smoothly by Maya with fingerspelling fallback.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('translate')}
              className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-[#8F5F1A] hover:text-[#6B440E]"
            >
              Open Translate Workspace <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-[#EADAE0] bg-gradient-to-br from-[#FDF1F5] to-[#FFFDF9] p-6">
            <div>
              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-[#F4D4DE] text-[#94465D]">
                <Video className="h-5 w-5" />
              </div>
              <h3 className="font-display text-lg font-semibold text-[#2D2522]">
                02. Live Call Mode
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#635955]">
                Peer-to-peer WebRTC rooms carry live speech captions and gloss metadata over a
                low-bandwidth DataChannel so Maya signs locally on every screen.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('call')}
              className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-[#94465D] hover:text-[#733246]"
            >
              Enter Live Call Studio <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-[#E2E6EB] bg-gradient-to-br from-[#F2F6FA] to-[#FFFDF9] p-6">
            <div>
              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-[#DCE8F4] text-[#3F6383]">
                <Hand className="h-5 w-5" />
              </div>
              <h3 className="font-display text-lg font-semibold text-[#2D2522]">
                03. Learn Mode
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#635955]">
                Structured ISL, ASL, and BSL courses across 8 everyday categories and A–Z
                fingerspelling labs, paired with live MediaPipe webcam hand-shape feedback.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('learn')}
              className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-[#3F6383] hover:text-[#2A4762]"
            >
              Start Learning Signs <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* Meet Maya — Single Featured Signing Character */}
      <section id="maya" className="mx-auto max-w-7xl border-t border-[#EBE2D5] px-6 py-16">
        <div className="grid items-center gap-8 rounded-3xl border border-[#EADEC9] bg-gradient-to-r from-[#FDF6E1] via-[#FFFDF9] to-[#FCF0F4] p-6 sm:p-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <div className="mx-auto max-w-xs overflow-hidden rounded-3xl border border-[#EAD8B6] bg-[#FDF2D4] shadow-sm">
              <img
                src={maya.portraitUrl}
                alt={`${maya.name} — ${maya.title}`}
                referrerPolicy="no-referrer"
                className="aspect-square w-full object-cover object-top"
              />
            </div>
          </div>

          <div className="lg:col-span-8 space-y-4">
            <div className="text-xs font-medium text-[#9A6826]">
              Featured 3D Signing Companion · {maya.signingCadence}
            </div>
            <h2 className="font-display text-2xl font-bold text-[#2D2522] sm:text-3xl">
              Meet {maya.name}, Your Warm Sign Coach
            </h2>
            <p className="max-w-2xl text-sm leading-relaxed text-[#635955]">
              {maya.description} Designed with articulated 3-joint fingers, natural blinking and
              gaze tracking, and calm pacing—Maya guides every translation, call caption, and
              curriculum lesson across ISL, ASL, and BSL.
            </p>
            <div className="flex flex-wrap items-center gap-5 pt-1 text-xs text-[#635955]">
              <span>Articulated 3-joint fingers</span>
              <span aria-hidden="true">·</span>
              <span>Natural blink & eyebrow cues</span>
              <span aria-hidden="true">·</span>
              <span>0.5x–1.25x pace control</span>
            </div>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => onNavigate('translate')}
                className="inline-flex items-center gap-2 rounded-xl bg-[#2D2522] px-5 py-2.5 text-xs font-semibold text-[#FFFDF8] hover:bg-[#463A35]"
              >
                Start Signing with Maya
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Architecture Pipeline Section */}
      <section id="pipeline" className="mx-auto max-w-7xl border-t border-[#EBE2D5] px-6 py-16">
        <div className="rounded-3xl border border-[#EBE2D5] bg-[#FFFDF9]/90 p-6 sm:p-8">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-xl font-bold text-[#2D2522] sm:text-2xl">
                Linguistic Translation Pipeline
              </h2>
              <p className="mt-1 text-sm text-[#635955]">
                Sign languages carry their own syntax and facial grammar—never word-for-word
                spoken substitution.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#756A64]">
              <Globe className="h-4 w-4 text-[#9A6826]" />
              Plug-in grammar per sign language
            </span>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
            {[
              ['01', 'Speech Capture', 'Web Speech API or manual text'],
              ['02', 'Language Detect', 'Identifies 8 spoken languages'],
              ['03', 'English Pivot', 'Normalizes meaning cleanly'],
              ['04', 'Gloss Grammar', 'Applies ISL / ASL / BSL syntax'],
              ['05', 'Lexicon Check', 'Matches 121 verified signs'],
              ['06', 'Maya 3D Stage', 'Plays signs or A–Z fingerspell'],
            ].map(([num, title, desc], idx) => (
              <div
                key={num}
                className={`rounded-2xl border p-4 ${
                  idx % 2 === 0
                    ? 'border-[#EDE2CE] bg-[#FDF8EB]/70'
                    : 'border-[#EEDEE4] bg-[#FDF3F6]/70'
                }`}
              >
                <div className="font-mono text-xs font-semibold text-[#9A6826] tabular-nums">
                  {num}
                </div>
                <div className="mt-1 text-sm font-semibold text-[#2D2522]">{title}</div>
                <div className="mt-1 text-xs text-[#635955]">{desc}</div>
              </div>
            ))}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#EBE2D5] pt-5 text-xs text-[#635955]">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-[#4A7C64]" />
              <span>
                Honest fallback transparency: out-of-lexicon words are always tagged as
                fingerspelling.
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#9A6826]" />
              <span>Maya Sign Coach included across translation & learning workflows.</span>
            </div>
          </div>
        </div>
      </section>

      <footer className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 border-t border-[#EBE2D5] px-6 py-6 text-xs text-[#8B7F79]">
        <span>SignBridge AI · Accessibility Communication Platform</span>
        <span>Breaking Communication Barriers, One Sign at a Time.</span>
      </footer>
    </div>
  );
};
