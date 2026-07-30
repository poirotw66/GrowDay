import React, { memo } from 'react';
import { Sparkles, ArrowRight } from 'lucide-react';
import Celebration from './Celebration';

interface Props {
  /** Emoji of the form the pet is leaving behind. */
  fromEmoji: string;
  /** Emoji of the form it just reached. */
  toEmoji: string;
  /** Name of the new stage, e.g. 幼年期. */
  stageLabel: string;
  petName: string;
  accent?: string;
  onClose: () => void;
}

/**
 * Full-screen flourish for the rarest, best moment in the loop: the pet
 * evolving. Dismisses on any click and auto-closes from the caller.
 */
const EvolutionOverlay: React.FC<Props> = memo(function EvolutionOverlay({
  fromEmoji,
  toEmoji,
  stageLabel,
  petName,
  accent,
  onClose,
}) {
  return (
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center p-6 bg-slate-900/70 backdrop-blur-md animate-in fade-in cursor-pointer"
      onClick={onClose}
      role="dialog"
      aria-live="polite"
      aria-label={`${petName} 進化到 ${stageLabel}`}
    >
      <Celebration accent={accent} intensity="milestone" />

      <div className="relative text-center animate-in zoom-in-95 fade-in">
        <p className="inline-flex items-center gap-2 mb-6 px-4 py-1.5 rounded-full bg-white/15 text-amber-200 text-sm font-bold tracking-[0.2em] uppercase">
          <Sparkles size={16} fill="currentColor" />
          Evolution
        </p>

        <div className="flex items-center justify-center gap-4 md:gap-8 mb-8">
          <span className="text-[5rem] md:text-[7rem] leading-none opacity-40 grayscale select-none">
            {fromEmoji}
          </span>
          <ArrowRight className="text-white/50 shrink-0" size={36} />
          <span className="text-[7rem] md:text-[10rem] leading-none select-none animate-float drop-shadow-2xl">
            {toEmoji}
          </span>
        </div>

        <h2 className="font-heading text-4xl md:text-5xl font-bold text-white mb-3">
          進化成 {stageLabel}！
        </h2>
        <p className="text-lg text-white/70 mb-1">你的堅持讓「{petName}」成長了</p>
        <p className="text-sm text-white/40 mt-8">點擊任意處繼續</p>
      </div>
    </div>
  );
});

export default EvolutionOverlay;
