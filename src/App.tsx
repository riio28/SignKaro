import React, { useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  Home,
  Languages,
  LayoutDashboard,
  Menu,
  Settings,
  Video,
  X,
} from 'lucide-react';
import { DashboardPage } from './pages/DashboardPage';
import { AppRoute, LandingPage } from './pages/LandingPage';
import { LearnPage } from './pages/LearnPage';
import { LiveCallPage } from './pages/LiveCallPage';
import { SettingsPage } from './pages/SettingsPage';
import { TranslatePage } from './pages/TranslatePage';
import {
  fetchAppState,
  fetchHealth,
  updateAppSettings,
} from './services/translationEngine';
import { BOT_CHARACTERS } from './signLanguages/characters';
import {
  BotCharacterId,
  SignLanguageCode,
  SpokenLanguageCode,
  UserAppState,
  UserSettings,
} from './signLanguages/types';

const FALLBACK_STATE: UserAppState = {
  settings: {
    displayName: 'Alex Rivera',
    spokenLanguage: 'auto',
    signLanguage: 'ASL',
    activeBot: 'kai',
    playbackSpeed: 1,
    highContrastCaptions: true,
    showGlossOverlay: true,
  },
  completedLessonIds: [],
  practiceScores: {},
  favoriteSignIds: [],
  dailyStreak: 1,
  recentTranslations: [],
  recentActivity: [],
};

export default function App() {
  const [route, setRoute] = useState<AppRoute>('landing');
  const [inviteRoomId, setInviteRoomId] = useState<string | null>(null);
  const [prefillPhrase, setPrefillPhrase] = useState<string | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [appState, setAppState] = useState<UserAppState>(FALLBACK_STATE);
  const [geminiConfigured, setGeminiConfigured] = useState<boolean>(true);
  const [lexiconCount, setLexiconCount] = useState<number>(108);

  const refreshState = useCallback(async () => {
    try {
      const state = await fetchAppState();
      setAppState(state);
    } catch {
      // Keep current state if transient fetch fails
    }
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const modeParam = params.get('mode');
    const roomParam = params.get('room');
    if (modeParam === 'call') {
      setRoute('call');
      if (roomParam) setInviteRoomId(roomParam.toUpperCase());
    } else if (
      modeParam &&
      ['dashboard', 'translate', 'learn', 'settings'].includes(modeParam)
    ) {
      setRoute(modeParam as AppRoute);
    }

    refreshState();
    fetchHealth()
      .then((h) => {
        setGeminiConfigured(h.geminiConfigured);
        setLexiconCount(h.lexiconCount);
      })
      .catch(() => {});
  }, [refreshState]);

  const handleUpdateSettings = async (patch: Partial<UserSettings>) => {
    setAppState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
    try {
      const updated = await updateAppSettings(patch);
      setAppState(updated);
    } catch {
      // Optimistic state remains until retry
    }
  };

  const handleSelectBot = (bot: BotCharacterId) => {
    handleUpdateSettings({ activeBot: bot });
  };

  const handleChangeSignLanguage = (lang: SignLanguageCode) => {
    handleUpdateSettings({ signLanguage: lang });
  };

  const handleChangeSpokenLanguage = (lang: SpokenLanguageCode) => {
    handleUpdateSettings({ spokenLanguage: lang });
  };

  const navigate = (nextRoute: AppRoute) => {
    setRoute(nextRoute);
    setMobileNavOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (route === 'landing') {
    return (
      <LandingPage
        activeBot={appState.settings.activeBot}
        onSelectBot={handleSelectBot}
        onNavigate={navigate}
      />
    );
  }

  const navItems: { id: AppRoute; label: string; icon: React.ReactNode }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
    { id: 'translate', label: 'Translate', icon: <Languages className="h-4 w-4" /> },
    { id: 'call', label: 'Live Call', icon: <Video className="h-4 w-4" /> },
    { id: 'learn', label: 'Learn Signs', icon: <BookOpen className="h-4 w-4" /> },
    { id: 'settings', label: 'Settings', icon: <Settings className="h-4 w-4" /> },
  ];

  const currentBot = BOT_CHARACTERS[appState.settings.activeBot] ?? BOT_CHARACTERS.kai;

  return (
    <div className="min-h-screen bg-[#070B18] text-slate-100 lg:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:justify-between border-r border-slate-800/90 bg-[#080D1D] p-4">
        <div className="space-y-6">
          <div className="flex items-center justify-between px-2 pt-1">
            <button
              type="button"
              onClick={() => navigate('landing')}
              className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap"
            >
              SignBridge AI
            </button>
          </div>

          <nav className="space-y-1" aria-label="Primary Workspace Navigation">
            {navItems.map((item) => {
              const active = route === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-blue-600/20 text-blue-300 border border-blue-500/40'
                      : 'text-slate-400 hover:bg-slate-900 hover:text-white border border-transparent'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Active Signing Character Quick Card */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-3">
            <div className="text-[11px] text-slate-400">Active Signing Bot</div>
            <div className="mt-2 flex items-center gap-2.5">
              <img
                src={currentBot.portraitUrl}
                alt={currentBot.name}
                referrerPolicy="no-referrer"
                className="h-10 w-10 rounded-lg object-cover object-top border border-slate-700"
              />
              <div className="min-w-0">
                <div className="truncate text-xs font-semibold text-white">
                  {currentBot.name}
                </div>
                <div className="truncate text-[11px] text-blue-400">
                  {appState.settings.signLanguage} Interpreter
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate('settings')}
              className="mt-2.5 w-full rounded-md border border-slate-700 bg-slate-950 py-1.5 text-[11px] font-medium text-slate-300 hover:text-white"
            >
              Switch Bot / Defaults
            </button>
          </div>
        </div>

        <div className="space-y-2 border-t border-slate-800 pt-4 text-xs">
          <button
            type="button"
            onClick={() => navigate('landing')}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-slate-400 hover:bg-slate-900 hover:text-white"
          >
            <Home className="h-4 w-4" />
            <span>Landing Overview</span>
          </button>
        </div>
      </aside>

      {/* Mobile Top Bar */}
      <div className="flex items-center justify-between border-b border-slate-800 bg-[#080D1D] px-4 py-3 lg:hidden">
        <button
          type="button"
          onClick={() => navigate('landing')}
          className="font-display text-base font-bold text-white"
        >
          SignBridge AI
        </button>
        <button
          type="button"
          onClick={() => setMobileNavOpen((o) => !o)}
          aria-label="Toggle workspace menu"
          className="rounded-lg border border-slate-700 p-2 text-slate-200"
        >
          {mobileNavOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="border-b border-slate-800 bg-[#080D1D] p-3 lg:hidden">
          <div className="grid grid-cols-2 gap-2">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium ${
                  route === item.id
                    ? 'bg-blue-600 text-white'
                    : 'border border-slate-800 bg-slate-900 text-slate-300'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0">
        {/* Workspace Context Bar */}
        <header className="flex items-center justify-between gap-4 border-b border-slate-800/80 bg-[#070B18] px-6 py-3.5">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span>Workspace</span>
            <span aria-hidden="true">/</span>
            <span className="font-semibold capitalize text-white">
              {route === 'call' ? 'Live Call' : route}
            </span>
          </div>

          <div className="flex items-center gap-4 text-xs text-slate-400">
            {!geminiConfigured && (
              <span className="text-amber-300">
                Set GEMINI_API_KEY in Settings &gt; Secrets to enable AI translation
              </span>
            )}
            <span className="hidden sm:inline">
              {appState.settings.signLanguage} · {currentBot.name}
            </span>
          </div>
        </header>

        <main className="mx-auto max-w-7xl p-4 sm:p-6">
          {route === 'dashboard' && (
            <DashboardPage
              appState={appState}
              onSelectBot={handleSelectBot}
              onNavigate={navigate}
              onQuickTranslate={(phrase) => {
                setPrefillPhrase(phrase);
                navigate('translate');
              }}
            />
          )}

          {route === 'translate' && (
            <TranslatePage
              spokenLanguage={appState.settings.spokenLanguage}
              signLanguage={appState.settings.signLanguage}
              activeBot={appState.settings.activeBot}
              defaultSpeed={appState.settings.playbackSpeed}
              highContrastCaptions={appState.settings.highContrastCaptions}
              showGlossOverlay={appState.settings.showGlossOverlay}
              prefillPhrase={prefillPhrase}
              onClearPrefill={() => setPrefillPhrase(null)}
              onChangeSpokenLanguage={handleChangeSpokenLanguage}
              onChangeSignLanguage={handleChangeSignLanguage}
              onSelectBot={handleSelectBot}
              onTranslationComplete={refreshState}
            />
          )}

          {route === 'call' && (
            <LiveCallPage
              displayName={appState.settings.displayName}
              spokenLanguage={appState.settings.spokenLanguage}
              signLanguage={appState.settings.signLanguage}
              activeBot={appState.settings.activeBot}
              highContrastCaptions={appState.settings.highContrastCaptions}
              showGlossOverlay={appState.settings.showGlossOverlay}
              initialRoomId={inviteRoomId}
              onChangeSignLanguage={handleChangeSignLanguage}
              onSelectBot={handleSelectBot}
            />
          )}

          {route === 'learn' && (
            <LearnPage
              appState={appState}
              onChangeSignLanguage={handleChangeSignLanguage}
              onSelectBot={handleSelectBot}
              onStateUpdated={setAppState}
            />
          )}

          {route === 'settings' && (
            <SettingsPage
              appState={appState}
              geminiConfigured={geminiConfigured}
              lexiconCount={lexiconCount}
              onUpdateSettings={handleUpdateSettings}
              onStateReset={setAppState}
            />
          )}
        </main>
      </div>
    </div>
  );
}
