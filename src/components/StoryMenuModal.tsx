import { useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Coins,
  Film,
  IndianRupee,
  Lock,
  Play,
  RotateCcw,
  ShieldCheck,
  Trophy,
  X,
} from 'lucide-react';
import { CITY_CONFIGS, CityId } from '../types/game';
import {
  STORY_CHAPTERS,
  STORY_MISSIONS,
  StoryActId,
  StoryHudState,
  StoryMissionId,
  StoryMissionSpec,
} from '../types/story';

interface StoryMenuModalProps {
  open: boolean;
  story: StoryHudState;
  onStartMission: (missionId: StoryMissionId) => void;
  onClose: () => void;
}

const ACT_GROUPS: { id: StoryActId; title: string; subtitle: string }[] = [
  ...STORY_CHAPTERS.map((ch) => ({
    id: ch.act as StoryActId,
    title: `Ch. ${ch.chapterNumber} · ${ch.arcTitle}`,
    subtitle: `${ch.cityLabel} · ${ch.subtitle}`,
  })),
  {
    id: 'epilogue',
    title: 'Epilogue · Cross-City High-Roller Contracts',
    subtitle: 'Post-Chapter & All-Cities Sandbox Contracts',
  },
];

function isEpilogueContractUnlocked(mission: StoryMissionSpec, story: StoryHudState): boolean {
  if (!mission.isPostGame) return true;
  if (story.campaignCompleted) return true;
  if (
    mission.id === 'post_sealink_trial' ||
    mission.id === 'post_turf_defense' ||
    mission.id === 'post_courier_contract'
  ) {
    return story.completedMissionIds.includes('m11_nariman_finale');
  }
  if (mission.id === 'post_sg_drift') {
    return story.completedMissionIds.includes('ch2_m2_highway_ledger');
  }
  if (mission.id === 'post_backwater_haul') {
    return story.completedMissionIds.includes('ch3_m2_tariff_ledger');
  }
  return false;
}

function getEpilogueUnlockRequirement(mission: StoryMissionSpec): string {
  if (
    mission.id === 'post_sealink_trial' ||
    mission.id === 'post_turf_defense' ||
    mission.id === 'post_courier_contract'
  ) {
    return 'Clear Ch. 1 Finale';
  }
  if (mission.id === 'post_sg_drift') return 'Clear Ch. 2 Finale';
  if (mission.id === 'post_backwater_haul') return 'Clear Ch. 3 Finale';
  return 'Clear Ch. 6 Finale';
}

export function StoryMenuModal({ open, story, onStartMission, onClose }: StoryMenuModalProps) {
  const [selectedAct, setSelectedAct] = useState<StoryActId | 'all'>('all');
  const [showCashGuide, setShowCashGuide] = useState(false);

  if (!open) return null;

  const mainMissions = STORY_MISSIONS.filter((m) => !m.isPostGame);
  const completedMainCount = mainMissions.filter((m) =>
    story.completedMissionIds.includes(m.id),
  ).length;
  const totalMinutes = mainMissions.reduce((sum, m) => sum + m.estMinutes, 0);

  const focusedChapter =
    STORY_CHAPTERS.find((ch) => ch.act === selectedAct) ??
    STORY_CHAPTERS.find((ch) => ch.chapterNumber === story.activeChapterNumber) ??
    STORY_CHAPTERS[0];

  const visibleGroups =
    selectedAct === 'all' ? ACT_GROUPS : ACT_GROUPS.filter((g) => g.id === selectedAct);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#080a0d]/88 p-2.5 sm:p-6"
      style={{
        paddingTop: 'max(0.625rem, env(safe-area-inset-top))',
        paddingBottom: 'max(0.625rem, env(safe-area-inset-bottom))',
        paddingLeft: 'max(0.625rem, env(safe-area-inset-left))',
        paddingRight: 'max(0.625rem, env(safe-area-inset-right))',
      }}
      onClick={onClose}
    >
      <div
        className="flex max-h-[92dvh] w-full max-w-5xl flex-col overflow-hidden rounded border border-[#e6b347]/40 bg-[#101318] text-[#f4f0e6] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-white/10 bg-[#14181f] px-3.5 py-3 sm:px-6 sm:py-3.5">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <div className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded border border-[#e6b347]/40 bg-[#1b2029]">
              <Film className="h-4 w-4 sm:h-5 sm:w-5 text-[#e6b347]" />
            </div>
            <div className="min-w-0">
              <div className="truncate text-[10px] font-bold tracking-[0.18em] sm:tracking-[0.22em] text-[#e6b347] uppercase">
                6-City Story Saga · Free Play Always Story-Free
              </div>
              <h2 className="truncate text-sm sm:text-xl font-black tracking-wide uppercase">
                Aegis Horizon ({mainMissions.length} Story + 6 Contracts)
              </h2>
            </div>
          </div>

          <div className="flex w-full sm:w-auto items-center justify-end gap-2 sm:gap-3">
            <div className="hidden md:flex items-center gap-4 rounded border border-white/10 bg-[#0e1116] px-3 py-1.5 text-xs">
              <div>
                <div className="text-[9px] font-bold tracking-wider text-[#9ea6b2] uppercase">
                  Saga Progress
                </div>
                <div className="tabular-nums font-black text-[#e6b347]">
                  {completedMainCount} / {mainMissions.length} · {story.completedChapterNumbers.length}/6 Cities
                </div>
              </div>
              <div className="h-6 w-px bg-white/10" />
              <div>
                <div className="text-[9px] font-bold tracking-wider text-[#9ea6b2] uppercase">
                  Total Arcs
                </div>
                <div className="tabular-nums font-black text-[#f4f0e6]">~{totalMinutes}m</div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowCashGuide((prev) => !prev)}
              className={`flex min-h-[44px] flex-1 sm:flex-none items-center justify-center gap-1.5 rounded border px-3 py-2 text-xs font-bold tracking-wider uppercase cursor-pointer ${
                showCashGuide
                  ? 'border-[#84c47c] bg-[#162719] text-[#a7f3a0]'
                  : 'border-[#84c47c]/40 bg-[#121c15] text-[#84c47c] hover:border-[#84c47c]'
              }`}
            >
              <IndianRupee className="h-3.5 w-3.5 shrink-0" />
              <span>How to Get Money</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Story Menu"
              className="flex min-h-[44px] items-center justify-center gap-1.5 rounded border border-white/15 bg-[#1b2028] px-3.5 py-2 text-xs font-bold tracking-wider text-[#d8d1c5] uppercase hover:bg-[#262d38] hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
              <span>Close</span>
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto touch-pan-y p-3.5 sm:p-6 space-y-4 sm:space-y-5">
          {/* How to Earn Cash Guide (Collapsible) */}
          {showCashGuide && (
            <div className="rounded border border-[#84c47c]/40 bg-[#111914] p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-white/10 pb-2">
                <span className="text-xs font-black tracking-widest text-[#84c47c] uppercase">
                  How to Earn Cash (₹) &amp; Bharat Coins
                </span>
                <span className="text-[11px] text-[#9ea6b2]">Available in Story &amp; Free Play</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
                <div className="rounded border border-white/10 bg-[#141d17] p-3 space-y-1">
                  <div className="font-black text-[#e6b347] uppercase">1. Story Missions</div>
                  <p className="text-[#c9c2b8] leading-relaxed">
                    Clear any mission across all 6 chapters for ₹4,500–₹50,000 + Bharat Coins (+15% bonus once Ch. 2 clears).
                  </p>
                </div>
                <div className="rounded border border-white/10 bg-[#141d17] p-3 space-y-1">
                  <div className="font-black text-[#facc15] uppercase">2. City Bank &amp; Vault Heist</div>
                  <p className="text-[#c9c2b8] leading-relaxed">
                    Walk up to any Bank [E]: earn +2% compound interest every 45s, take a ₹5,000 loan, or Rob Vault for ₹12,000–₹22,000.
                  </p>
                </div>
                <div className="rounded border border-white/10 bg-[#141d17] p-3 space-y-1">
                  <div className="font-black text-[#84c47c] uppercase">3. Contracts, Drops &amp; Cheats</div>
                  <p className="text-[#c9c2b8] leading-relaxed">
                    Earn ₹250–₹600 per takedown + ₹400 cash pickups, replay Epilogue contracts, use Store packs, or enter PAISA50 (+₹50,000).
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* 6-City Chapter Filter Strip */}
          <div className="flex flex-nowrap sm:flex-wrap items-center gap-1.5 overflow-x-auto no-scrollbar touch-pan-x pb-0.5">
            <button
              type="button"
              onClick={() => setSelectedAct('all')}
              className={`min-h-[44px] shrink-0 rounded border px-3 py-2 text-[11px] font-bold tracking-wider uppercase cursor-pointer whitespace-nowrap ${
                selectedAct === 'all'
                  ? 'border-[#e6b347] bg-[#e6b347] text-[#111317]'
                  : 'border-white/15 bg-[#151921] text-[#c8c1b4] hover:border-white/30'
              }`}
            >
              All 6 Cities
            </button>
            {STORY_CHAPTERS.map((ch) => {
              const cleared = story.completedChapterNumbers.includes(ch.chapterNumber);
              const active = selectedAct === ch.act;
              return (
                <button
                  key={ch.act}
                  type="button"
                  onClick={() => setSelectedAct(ch.act)}
                  className={`flex min-h-[44px] shrink-0 items-center gap-1.5 rounded border px-3 py-2 text-[11px] font-bold tracking-wider uppercase cursor-pointer whitespace-nowrap ${
                    active
                      ? 'border-[#e6b347] bg-[#2a2212] text-[#f4c554]'
                      : 'border-white/12 bg-[#151921] text-[#c8c1b4] hover:border-white/30'
                  }`}
                >
                  <span>Ch.{ch.chapterNumber} {ch.cityLabel}</span>
                  {cleared && <CheckCircle2 className="h-3.5 w-3.5 text-[#84c47c]" />}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setSelectedAct('epilogue')}
              className={`min-h-[44px] shrink-0 rounded border px-3 py-2 text-[11px] font-bold tracking-wider uppercase cursor-pointer whitespace-nowrap ${
                selectedAct === 'epilogue'
                  ? 'border-[#e6b347] bg-[#2a2212] text-[#f4c554]'
                  : 'border-white/12 bg-[#151921] text-[#c8c1b4] hover:border-white/30'
              }`}
            >
              Contracts (6)
            </button>
          </div>

          {/* Focused Chapter Master Connection & Handoff Dossier */}
          {selectedAct !== 'epilogue' && (
            <div className="rounded border border-[#e6b347]/30 bg-[#14181f] p-3.5 sm:p-4 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-3">
                <div className="space-y-1">
                  <div className="text-[10px] font-bold tracking-[0.2em] text-[#e6b347] uppercase">
                    Chapter {focusedChapter.chapterNumber} · {focusedChapter.cityLabel} · {focusedChapter.subtitle}
                  </div>
                  <h3 className="text-base sm:text-lg font-black uppercase text-[#f4f0e6]">
                    {focusedChapter.arcTitle}
                  </h3>
                  <div className="text-xs text-[#b9b2a4]">
                    Lead: <span className="font-bold text-[#f4f0e6]">{focusedChapter.protagonist}</span> · Crew:{' '}
                    <span className="font-bold text-[#9fc5e8]">{focusedChapter.crew}</span> · Press:{' '}
                    <span className="font-bold text-[#7dd3fc]">{focusedChapter.journalist}</span>
                  </div>
                  <div className="text-xs text-[#fca5a5]">
                    Aegis Horizon Boss: <span className="font-bold">{focusedChapter.boss}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onStartMission(focusedChapter.firstMissionId)}
                  className="flex min-h-[44px] w-full sm:w-auto items-center justify-center gap-1.5 rounded bg-[#e6b347] px-4 py-2 text-xs font-black tracking-wider text-[#111317] uppercase hover:bg-[#f2c65e] cursor-pointer"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  <span>Play Ch. {focusedChapter.chapterNumber} ({focusedChapter.cityLabel})</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div className="rounded border border-white/10 bg-[#101318] p-3 space-y-1">
                  <div className="text-[10px] font-bold tracking-wider text-[#e6b347] uppercase">
                    Connection Point
                  </div>
                  <p className="leading-relaxed text-[#d7d0c3]">{focusedChapter.connectionPoint}</p>
                </div>
                <div className="rounded border border-white/10 bg-[#101318] p-3 space-y-1">
                  <div className="flex items-center gap-1 text-[10px] font-bold tracking-wider text-[#9fc5e8] uppercase">
                    <ArrowRight className="h-3 w-3" />
                    <span>Handoff &amp; Cross-City Intel</span>
                  </div>
                  <p className="leading-relaxed text-[#d7d0c3]">{focusedChapter.handoffNext}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2.5 text-xs">
                <div className="flex items-center gap-2 text-[#dfd8ca]">
                  <ShieldCheck
                    className={`h-4 w-4 ${
                      story.completedChapterNumbers.includes(focusedChapter.chapterNumber)
                        ? 'text-[#84c47c]'
                        : 'text-[#9ea6b2]'
                    }`}
                  />
                  <span>
                    <strong className="uppercase tracking-wider text-[#e6b347]">Chapter Perk:</strong>{' '}
                    {focusedChapter.unlockPerk}
                  </span>
                </div>
                <span
                  className={`text-[11px] font-bold uppercase ${
                    story.completedChapterNumbers.includes(focusedChapter.chapterNumber)
                      ? 'text-[#84c47c]'
                      : 'text-[#9ea6b2]'
                  }`}
                >
                  {story.completedChapterNumbers.includes(focusedChapter.chapterNumber)
                    ? 'Active Nationwide'
                    : `Clear Ch. ${focusedChapter.chapterNumber} Finale`}
                </span>
              </div>
            </div>
          )}

          {/* Missions List by Chapter */}
          {visibleGroups.map((group) => {
            const missions = STORY_MISSIONS.filter((m) => m.act === group.id);
            const isEpilogue = group.id === 'epilogue';

            return (
              <section key={group.id} className="space-y-2.5">
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-white/10 pb-1.5">
                  <h3 className="text-xs sm:text-sm font-black tracking-widest text-[#e6b347] uppercase">
                    {group.title}
                  </h3>
                  <span className="tabular-nums text-[11px] font-semibold text-[#9ea6b2]">
                    {group.subtitle}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {missions.map((mission) => {
                    const isDone = story.completedMissionIds.includes(mission.id);
                    const isCurrent = story.activeMissionId === mission.id;
                    const unlocked = isEpilogue ? isEpilogueContractUnlocked(mission, story) : true;
                    const locked = !unlocked;
                    const cityName = CITY_CONFIGS[mission.cityId]?.name ?? 'Mumbai';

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
                            <span className="text-[#e6b347]">
                              {mission.numberLabel} · {cityName}
                            </span>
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
                                  {getEpilogueUnlockRequirement(mission)}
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
                            className={`flex min-h-[44px] items-center gap-1.5 rounded px-4 py-2 text-xs font-black tracking-wider uppercase ${
                              locked
                                ? 'bg-white/10 text-[#6e7682] cursor-not-allowed'
                                : 'bg-[#e6b347] text-[#111317] hover:bg-[#f2c65e] cursor-pointer'
                            }`}
                          >
                            <Play className="h-3.5 w-3.5 fill-current" />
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
  nextCityId?: CityId | null;
  onNextMission: () => void;
  onRetryMission: () => void;
  onContinueFreeRoam: () => void;
}

export function MissionResultOverlay({
  result,
  hasNextMission,
  nextCityId,
  onNextMission,
  onRetryMission,
  onContinueFreeRoam,
}: MissionResultOverlayProps) {
  const isWin = result.status === 'completed';
  const currentCityName = CITY_CONFIGS[result.cityId]?.name ?? 'Mumbai';
  const nextCityName = nextCityId ? CITY_CONFIGS[nextCityId]?.name : null;
  const crossesCity = Boolean(nextCityName && nextCityId !== result.cityId);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#090b0e]/86 p-3 sm:p-6"
      style={{
        paddingTop: 'max(0.75rem, env(safe-area-inset-top))',
        paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))',
        paddingLeft: 'max(0.75rem, env(safe-area-inset-left))',
        paddingRight: 'max(0.75rem, env(safe-area-inset-right))',
      }}
    >
      <div
        className={`max-h-[90dvh] w-full max-w-md overflow-y-auto touch-pan-y rounded border bg-[#14171c] p-5 sm:p-7 text-center shadow-2xl space-y-5 ${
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
            {isWin ? `${currentCityName} · Mission Passed` : `${currentCityName} · Mission Failed`}
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-[#f4f0e6] uppercase">{result.title}</h2>
          <p className="text-xs sm:text-sm leading-relaxed text-[#c9c2b8]">{result.subtitle}</p>
        </div>

        {isWin && result.handoffNotice && (
          <div className="rounded border border-[#e6b347]/35 bg-[#1b1812] p-3 text-left text-xs leading-relaxed text-[#efe6d5]">
            <div className="mb-1 text-[10px] font-black tracking-widest text-[#e6b347] uppercase">
              Aegis Horizon Network Handoff
            </div>
            {result.handoffNotice}
          </div>
        )}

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
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded bg-[#e6b347] px-4 py-2.5 text-xs font-black tracking-widest text-[#111317] uppercase hover:bg-[#f2c65e] cursor-pointer"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>
                  {hasNextMission
                    ? crossesCity
                      ? `Continue to ${nextCityName}`
                      : 'Next Story Mission'
                    : 'Explore Post-Game India'}
                </span>
              </button>
              <button
                type="button"
                onClick={onContinueFreeRoam}
                className="min-h-[44px] w-full rounded border border-white/20 bg-[#1e222a] py-2 text-xs font-bold tracking-widest text-[#e6e1d6] uppercase hover:bg-[#282d37] cursor-pointer"
              >
                Continue in {currentCityName}
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={onRetryMission}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded bg-[#e6b347] py-2.5 text-xs font-black tracking-widest text-[#111317] uppercase hover:bg-[#f2c65e] cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Retry Mission</span>
              </button>
              <button
                type="button"
                onClick={onContinueFreeRoam}
                className="min-h-[44px] w-full rounded border border-white/20 bg-[#1e222a] py-2 text-xs font-bold tracking-widest text-[#e6e1d6] uppercase hover:bg-[#282d37] cursor-pointer"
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
