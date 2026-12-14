import {
  Award,
  CheckCircle2,
  Clock,
  Coins,
  Film,
  Lock,
  Play,
  RotateCcw,
  Trophy,
  X,
} from 'lucide-react';
import { STORY_MISSIONS, StoryActId, StoryHudState, StoryMissionId } from '../types/story';

interface StoryMenuModalProps {
  open: boolean;
  story: StoryHudState;
  onStartMission: (missionId: StoryMissionId) => void;
  onClose: () => void;
}

const ACT_GROUPS: { id: StoryActId; title: string; subtitle: string }[] = [
  { id: 'prologue', title: 'Prologue · Monsoon Run', subtitle: '0:00 – 0:15' },
  { id: 'act1', title: 'Act I · The Underground Hustle', subtitle: '0:15 – 0:50' },
  { id: 'act2', title: 'Act II · Turf, Heists & Betrayal', subtitle: '0:50 – 1:35' },
  { id: 'act3', title: 'Act III · King of the Maximum City', subtitle: '1:35 – 2:15' },
  { id: 'epilogue', title: 'Epilogue · Post-Game Sandbox Contracts', subtitle: '2:15+' },
];

export function StoryMenuModal({ open, story, onStartMission, onClose }: StoryMenuModalProps) {
  if (!open) return null;

  const mainMissions = STORY_MISSIONS.filter((m) => !m.isPostGame);
  const completedMainCount = mainMissions.filter((m) =>
    story.completedMissionIds.includes(m.id),
  ).length;
  const totalMinutes = STORY_MISSIONS.filter((m) => !m.isPostGame).reduce(
    (sum, m) => sum + m.estMinutes,
    0,
  );

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#080a0d]/88 p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92dvh] w-full max-w-5xl flex-col overflow-hidden rounded border border-[#e6b347]/40 bg-[#101318] text-[#f4f0e6] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#14181f] px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded border border-[#e6b347]/40 bg-[#1b2029]">
              <Film className="h-5 w-5 text-[#e6b347]" />
            </div>
            <div>
              <div className="text-[10px] font-bold tracking-[0.22em] text-[#e6b347] uppercase">
                Mumbai: Maximum City · Campaign Chapters
              </div>
              <h2 className="text-lg sm:text-xl font-black tracking-wide uppercase">
                Story Mode Blueprint (14 Missions)
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-4 rounded border border-white/10 bg-[#0e1116] px-3 py-1.5 text-xs">
              <div>
                <div className="text-[9px] font-bold tracking-wider text-[#9ea6b2] uppercase">
                  Campaign
                </div>
                <div className="tabular-nums font-black text-[#e6b347]">
                  {completedMainCount} / {mainMissions.length} Complete
                </div>
              </div>
              <div className="h-6 w-px bg-white/10" />
              <div>
                <div className="text-[9px] font-bold tracking-wider text-[#9ea6b2] uppercase">
                  Est. Runtime
                </div>
                <div className="tabular-nums font-black text-[#f4f0e6]">~{totalMinutes} mins</div>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Story Menu"
              className="flex min-h-[38px] items-center gap-1.5 rounded border border-white/15 bg-[#1b2028] px-3 py-1.5 text-xs font-bold tracking-wider text-[#d8d1c5] uppercase hover:bg-[#262d38] hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
              <span>Close</span>
            </button>
          </div>
        </div>

        {/* Chapters List by Act */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          {ACT_GROUPS.map((group) => {
            const missions = STORY_MISSIONS.filter((m) => m.act === group.id);
            const postGameLocked = group.id === 'epilogue' && !story.campaignCompleted;

            return (
              <section key={group.id} className="space-y-2.5">
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-white/10 pb-1.5">
                  <h3 className="text-xs sm:text-sm font-black tracking-widest text-[#e6b347] uppercase">
                    {group.title}
                  </h3>
                  <span className="tabular-nums text-[11px] font-semibold text-[#9ea6b2]">
                    {postGameLocked
                      ? 'Unlocks after Mission 11 Finale'
                      : `Timeline ${group.subtitle}`}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {missions.map((mission) => {
                    const isDone = story.completedMissionIds.includes(mission.id);
                    const isCurrent = story.activeMissionId === mission.id;
                    const locked = Boolean(mission.isPostGame && !story.campaignCompleted);

                    return (
                      <div
                        key={mission.id}
                        className={`flex flex-col justify-between rounded border p-4 space-y-3 ${
                          isCurrent
                            ? 'border-[#e6b347] bg-[#1e1b13]'
                            : isDone
                              ? 'border-[#84c47c]/35 bg-[#121914]'
                              : locked
                                ? 'border-white/10 bg-[#12151a] opacity-75'
                                : 'border-white/12 bg-[#14181f]'
                        }`}
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2 text-[10px] font-bold tracking-wider uppercase">
                            <span className="text-[#e6b347]">{mission.numberLabel}</span>
                            <span className="flex items-center gap-2 text-[#9ea6b2] tabular-nums">
                              <span className="flex items-center gap-1">
                                <Clock className="h-3 w-3" />~{mission.estMinutes}m
                              </span>
                              {isDone && (
                                <span className="flex items-center gap-1 text-[#84c47c]">
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  Done
                                </span>
                              )}
                              {locked && (
                                <span className="flex items-center gap-1 text-[#9ea6b2]">
                                  <Lock className="h-3 w-3" />
                                  Locked
                                </span>
                              )}
                            </span>
                          </div>

                          <div className="text-base font-black text-[#f4f0e6]">{mission.title}</div>
                          <div className="text-[11px] font-semibold text-[#9fc5e8]">
                            {mission.district}
                          </div>
                          <p className="text-xs leading-relaxed text-[#c9c2b8]">{mission.summary}</p>
                        </div>

                        <div className="flex items-center justify-between gap-2 border-t border-white/10 pt-3">
                          <div className="flex items-center gap-3 text-xs font-bold tabular-nums">
                            <span className="text-[#84c47c]">
                              +₹{mission.rewardCash.toLocaleString('en-IN')}
                            </span>
                            <span className="flex items-center gap-1 text-[#f4c554]">
                              <Coins className="h-3.5 w-3.5 text-[#e6b347]" />+
                              {mission.rewardCoins}
                            </span>
                          </div>

                          <button
                            type="button"
                            disabled={locked}
                            onClick={() => onStartMission(mission.id)}
                            className={`flex min-h-[36px] items-center gap-1.5 rounded px-3.5 py-1.5 text-[11px] font-black tracking-wider uppercase ${
                              locked
                                ? 'bg-white/10 text-[#6e7682] cursor-not-allowed'
                                : 'bg-[#e6b347] text-[#111317] hover:bg-[#f2c65e] cursor-pointer'
                            }`}
                          >
                            <Play className="h-3 w-3 fill-current" />
                            <span>{isDone ? 'Replay' : 'Play'}</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}

interface MissionResultOverlayProps {
  result: NonNullable<StoryHudState['missionResult']>;
  hasNextMission: boolean;
  onNextMission: () => void;
  onRetryMission: () => void;
  onContinueFreeRoam: () => void;
}

export function MissionResultOverlay({
  result,
  hasNextMission,
  onNextMission,
  onRetryMission,
  onContinueFreeRoam,
}: MissionResultOverlayProps) {
  const isWin = result.status === 'completed';

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#090b0e]/86 p-4 sm:p-6">
      <div
        className={`w-full max-w-md rounded border bg-[#14171c] p-6 sm:p-7 text-center shadow-2xl space-y-5 ${
          isWin ? 'border-[#e6b347]/55' : 'border-red-500/45'
        }`}
      >
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-white/15 bg-[#1b2028]">
          {isWin ? (
            <Trophy className="h-6 w-6 text-[#e6b347]" />
          ) : (
            <Award className="h-6 w-6 text-red-400" />
          )}
        </div>

        <div className="space-y-1.5">
          <div
            className={`text-[11px] font-black tracking-[0.24em] uppercase ${
              isWin ? 'text-[#e6b347]' : 'text-red-400'
            }`}
          >
            {isWin ? 'Mission Passed' : 'Mission Failed'}
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-[#f4f0e6] uppercase">{result.title}</h2>
          <p className="text-xs sm:text-sm leading-relaxed text-[#c9c2b8]">{result.subtitle}</p>
        </div>

        {isWin && (
          <div className="flex justify-center gap-8 border-y border-white/10 py-3 text-xs uppercase tracking-wider text-[#9ea6b2]">
            <div>
              <div className="tabular-nums text-lg font-black text-[#84c47c]">
                +₹{result.rewardCash.toLocaleString('en-IN')}
              </div>
              <div>Payout</div>
            </div>
            <div>
              <div className="flex items-center justify-center gap-1 tabular-nums text-lg font-black text-[#f4c554]">
                <Coins className="h-4 w-4 text-[#e6b347]" />+{result.rewardCoins}
              </div>
              <div>Bharat Coins</div>
            </div>
          </div>
        )}

        <div className="space-y-2.5">
          {isWin ? (
            <>
              <button
                type="button"
                onClick={onNextMission}
                className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded bg-[#e6b347] py-2.5 text-xs font-black tracking-widest text-[#111317] uppercase hover:bg-[#f2c65e] cursor-pointer"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>{hasNextMission ? 'Next Story Mission' : 'Explore Post-Game Mumbai'}</span>
              </button>
              <button
                type="button"
                onClick={onContinueFreeRoam}
                className="min-h-[42px] w-full rounded border border-white/20 bg-[#1e222a] py-2 text-xs font-bold tracking-widest text-[#e6e1d6] uppercase hover:bg-[#282d37] cursor-pointer"
              >
                Continue in Mumbai
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={onRetryMission}
                className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded bg-[#e6b347] py-2.5 text-xs font-black tracking-widest text-[#111317] uppercase hover:bg-[#f2c65e] cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Retry Mission</span>
              </button>
              <button
                type="button"
                onClick={onContinueFreeRoam}
                className="min-h-[42px] w-full rounded border border-white/20 bg-[#1e222a] py-2 text-xs font-bold tracking-widest text-[#e6e1d6] uppercase hover:bg-[#282d37] cursor-pointer"
              >
                Return to Free Roam
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
