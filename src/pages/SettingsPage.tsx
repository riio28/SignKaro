import React, { useState } from 'react';
import { CheckCircle2, RotateCcw } from 'lucide-react';
import { BotSelectorBar } from '../components/BotSelectorBar';
import { resetAppState } from '../services/translationEngine';
import { SPOKEN_LANGUAGES } from '../signLanguages/characters';
import { SIGN_LANGUAGE_LIST } from '../signLanguages/registry';
import {
  BotCharacterId,
  SignLanguageCode,
  SpokenLanguageCode,
  UserAppState,
  UserSettings,
} from '../signLanguages/types';

interface SettingsPageProps {
  appState: UserAppState;
  geminiConfigured: boolean;
  lexiconCount: number;
  onUpdateSettings: (patch: Partial<UserSettings>) => Promise<void>;
  onStateReset: (next: UserAppState) => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  appState,
  geminiConfigured,
  lexiconCount,
  onUpdateSettings,
  onStateReset,
}) => {
  const { settings } = appState;
  const [nameDraft, setNameDraft] = useState(settings.displayName);
  const [savedNotice, setSavedNotice] = useState(false);

  const triggerSaved = () => {
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2000);
  };

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameDraft.trim()) return;
    await onUpdateSettings({ displayName: nameDraft.trim() });
    triggerSaved();
  };

  const handleReset = async () => {
    const fresh = await resetAppState();
    setNameDraft(fresh.settings.displayName);
    onStateReset(fresh);
    triggerSaved();
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">Settings & Preferences</h1>
          <p className="text-xs text-slate-400">
            Configure your default signing bot, languages, captions, and persisted learning profile.
          </p>
        </div>
        {savedNotice && (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400">
            <CheckCircle2 className="h-4 w-4" />
            Preferences saved
          </span>
        )}
      </div>

      {/* Default Signing Character / Bot */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-5 space-y-3">
        <div>
          <h2 className="font-display text-base font-semibold text-white">
            Default Signing Character / Bot
          </h2>
          <p className="text-xs text-slate-400">
            Choose which 3D character performs sign translations across Translate, Live Call, and
            Learn modes.
          </p>
        </div>
        <BotSelectorBar
          activeBot={settings.activeBot}
          onSelectBot={async (bot: BotCharacterId) => {
            await onUpdateSettings({ activeBot: bot });
            triggerSaved();
          }}
        />
      </div>

      {/* Profile & Languages */}
      <div className="grid gap-5 md:grid-cols-2">
        <form
          onSubmit={handleSaveName}
          className="rounded-xl border border-slate-800 bg-slate-900/50 p-5 space-y-4"
        >
          <h2 className="font-display text-base font-semibold text-white">User Profile</h2>
          <div>
            <label className="block text-xs text-slate-400 mb-1.5">Display Name</label>
            <input
              type="text"
              value={nameDraft}
              onChange={(e) => setNameDraft(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500"
          >
            Save Name
          </button>
        </form>

        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-5 space-y-4">
          <h2 className="font-display text-base font-semibold text-white">
            Language Defaults
          </h2>
          <div>
            <label className="block text-xs text-slate-400 mb-1.5">
              Default Spoken Language
            </label>
            <select
              value={settings.spokenLanguage}
              onChange={async (e) => {
                await onUpdateSettings({
                  spokenLanguage: e.target.value as SpokenLanguageCode,
                });
                triggerSaved();
              }}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
            >
              {SPOKEN_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.name} ({l.nativeName})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1.5">
              Default Sign Language
            </label>
            <select
              value={settings.signLanguage}
              onChange={async (e) => {
                await onUpdateSettings({
                  signLanguage: e.target.value as SignLanguageCode,
                });
                triggerSaved();
              }}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
            >
              {SIGN_LANGUAGE_LIST.map((m) => (
                <option key={m.code} value={m.code}>
                  {m.name} ({m.code})
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Accessibility & Playback Controls */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-5 space-y-4">
        <h2 className="font-display text-base font-semibold text-white">
          Accessibility & Playback
        </h2>

        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <div className="text-sm font-medium text-white">Default Sign Playback Speed</div>
            <div className="text-xs text-slate-400">
              Slow-motion pacing helps beginners follow hand trajectories clearly.
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            {([0.5, 0.75, 1, 1.25] as const).map((sp) => (
              <button
                key={sp}
                type="button"
                onClick={async () => {
                  await onUpdateSettings({ playbackSpeed: sp });
                  triggerSaved();
                }}
                className={`rounded-md px-3 py-1.5 font-mono text-xs tabular-nums ${
                  settings.playbackSpeed === sp
                    ? 'bg-blue-600 text-white'
                    : 'border border-slate-700 bg-slate-950 text-slate-300'
                }`}
              >
                {sp}x
              </button>
            ))}
          </div>
        </div>

        <label className="flex items-center justify-between gap-4 cursor-pointer">
          <div>
            <div className="text-sm font-medium text-white">High-Contrast Captions</div>
            <div className="text-xs text-slate-400">
              Increases caption backdrop contrast over the 3D signing viewport.
            </div>
          </div>
          <input
            type="checkbox"
            checked={settings.highContrastCaptions}
            onChange={async (e) => {
              await onUpdateSettings({ highContrastCaptions: e.target.checked });
              triggerSaved();
            }}
            className="h-4 w-4 accent-blue-600"
          />
        </label>

        <label className="flex items-center justify-between gap-4 cursor-pointer border-t border-slate-800 pt-4">
          <div>
            <div className="text-sm font-medium text-white">Show Gloss Overlay Badge</div>
            <div className="text-xs text-slate-400">
              Displays current gloss token and fingerspelling indicator on top of the 3D avatar.
            </div>
          </div>
          <input
            type="checkbox"
            checked={settings.showGlossOverlay}
            onChange={async (e) => {
              await onUpdateSettings({ showGlossOverlay: e.target.checked });
              triggerSaved();
            }}
            className="h-4 w-4 accent-blue-600"
          />
        </label>
      </div>

      {/* Platform Configuration & Reset */}
      <div className="flex flex-col gap-4 rounded-xl border border-slate-800 bg-slate-900/50 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1 text-xs">
          <div className="font-semibold text-white">Backend Integration & Dataset</div>
          <p className="text-slate-400">
            Gemini API server key:{' '}
            <span className={geminiConfigured ? 'text-emerald-400' : 'text-amber-300'}>
              {geminiConfigured
                ? 'Configured in server environment'
                : 'Missing — add GEMINI_API_KEY in AI Studio Settings > Secrets'}
            </span>
          </p>
          <p className="text-slate-400 tabular-nums">
            Verified sample pose dataset: {lexiconCount} signs across ISL, ASL, and BSL
          </p>
        </div>

        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700 whitespace-nowrap"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Sample Progress
        </button>
      </div>
    </div>
  );
};
