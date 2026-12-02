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
        <header className="flex items-center justify-between gap-4 border-b border-[#EAE4F1] bg-white/85 px-6 py-3.5 backdrop-blur">
          <div className="flex items-center gap-2 text-xs text-[#93889F]">
            <span>Workspace</span>
            <span aria-hidden="true">/</span>
            <span className="font-semibold capitalize text-[#51416F]">
              {route === 'call' ? 'Live Call' : route}
            </span>
          </div>

          <div className="flex items-center gap-4 text-xs text-[#887D96]">
            {!geminiConfigured && (
              <span className="text-[#A56A2A]">
                Set GEMINI_API_KEY in Settings &gt; Secrets to enable AI translation
              </span>
            )}
            <span className="hidden sm:inline">
              {appState.settings.signLanguage} · {currentBot.name}
            </span>
          </div>
        </header>

        <main className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8">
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
      <PixieCompanion />
    </div>
  );
}
