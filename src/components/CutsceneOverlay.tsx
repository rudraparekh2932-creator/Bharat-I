import { FastForward, Film, SkipForward } from 'lucide-react';
import { StoryHudState } from '../types/story';

interface CutsceneOverlayProps {
  cutscene: NonNullable<StoryHudState['cutscene']>;
  onAdvance: () => void;
  onSkip: () => void;
}

const CHARACTER_ACCENTS: Record<string, string> = {
  rony: '#e6b347',
  meera: '#38bdf8',
  kabir: '#fb923c',
  rathore: '#ef4444',
  nair: '#60a5fa',
};

export function CutsceneOverlay({ cutscene, onAdvance, onSkip }: CutsceneOverlayProps) {
  const accentColor = CHARACTER_ACCENTS[cutscene.characterId] ?? '#e6b347';
  const isLastFrame = cutscene.frameIndex + 1 >= cutscene.frameTotal;

  return (
    <div className="pointer-events-none fixed inset-0 z-30 flex flex-col justify-between">
      {/* Top Cinematic Letterbox Bar */}
      <div className="pointer-events-auto flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-black/92 px-4 py-3.5 sm:px-8 sm:py-4">
        <div className="flex items-center gap-3">
          <Film className="h-4 w-4 shrink-0 text-[#e6b347]" />
          <div>
            <div className="text-[10px] sm:text-[11px] font-bold tracking-[0.22em] text-[#e6b347] uppercase">
              {cutscene.slateTitle}
            </div>
            <div className="text-xs sm:text-sm font-semibold text-[#d7d0c3]">
              Mumbai · {cutscene.locationLabel}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="tabular-nums text-[11px] font-bold tracking-widest text-[#9ea6b2] uppercase">
            Scene {cutscene.frameIndex + 1} / {cutscene.frameTotal}
          </span>
          <button
            type="button"
            onClick={onSkip}
            className="flex min-h-[36px] items-center gap-1.5 rounded border border-white/20 bg-[#171b22] px-3 py-1.5 text-[11px] font-bold tracking-wider text-[#e9e3d5] uppercase hover:border-[#e6b347] hover:bg-[#232934] cursor-pointer"
          >
            <FastForward className="h-3.5 w-3.5 text-[#e6b347]" />
            <span>Skip [Esc]</span>
          </button>
        </div>
      </div>

      {/* Bottom Cinematic Letterbox & Subtitle Box */}
      <div className="pointer-events-auto border-t border-white/10 bg-black/94 px-4 py-4 sm:px-8 sm:py-6">
        <div className="mx-auto flex max-w-4xl flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-baseline gap-2.5">
              <span
                className="text-xs sm:text-sm font-black tracking-widest uppercase"
                style={{ color: accentColor }}
              >
                {cutscene.speaker}
              </span>
              <span className="text-[10px] sm:text-[11px] font-semibold tracking-wider text-[#9ea6b2] uppercase">
                {cutscene.role}
              </span>
            </div>
            <p className="text-sm sm:text-base font-medium leading-relaxed text-[#f4f0e6]">
              “{cutscene.line}”
            </p>
          </div>

          <div className="flex shrink-0 items-center justify-end gap-2 pt-1 sm:pt-0">
            <button
              type="button"
              onClick={onAdvance}
              className="flex min-h-[42px] items-center gap-2 rounded bg-[#e6b347] px-5 py-2 text-xs font-black tracking-widest text-[#111317] uppercase hover:bg-[#f2c65e] cursor-pointer whitespace-nowrap"
            >
              <span>
                {isLastFrame
                  ? cutscene.isOutro
                    ? 'Complete Chapter'
                    : 'Begin Mission'
                  : 'Next [Space]'}
              </span>
              <SkipForward className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
