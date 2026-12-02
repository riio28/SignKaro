import React from 'react';
import { PRIMARY_BOT } from '../signLanguages/characters';
import { BotCharacterId } from '../signLanguages/types';

interface BotSelectorBarProps {
  activeBot: BotCharacterId;
  onSelectBot: (botId: BotCharacterId) => void;
  compact?: boolean;
}

export const BotSelectorBar: React.FC<BotSelectorBarProps> = ({
  onSelectBot,
  compact = false,
}) => {
  const maya = PRIMARY_BOT;

  return (
    <div
      className={`flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between ${
        compact ? '' : 'py-1'
      }`}
    >
      <div className="flex items-center gap-3.5">
        <div className="h-14 w-14 shrink-0 overflow-hidden rounded-2xl border border-[#EAD9B7] bg-[#FDF5DC] shadow-sm">
          <img
            src={maya.portraitUrl}
            alt={`${maya.name} — ${maya.title}`}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-top"
          />
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-display text-base font-semibold text-[#2D2522]">
              {maya.name}
            </span>
            <span className="text-xs text-[#8B7F79]">·</span>
            <span className="text-xs font-medium text-[#9A6826]">{maya.title}</span>
          </div>
          <p className="mt-0.5 text-xs leading-relaxed text-[#635955]">{maya.description}</p>
        </div>
      </div>

      <button
        type="button"
        onClick={() => onSelectBot('maya')}
        className="shrink-0 self-start rounded-xl border border-[#EAD4BA] bg-gradient-to-r from-[#FDF4DA] to-[#FCEBF0] px-3.5 py-2 text-xs font-semibold text-[#4B3A2C] hover:from-[#F9EAC1] hover:to-[#F7DCE4] sm:self-center whitespace-nowrap"
      >
        Active 3D Interpreter
      </button>
    </div>
  );
};
