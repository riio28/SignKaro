import React, { useState } from 'react';
import { Loader2, Send, Sparkles } from 'lucide-react';
import { askAssistant } from '../services/translationEngine';
import { PRIMARY_BOT } from '../signLanguages/characters';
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
  const maya = PRIMARY_BOT;
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: `Hi! I'm Maya's Sign Coach. Ask how to shape a sign, why a word uses fingerspelling, or tap a quick guide below.`,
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
    <div className="flex h-full flex-col rounded-2xl border border-[#EBE2D5] bg-[#FFFDF9]/95 shadow-xs">
      <div className="flex items-center justify-between border-b border-[#EFE7DA] px-4 py-3.5">
        <div className="flex items-center gap-2.5">
          <img
            src={maya.portraitUrl}
            alt={maya.name}
            referrerPolicy="no-referrer"
            className="h-9 w-9 rounded-xl border border-[#EAD8B6] object-cover object-top"
          />
          <div>
            <h3 className="text-sm font-semibold text-[#2D2522]">Maya Sign Coach</h3>
            <p className="text-xs text-[#8B7F79]">
              {signLanguage} guide & grammar tips
            </p>
          </div>
        </div>
        <Sparkles className="h-4 w-4 text-[#B68232]" aria-hidden="true" />
      </div>

      {/* Quick Actions */}
      <div className="flex flex-wrap gap-1.5 border-b border-[#EFE7DA] bg-[#FDF8EC]/60 px-3 py-2.5">
        {quickActions.map((qa) => (
          <button
            key={qa.label}
            type="button"
            onClick={qa.onClick}
            className="whitespace-nowrap rounded-xl border border-[#EAE0CE] bg-[#FFFDF8] px-2.5 py-1.5 text-xs font-medium text-[#524640] hover:border-[#DFC697] hover:bg-[#FDF4DC] hover:text-[#2D2522]"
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
              className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                msg.role === 'user'
                  ? 'bg-[#2D2522] text-[#FFFDF8]'
                  : 'border border-[#EDE3D5] bg-gradient-to-br from-[#FDF7E7] to-[#FDF1F4] text-[#2D2522]'
              }`}
            >
              {msg.text}
            </div>
            {msg.suggestedPhrase && onUseSuggestedPhrase && (
              <button
                type="button"
                onClick={() => onUseSuggestedPhrase(msg.suggestedPhrase!)}
                className="mt-1.5 rounded-xl border border-[#E9CED7] bg-[#FDF0F4] px-2.5 py-1 text-[11px] font-medium text-[#8B475C] hover:bg-[#F9E1E8]"
              >
                Try phrase: “{msg.suggestedPhrase}”
              </button>
            )}
          </div>
        ))}
        {loading && (
          <div className="flex items-center gap-2 text-xs text-[#7A6F69]">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#B68232]" />
            <span>Maya is reviewing sign grammar...</span>
          </div>
        )}
        {error && (
          <div className="rounded-xl border border-[#EBC0CB] bg-[#FDF0F3] px-3 py-2 text-xs text-[#8D3B50]">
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
        className="flex items-center gap-2 border-t border-[#EFE7DA] p-3"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about a sign, grammar, or phrase..."
          className="flex-1 rounded-xl border border-[#E6DACA] bg-[#FFFFFF] px-3 py-2 text-xs text-[#2D2522] placeholder-[#A3968E] focus:border-[#C79546] focus:outline-none"
        />
        <button
          type="submit"
          disabled={!input.trim() || loading}
          aria-label="Send message to Maya Sign Coach"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#2D2522] text-[#FFFDF8] hover:bg-[#463A35] disabled:opacity-40"
        >
          <Send className="h-3.5 w-3.5" />
        </button>
      </form>
    </div>
  );
};
