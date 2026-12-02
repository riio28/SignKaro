import React from 'react';
import { BOT_CHARACTER_LIST } from '../signLanguages/characters';
import { BotCharacterId } from '../signLanguages/types';

interface BotSelectorBarProps {
  activeBot: BotCharacterId;
  onSelectBot: (botId: BotCharacterId) => void;
  compact?: boolean;
}

export const BotSelectorBar: React.FC<BotSelectorBarProps> = ({
  activeBot,
  onSelectBot,
  compact = false,
}) => {
  return (
    <div className="w-full">
      <div className="mb-2.5 flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-200">
          Choose Signing Character / Bot
        </span>
        <span className="text-xs text-slate-400">
          Switches active 3D translator immediately
        </span>
      </div>

      <div
        className={`grid gap-2.5 ${
          compact ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-2 lg:grid-cols-4'
        }`}
        role="radiogroup"
        aria-label="Choose signing bot or character"
      >
        {BOT_CHARACTER_LIST.map((bot) => {
          const isSelected = bot.id === activeBot;
          return (
            <button
              key={bot.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => onSelectBot(bot.id)}
              className={`group flex items-center gap-3 rounded-xl border p-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 ${
                isSelected
                  ? 'border-blue-500 bg-blue-950/50 text-white'
                  : 'border-slate-800 bg-slate-900/60 text-slate-300 hover:border-slate-700 hover:bg-slate-900'
              }`}
            >
              <div className="relative h-13 w-13 shrink-0 overflow-hidden rounded-lg border border-slate-700/80 bg-slate-950">
                <img
                  src={bot.portraitUrl}
                  alt={bot.name}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-top"
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="truncate text-sm font-semibold text-white">
                    {bot.name}
                  </span>
                  {isSelected && (
                    <span className="text-[11px] font-medium text-blue-400 shrink-0">
                      Active
                    </span>
                  )}
                </div>
                <p className="truncate text-xs text-slate-400">{bot.title}</p>
                <p className="truncate text-[11px] text-slate-500">{bot.signingCadence}</p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
