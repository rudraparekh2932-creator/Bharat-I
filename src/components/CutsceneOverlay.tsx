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
  aarav: '#f59e0b',
  kavya: '#38bdf8',
  jk_modi: '#ef4444',
  nikhil: '#34d399',
  ananya: '#38bdf8',
  matt_thomas: '#ef4444',
  arjun: '#2dd4bf',
  meenu: '#38bdf8',
  pk_nair: '#ef4444',
  karthik: '#60a5fa',
  divya: '#38bdf8',
  suri_reddy: '#ef4444',
  kabir_verma: '#fbbf24',
  rhea: '#38bdf8',
  dk_bansal: '#ef4444',
};

export function CutsceneOverlay({ cutscene, onAdvance, onSkip }: CutsceneOverlayProps) {
  const accentColor = CHARACTER_ACCENTS[cutscene.characterId] ?? '#e6b347';
  const isLastFrame = cutscene.frameIndex + 1 >= cutscene.frameTotal;

  return (
    <div className="pointer-events-none fixed inset-0 z-30 flex flex-col justify-between">
      {/* Top Cinematic Letterbox Bar */}
      <div className="pointer-events-auto flex flex-wrap items-center justify-between gap-2.5 border-b border-white/10 bg-black/92 pt-[max(0.75rem,env(safe-area-inset-top))] pr-[max(1rem,env(safe-area-inset-right))] pb-3 pl-[max(1rem,env(safe-area-inset-left))] sm:px-8 sm:py-4">
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          <Film className="h-4 w-4 shrink-0 text-[#e6b347]" />
          <div className="min-w-0">
            <div className="truncate text-[10px] sm:text-[11px] font-bold tracking-[0.2em] text-[#e6b347] uppercase">
              {cutscene.slateTitle}
            </div>
            <div className="truncate text-xs sm:text-sm font-semibold text-[#d7d0c3]">
              {cutscene.cityLabel} · {cutscene.locationLabel}
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2.5 sm:gap-3">
          <span className="tabular-nums text-[11px] font-bold tracking-widest text-[#9ea6b2] uppercase">
            {cutscene.frameIndex + 1}/{cutscene.frameTotal}
          </span>
          <button
            type="button"
            onClick={onSkip}
            className="flex min-h-[44px] items-center gap-1.5 rounded border border-white/20 bg-[#171b22] px-3.5 py-2 text-[11px] font-bold tracking-wider text-[#e9e3d5] uppercase hover:border-[#e6b347] hover:bg-[#232934] cursor-pointer"
          >
            <FastForward className="h-3.5 w-3.5 text-[#e6b347]" />
            <span>Skip</span>
          </button>
        </div>
      </div>

      {/* Bottom Cinematic Letterbox & Subtitle Box */}
      <div className="pointer-events-auto border-t border-white/10 bg-black/94 pt-3.5 pr-[max(1rem,env(safe-area-inset-right))] pb-[max(1rem,env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] sm:px-8 sm:py-6">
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

          <div className="flex shrink-0 items-center justify-end gap-2 pt-0.5 sm:pt-0">
            <button
              type="button"
              onClick={onAdvance}
              className="flex min-h-[46px] w-full sm:w-auto items-center justify-center gap-2 rounded bg-[#e6b347] px-5 py-2.5 text-xs font-black tracking-widest text-[#111317] uppercase hover:bg-[#f2c65e] cursor-pointer whitespace-nowrap"
            >
              <span>
                {isLastFrame
                  ? cutscene.isOutro
                    ? 'Complete Chapter'
                    : 'Begin Mission'
                  : 'Next'}
              </span>
              <SkipForward className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
