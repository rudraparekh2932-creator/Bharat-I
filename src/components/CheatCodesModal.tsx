import { FormEvent, useEffect, useState } from 'react';
import { Check, KeyRound, Play, Terminal, X } from 'lucide-react';
import { CHEAT_SPECS, CheatId } from '../types/game';

interface CheatResult {
  ok: boolean;
  title: string;
  active: boolean;
  message: string;
}

interface CheatCodesModalProps {
  open: boolean;
  activeCheats: CheatId[];
  onActivateCheat: (codeOrId: string) => CheatResult | null;
  onClose: () => void;
}

export function CheatCodesModal({
  open,
  activeCheats,
  onActivateCheat,
  onClose,
}: CheatCodesModalProps) {
  const [codeInput, setCodeInput] = useState('');
  const [feedback, setFeedback] = useState<CheatResult | null>(null);

  useEffect(() => {
    if (!open) {
      const id = window.setTimeout(() => {
        setCodeInput('');
        setFeedback(null);
      }, 0);
      return () => window.clearTimeout(id);
    }
  }, [open]);

  if (!open) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = codeInput.trim();
    if (!trimmed) return;
    const res = onActivateCheat(trimmed);
    if (res) {
      setFeedback(res);
      if (res.ok) {
        setCodeInput('');
      }
    }
  };

  const handleQuickTrigger = (code: string) => {
    const res = onActivateCheat(code);
    if (res) setFeedback(res);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#080a0d]/85 p-2.5 sm:p-6"
      style={{
        paddingTop: 'max(0.625rem, env(safe-area-inset-top))',
        paddingBottom: 'max(0.625rem, env(safe-area-inset-bottom))',
        paddingLeft: 'max(0.625rem, env(safe-area-inset-left))',
        paddingRight: 'max(0.625rem, env(safe-area-inset-right))',
      }}
      onClick={onClose}
    >
      <div
        className="flex max-h-[90dvh] w-full max-w-xl flex-col overflow-hidden rounded border border-[#e6b347]/40 bg-[#101318] text-[#f4f0e6] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b border-white/10 bg-[#14181f] px-3.5 py-3 sm:px-5 sm:py-3.5">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded border border-[#e6b347]/40 bg-[#1b2029]">
              <Terminal className="h-4 w-4 text-[#e6b347]" />
            </div>
            <div className="min-w-0">
              <div className="truncate text-[10px] font-bold tracking-[0.2em] text-[#e6b347] uppercase">
                Street Terminal · 5 Codes Available
              </div>
              <h2 className="truncate text-base sm:text-lg font-black tracking-wide uppercase">
                Cheat Codes
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Cheat Codes"
            className="flex min-h-[44px] shrink-0 items-center gap-1.5 rounded border border-white/15 bg-[#1b2028] px-3 py-2 text-xs font-bold tracking-wider text-[#d8d1c5] uppercase hover:bg-[#262d38] hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
            <span>Close</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto touch-pan-y p-3.5 sm:p-5 space-y-4">
          {/* Code Entry Form */}
          <form onSubmit={handleSubmit} className="space-y-2">
            <label
              htmlFor="cheat-code-input"
              className="block text-[11px] font-bold tracking-wider text-[#c9c2b8] uppercase"
            >
              Enter Code (or tap a cheat below)
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <KeyRound className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#9ea6b2]" />
                <input
                  id="cheat-code-input"
                  type="text"
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                  placeholder="KAVACH, PAISA50, CHETAK..."
                  autoComplete="off"
                  spellCheck={false}
                  className="min-h-[44px] w-full rounded border border-white/15 bg-[#161a22] pr-3 pl-9 font-mono text-base sm:text-xs font-bold tracking-wider text-[#f4f0e6] uppercase placeholder:text-[#6b7280] focus:border-[#e6b347] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="min-h-[44px] shrink-0 rounded bg-[#e6b347] px-4 text-xs font-black tracking-widest text-[#111317] uppercase hover:bg-[#f2c65e] cursor-pointer"
              >
                Apply
              </button>
            </div>
          </form>

          {/* Inline Result Banner */}
          {feedback && (
            <div
              className={`rounded border px-3 py-2 text-xs font-bold ${
                feedback.ok
                  ? 'border-[#84c47c]/45 bg-[#121e15] text-[#b7f2b1]'
                  : 'border-red-500/45 bg-red-950/35 text-red-200'
              }`}
            >
              {feedback.message}
            </div>
          )}

          {/* 5 Cheat Code Quick Cards */}
          <div className="space-y-2">
            {CHEAT_SPECS.map((cheat) => {
              const isActive = cheat.toggleable && activeCheats.includes(cheat.id);
              return (
                <div
                  key={cheat.id}
                  className={`flex flex-col min-[420px]:flex-row min-[420px]:items-center min-[420px]:justify-between gap-2.5 sm:gap-3 rounded border px-3.5 py-2.5 ${
                    isActive
                      ? 'border-[#e6b347]/65 bg-[#1e1b13]'
                      : 'border-white/12 bg-[#151921]'
                  }`}
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded border border-white/15 bg-[#0e1116] px-2 py-0.5 font-mono text-[11px] font-black tracking-widest text-[#e6b347]">
                        {cheat.code}
                      </span>
                      <span className="text-sm font-bold text-[#f4f0e6]">{cheat.title}</span>
                    </div>
                    <p className="text-[11px] leading-snug text-[#a6aeb9]">{cheat.description}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleQuickTrigger(cheat.code)}
                    className={`flex min-h-[44px] w-full min-[420px]:w-auto min-[420px]:min-w-[100px] shrink-0 items-center justify-center gap-1.5 rounded border px-3 py-2 text-xs font-black tracking-wider uppercase cursor-pointer ${
                      isActive
                        ? 'border-[#84c47c]/55 bg-[#84c47c] text-[#0e1510] hover:bg-[#9cd495]'
                        : 'border-[#e6b347]/50 bg-[#e6b347] text-[#111317] hover:bg-[#f2c65e]'
                    }`}
                  >
                    {isActive ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        <span>Active</span>
                      </>
                    ) : (
                      <>
                        <Play className="h-3 w-3 fill-current" />
                        <span>{cheat.toggleable ? 'Enable' : 'Trigger'}</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
