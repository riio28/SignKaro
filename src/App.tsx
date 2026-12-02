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
import { AnimatePresence, motion } from 'motion/react';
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
import { PRIMARY_BOT } from './signLanguages/characters';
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
    activeBot: 'maya',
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
  const [lexiconCount, setLexiconCount] = useState<number>(121);

  const refreshState = useCallback(async () => {
    try {
      const state = await fetchAppState();
      setAppState({
        ...state,
        settings: { ...state.settings, activeBot: 'maya' },
      });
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
      settings: { ...prev.settings, ...patch, activeBot: 'maya' },
    }));
    try {
      const updated = await updateAppSettings({ ...patch, activeBot: 'maya' });
      setAppState(updated);
    } catch {
      // Optimistic state remains until retry
    }
  };

  const handleSelectBot = (_bot: BotCharacterId) => {
    handleUpdateSettings({ activeBot: 'maya' });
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
        activeBot="maya"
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

  const maya = PRIMARY_BOT;

  return (
    <div className="min-h-screen text-[#2D2522] lg:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:justify-between border-r border-[#EBE2D5] bg-[#FFFDF8]/90 backdrop-blur-md p-4">
        <div className="space-y-6">
          <div className="flex items-center justify-between px-2 pt-1">
            <button
              type="button"
              onClick={() => navigate('landing')}
              className="font-display text-lg font-bold tracking-tight text-[#2D2522] whitespace-nowrap hover:text-[#8E5F1B]"
            >
              SignBridge AI
            </button>
          </div>

          <nav className="space-y-1.5" aria-label="Primary Workspace Navigation">
            {navItems.map((item) => {
              const active = route === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium whitespace-nowrap ${
                    active
                      ? 'border border-[#EAD4AE] bg-gradient-to-r from-[#FDF3D7] to-[#FCEBF0] text-[#2D2522] shadow-xs'
                      : 'border border-transparent text-[#635955] hover:bg-[#FAF4E8] hover:text-[#2D2522]'
                  }`}
                >
                  <span className={active ? 'text-[#9A6826]' : 'text-[#8B7F79]'}>
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Featured Maya Interpreter Card */}
          <div className="rounded-2xl border border-[#EBE0CE] bg-gradient-to-br from-[#FDF6E2] via-[#FFFDF9] to-[#FCF0F4] p-3.5">
            <div className="text-[11px] font-medium text-[#8B7F79]">Signing Character</div>
            <div className="mt-2.5 flex items-center gap-3">
              <img
                src={maya.portraitUrl}
                alt={maya.name}
                referrerPolicy="no-referrer"
                className="h-11 w-11 rounded-xl border border-[#EAD9B9] object-cover object-top"
              />
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold text-[#2D2522]">
                  {maya.name}
                </div>
                <div className="truncate text-[11px] font-medium text-[#9A6826]">
                  {appState.settings.signLanguage} · {maya.title}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate('translate')}
              className="mt-3 w-full rounded-xl border border-[#E8D8BE] bg-[#FFFDF8] py-1.5 text-[11px] font-semibold text-[#4B3A2C] hover:bg-[#FDF4DC]"
            >
              Open 3D Studio
            </button>
          </div>
        </div>

        <div className="space-y-2 border-t border-[#EBE2D5] pt-4 text-xs">
          <button
            type="button"
            onClick={() => navigate('landing')}
            className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-[#635955] hover:bg-[#FAF4E8] hover:text-[#2D2522]"
          >
            <Home className="h-4 w-4" />
            <span>Landing Overview</span>
          </button>
        </div>
      </aside>

      {/* Mobile Top Bar */}
      <div className="flex items-center justify-between border-b border-[#EBE2D5] bg-[#FFFDF8]/92 backdrop-blur-md px-4 py-3 lg:hidden">
        <button
          type="button"
          onClick={() => navigate('landing')}
          className="font-display text-base font-bold text-[#2D2522]"
        >
          SignBridge AI
        </button>
        <button
          type="button"
          onClick={() => setMobileNavOpen((o) => !o)}
          aria-label="Toggle workspace menu"
          className="rounded-xl border border-[#E7DCCB] bg-[#FAF4E8] p-2 text-[#2D2522]"
        >
          {mobileNavOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="border-b border-[#EBE2D5] bg-[#FFFDF8] p-3 lg:hidden">
          <div className="grid grid-cols-2 gap-2">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium ${
                  route === item.id
                    ? 'border border-[#EAD4AE] bg-gradient-to-r from-[#FDF3D7] to-[#FCEBF0] text-[#2D2522]'
                    : 'border border-[#EBE2D5] bg-[#FCF9F2] text-[#635955]'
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
        <header className="flex items-center justify-between gap-4 border-b border-[#EBE2D5] bg-[#FFFDF8]/80 px-6 py-3.5 backdrop-blur-md">
          <div className="flex items-center gap-2 text-xs text-[#8B7F79]">
            <span>Workspace</span>
            <span aria-hidden="true">/</span>
            <span className="font-semibold capitalize text-[#2D2522]">
              {route === 'call' ? 'Live Call' : route}
            </span>
          </div>

          <div className="flex items-center gap-4 text-xs text-[#756A64]">
            {!geminiConfigured && (
              <span className="text-[#9E6126]">
                Set GEMINI_API_KEY in Settings &gt; Secrets to enable AI translation
              </span>
            )}
            <span className="hidden sm:inline font-medium">
              {appState.settings.signLanguage} · {maya.name}
            </span>
          </div>
        </header>

        <main className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={route}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            >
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
                  activeBot="maya"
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
                  activeBot="maya"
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
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
