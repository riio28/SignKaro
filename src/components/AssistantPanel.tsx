import React, { useState } from 'react';
import { Bot, Send, Sparkles, Loader2 } from 'lucide-react';
import { askAssistant } from '../services/translationEngine';
import { BOT_CHARACTERS } from '../signLanguages/characters';
import { BotCharacterId, SignLanguageCode } from '../signLanguages/types';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  suggestedPhrase?: string;
}

interface AssistantPanelProps {
  signLanguage: SignLanguageCode;
  activeBot: BotCharacterId;
  context?: {
    originalText?: string;
    englishPivot?: string;
    glossSequence?: string[];
    fingerspelledTokens?: string[];
    currentLessonWord?: string;
  };
  onTriggerSlowMotion?: () => void;
  onTriggerFingerspelling?: () => void;
  onSwitchLanguage?: () => void;
  onUseSuggestedPhrase?: (phrase: string) => void;
}

export const AssistantPanel: React.FC<AssistantPanelProps> = ({
  signLanguage,
  activeBot,
  context,
  onTriggerSlowMotion,
  onTriggerFingerspelling,
  onSwitchLanguage,
  onUseSuggestedPhrase,
}) => {
  const bot = BOT_CHARACTERS[activeBot] ?? BOT_CHARACTERS.kai;
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: `Hi! I'm the SignBridge AI Coach working with ${bot.name}. Ask me how to perform a sign, why a word used fingerspelling, or try a quick action below.`,
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sendPrompt = async (promptText: string) => {
    const clean = promptText.trim();
    if (!clean || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: clean,
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setError(null);
    setLoading(true);

    try {
      const res = await askAssistant({
        message: clean,
        signLanguage,
        activeBot,
        context,
        history: nextHistory.map((m) => ({ role: m.role, text: m.text })),
      });

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: res.reply,
          suggestedPhrase: res.suggestedPhrase,
        },
      ]);

      if (res.suggestedAction === 'slow_motion' && onTriggerSlowMotion) {
        onTriggerSlowMotion();
      } else if (res.suggestedAction === 'fingerspell' && onTriggerFingerspelling) {
        onTriggerFingerspelling();
      } else if (res.suggestedAction === 'switch_language' && onSwitchLanguage) {
        onSwitchLanguage();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Assistant request failed.');
    } finally {
      setLoading(false);
    }
  };

  const quickActions = [
    {
      label: 'Repeat slowly',
      onClick: () => {
        onTriggerSlowMotion?.();
        sendPrompt('Repeat the current translation slowly and highlight key hand transitions.');
      },
    },
    {
      label: 'Explain this sign',
      onClick: () =>
        sendPrompt(
          context?.glossSequence?.length
            ? `Explain the signs in "${context.glossSequence.join(' ')}" and their non-manual cues.`
            : context?.currentLessonWord
            ? `Explain how to perform the ${signLanguage} sign for "${context.currentLessonWord}" step by step.`
            : `Explain how ${signLanguage} structures sentences differently from English.`
        ),
    },
    {
      label: 'Show fingerspelling',
      onClick: () => {
        onTriggerFingerspelling?.();
        sendPrompt(
          context?.fingerspelledTokens?.length
            ? `Why did "${context.fingerspelledTokens.join(', ')}" require fingerspelling?`
            : `When should I use ${signLanguage} fingerspelling instead of a full sign?`
        );
      },
    },
    {
      label: 'Try another language',
      onClick: () => {
        onSwitchLanguage?.();
        sendPrompt(
          `I switched sign language or want to compare ${signLanguage} with ISL/ASL/BSL. How do they differ?`
        );
      },
    },
  ];

  return (
    <div className="flex h-full flex-col rounded-xl border border-slate-800 bg-slate-950/80">
      <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600/20 text-blue-400">
            <Bot className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-white">AI Sign Coach</h3>
            <p className="text-xs text-slate-400">
              Paired with {bot.name} · {signLanguage}
            </p>
          </div>
        </div>
        <Sparkles className="h-4 w-4 text-indigo-400" aria-hidden="true" />
      </div>

      {/* Quick Actions */}
      <div className="flex flex-wrap gap-1.5 border-b border-slate-800/80 px-3 py-2.5">
        {quickActions.map((qa) => (
          <button
            key={qa.label}
            type="button"
            onClick={qa.onClick}
            className="whitespace-nowrap rounded-lg border border-slate-700/80 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-blue-500/60 hover:bg-slate-800 hover:text-white"
          >
            {qa.label}
          </button>
        ))}
      </div>

      {/* Messages */}
      <div className="flex-1 space-y-3 overflow-y-auto p-3.5 max-h-[300px]">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${
              msg.role === 'user' ? 'items-end' : 'items-start'
            }`}
          >
            <div
              className={`max-w-[90%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed ${
                msg.role === 'user'
                  ? 'bg-blue-600 text-white'
                  : 'border border-slate-800 bg-slate-900 text-slate-200'
              }`}
            >
              {msg.text}
            </div>
            {msg.suggestedPhrase && onUseSuggestedPhrase && (
              <button
                type="button"
                onClick={() => onUseSuggestedPhrase(msg.suggestedPhrase!)}
                className="mt-1.5 rounded-md border border-indigo-500/40 bg-indigo-950/50 px-2.5 py-1 text-[11px] font-medium text-indigo-300 hover:bg-indigo-900/60"
              >
                Try phrase: “{msg.suggestedPhrase}”
              </button>
            )}
          </div>
        ))}
        {loading && (
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-400" />
            <span>Analyzing sign grammar...</span>
          </div>
        )}
        {error && (
          <div className="rounded-lg border border-rose-500/30 bg-rose-950/40 px-3 py-2 text-xs text-rose-200">
            {error}
          </div>
        )}
      </div>

      {/* Prompt Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendPrompt(input);
        }}
        className="flex items-center gap-2 border-t border-slate-800 p-3"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about a sign, grammar, or alternative phrase..."
          className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
        />
        <button
          type="submit"
          disabled={!input.trim() || loading}
          aria-label="Send message to AI Sign Coach"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white transition-colors hover:bg-blue-500 disabled:opacity-40"
        >
          <Send className="h-3.5 w-3.5" />
        </button>
      </form>
    </div>
  );
};
