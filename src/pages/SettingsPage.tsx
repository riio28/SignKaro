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
          <h1 className="font-display text-2xl font-bold text-[#2D2522]">
            Settings & Preferences
          </h1>
          <p className="text-xs text-[#635955]">
            Configure your language defaults, captions, and persisted learning profile with Maya.
          </p>
        </div>
        {savedNotice && (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4A7C64]">
            <CheckCircle2 className="h-4 w-4" />
            Preferences saved
          </span>
        )}
      </div>

      {/* Featured Signing Character: Maya */}
      <div className="rounded-2xl border border-[#EBE2D5] bg-[#FFFDF9] p-5 space-y-3">
        <div>
          <h2 className="font-display text-base font-semibold text-[#2D2522]">
            Active 3D Signing Character
          </h2>
          <p className="text-xs text-[#635955]">
            Maya performs real-time sign translations across Translate, Live Call, and Learn modes.
          </p>
        </div>
        <BotSelectorBar
          activeBot={settings.activeBot}
          onSelectBot={async (_bot: BotCharacterId) => {
            await onUpdateSettings({ activeBot: 'maya' });
            triggerSaved();
          }}
        />
      </div>

      {/* Profile & Languages */}
      <div className="grid gap-5 md:grid-cols-2">
        <form
          onSubmit={handleSaveName}
          className="rounded-2xl border border-[#EBE2D5] bg-[#FFFDF9] p-5 space-y-4"
        >
          <h2 className="font-display text-base font-semibold text-[#2D2522]">User Profile</h2>
          <div>
            <label className="block text-xs text-[#635955] mb-1.5">Display Name</label>
            <input
              type="text"
              value={nameDraft}
              onChange={(e) => setNameDraft(e.target.value)}
              className="w-full rounded-xl border border-[#E6DACA] bg-[#FFFFFF] px-3 py-2 text-sm text-[#2D2522] focus:border-[#C79546] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl bg-[#2D2522] px-4 py-2 text-xs font-semibold text-[#FFFDF8] hover:bg-[#463A35]"
          >
            Save Name
          </button>
        </form>

        <div className="rounded-2xl border border-[#EBE2D5] bg-[#FFFDF9] p-5 space-y-4">
          <h2 className="font-display text-base font-semibold text-[#2D2522]">
            Language Defaults
          </h2>
          <div>
            <label className="block text-xs text-[#635955] mb-1.5">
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
              className="w-full rounded-xl border border-[#E6DACA] bg-[#FFFFFF] px-3 py-2 text-sm text-[#2D2522] focus:border-[#C79546] focus:outline-none"
            >
              {SPOKEN_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.name} ({l.nativeName})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs text-[#635955] mb-1.5">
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
              className="w-full rounded-xl border border-[#E6DACA] bg-[#FFFFFF] px-3 py-2 text-sm text-[#2D2522] focus:border-[#C79546] focus:outline-none"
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
      <div className="rounded-2xl border border-[#EBE2D5] bg-[#FFFDF9] p-5 space-y-4">
        <h2 className="font-display text-base font-semibold text-[#2D2522]">
          Accessibility & Playback
        </h2>

        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EFE7DA] pb-4">
          <div>
            <div className="text-sm font-medium text-[#2D2522]">
              Default Sign Playback Speed
            </div>
            <div className="text-xs text-[#635955]">
              Slow-motion pacing helps beginners follow Maya’s hand trajectories clearly.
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
                className={`rounded-lg px-3 py-1.5 font-mono text-xs tabular-nums ${
                  settings.playbackSpeed === sp
                    ? 'bg-gradient-to-r from-[#F6E2AA] to-[#F4D3DD] font-semibold text-[#2D2522]'
                    : 'border border-[#EBE2D5] bg-[#FCF9F2] text-[#635955]'
                }`}
              >
                {sp}x
              </button>
            ))}
          </div>
        </div>

        <label className="flex items-center justify-between gap-4 cursor-pointer">
          <div>
            <div className="text-sm font-medium text-[#2D2522]">High-Contrast Captions</div>
            <div className="text-xs text-[#635955]">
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
            className="h-4 w-4 accent-[#B88430]"
          />
        </label>

        <label className="flex items-center justify-between gap-4 cursor-pointer border-t border-[#EFE7DA] pt-4">
          <div>
            <div className="text-sm font-medium text-[#2D2522]">Show Gloss Overlay Badge</div>
            <div className="text-xs text-[#635955]">
              Displays current gloss token and fingerspelling indicator above Maya’s 3D stage.
            </div>
          </div>
          <input
            type="checkbox"
            checked={settings.showGlossOverlay}
            onChange={async (e) => {
              await onUpdateSettings({ showGlossOverlay: e.target.checked });
              triggerSaved();
            }}
            className="h-4 w-4 accent-[#B88430]"
          />
        </label>
      </div>

      {/* Platform Configuration & Reset */}
      <div className="flex flex-col gap-4 rounded-2xl border border-[#EBE2D5] bg-[#FFFDF9] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1 text-xs">
          <div className="font-semibold text-[#2D2522]">Backend Integration & Dataset</div>
          <p className="text-[#635955]">
            Gemini API server key:{' '}
            <span className={geminiConfigured ? 'font-medium text-[#4A7C64]' : 'font-medium text-[#9E6126]'}>
              {geminiConfigured
                ? 'Configured in server environment'
                : 'Missing — add GEMINI_API_KEY in AI Studio Settings > Secrets'}
            </span>
          </p>
          <p className="text-[#635955] tabular-nums">
            Verified sample pose dataset: {lexiconCount} signs across ISL, ASL, and BSL
          </p>
        </div>

        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-2 rounded-xl border border-[#EBD1DA] bg-[#FCF0F4] px-4 py-2 text-xs font-semibold text-[#8B475C] hover:bg-[#F8E2E9] whitespace-nowrap"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Sample Progress
        </button>
      </div>
    </div>
  );
};
