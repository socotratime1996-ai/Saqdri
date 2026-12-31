/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { AdminDashboard } from './components/AdminDashboard';
import { BottomNav, DesktopHeader } from './components/BottomNav';
import { GameplayScreen } from './components/GameplayScreen';
import { InteractiveMap } from './components/InteractiveMap';
import { OfflineIndicator } from './components/OfflineIndicator';
import {
  AchievementsScreen,
  computeAchievementValue,
  DailyChallengeScreen,
  MainMenuScreen,
  ProfileScreen,
  SettingsScreen,
  WorldsScreen,
} from './components/Screens';
import { SplashIntro } from './components/SplashIntro';
import { VictoryModal } from './components/VictoryModal';
import {
  computeJourneyProgress,
  INITIAL_JOURNEY_STAGES,
  syncJourneyProgressFields,
} from './data/journeyStages';
import { ACHIEVEMENTS } from './data/worldsAndLevels';
import type {
  Difficulty,
  GameConfigOverrides,
  GameLevel,
  GameScreen,
  LeaderboardEntry,
  PlayerProgress,
  PlayerSettings,
  ThemeMode,
  VictorySummary,
} from './types/game';
import { soundEngine } from './utils/audio';
import { pickDailyLocation } from './utils/puzzleEngine';
import {
  getDefaultProgress,
  getTodayKey,
  getTotalStars,
  hasSeenIntro,
  loadConfig,
  loadLeaderboard,
  loadProgress,
  loadSettings,
  markIntroSeen,
  saveConfig,
  saveLeaderboardEntry,
  saveProgress,
  saveSettings,
} from './utils/storage';

function isConsecutiveDay(prevDate: string, today: string): boolean {
  if (!prevDate) return false;
  const prev = new Date(`${prevDate}T00:00:00`);
  const curr = new Date(`${today}T00:00:00`);
  const diffDays = Math.round((curr.getTime() - prev.getTime()) / 86400000);
  return diffDays === 1;
}

export default function App() {
  const [config, setConfig] = useState<GameConfigOverrides>(() => loadConfig());
  const [progress, setProgress] = useState<PlayerProgress>(() => loadProgress());
  const [settings, setSettings] = useState<PlayerSettings>(() => loadSettings());
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>(() => loadLeaderboard());

  const [firstTimeIntro, setFirstTimeIntro] = useState<boolean>(() => !hasSeenIntro());
  const [screen, setScreen] = useState<GameScreen>('splash');
  const [selectedStageId, setSelectedStageId] = useState<string | null>(null);

  const [activeLevel, setActiveLevel] = useState<GameLevel | null>(null);
  const [activeModeKind, setActiveModeKind] = useState<'normal' | 'daily' | 'weekend'>('normal');
  const [playNonce, setPlayNonce] = useState(0);
  const [victory, setVictory] = useState<VictorySummary | null>(null);

  const journeyStages = INITIAL_JOURNEY_STAGES;
  const journey = useMemo(
    () => computeJourneyProgress(journeyStages, config.levels, progress.completedLevels),
    [journeyStages, config.levels, progress.completedLevels]
  );

  const todayKey = getTodayKey();
  const totalStars = useMemo(() => getTotalStars(progress), [progress]);

  const dailyLocation = useMemo(
    () => pickDailyLocation(config.locations, todayKey, config.dailyOverrideLocationId),
    [config.locations, todayKey, config.dailyOverrideLocationId]
  );

  // Sync Day/Night theme class on <html>
  const effectiveTheme: ThemeMode =
    screen === 'play' && activeLevel?.environment === 'night' && settings.theme === 'day'
      ? 'night'
      : settings.theme;

  useEffect(() => {
    document.documentElement.classList.toggle('dark', effectiveTheme === 'night');
  }, [effectiveTheme]);

  // Sync audio preferences
  useEffect(() => {
    soundEngine.configure({
      musicEnabled: settings.musicEnabled,
      sfxEnabled: settings.sfxEnabled,
      musicVolume: settings.musicVolume,
      sfxVolume: settings.sfxVolume,
    });
  }, [settings]);

  // Persist changes
  const updateProgress = useCallback((updater: (prev: PlayerProgress) => PlayerProgress) => {
    setProgress((prev) => {
      const next = updater(prev);
      saveProgress(next);
      return next;
    });
  }, []);

  const updateSettings = useCallback((next: PlayerSettings) => {
    setSettings(next);
    saveSettings(next);
  }, []);

  const updateConfig = useCallback((next: GameConfigOverrides) => {
    setConfig(next);
    saveConfig(next);
  }, []);

  const handleToggleTheme = useCallback(
    (mode: ThemeMode) => {
      soundEngine.playTap();
      updateSettings({ ...settings, theme: mode });
    },
    [settings, updateSettings]
  );

  const handleStartFromSplash = () => {
    markIntroSeen();
    setFirstTimeIntro(false);
    soundEngine.unlockAndStartMusic();
    soundEngine.playTap();
    setScreen('menu');
  };

  const handleNavigate = (target: GameScreen, _diffFilter?: Difficulty | 'all') => {
    soundEngine.playTap();
    if (target === 'map') {
      setSelectedStageId(null);
    }
    setScreen(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const launchLevel = useCallback(
    (level: GameLevel, kind: 'normal' | 'daily' | 'weekend' = 'normal') => {
      // Strictly prevent launching a normal journey puzzle inside a locked stage
      if (kind === 'normal' && level.stageId) {
        const unlockedSet = new Set(journey.unlockedStageIds);
        if (!unlockedSet.has(level.stageId)) {
          soundEngine.playWrong();
          setSelectedStageId(null);
          setScreen('map');
          return;
        }
        setSelectedStageId(level.stageId);
      }
      soundEngine.unlockAndStartMusic();
      soundEngine.playTap();
      setVictory(null);
      setActiveLevel(level);
      setActiveModeKind(kind);
      setPlayNonce((n) => n + 1);
      setScreen('play');
      window.scrollTo({ top: 0 });
    },
    [journey.unlockedStageIds]
  );

  const handlePlayNext = () => {
    const unlockedSet = new Set(journey.unlockedStageIds);
    const sorted = [...config.levels].sort((a, b) => a.order - b.order);
    const nextUnfinished =
      sorted.find((l) => (!l.stageId || unlockedSet.has(l.stageId)) && !progress.completedLevels[l.id]) ??
      sorted.find((l) => !l.stageId || unlockedSet.has(l.stageId)) ??
      sorted[0];
    if (nextUnfinished) {
      launchLevel(nextUnfinished, 'normal');
    }
  };

  const handlePlayRandom = () => {
    const unlockedSet = new Set(journey.unlockedStageIds);
    const unlockedLevels = config.levels.filter((l) => !l.stageId || unlockedSet.has(l.stageId));
    const unfinished = unlockedLevels.filter((l) => !progress.completedLevels[l.id]);
    const pool = unfinished.length > 0 ? unfinished : unlockedLevels;
    if (pool.length === 0) return;
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    launchLevel(chosen, 'normal');
  };

  const handleStartDaily = () => {
    const dailyLvl: GameLevel = {
      id: `daily-${todayKey}`,
      order: 0,
      worldId: dailyLocation.worldId,
      locationId: dailyLocation.id,
      mode: 'unscramble',
      difficulty: dailyLocation.difficulty,
      environment: 'day',
      rewardCoins: 100,
      rewardXp: 120,
    };
    launchLevel(dailyLvl, 'daily');
  };

  const handleStartWeekend = () => {
    const randomLoc = config.locations[Math.floor(Math.random() * config.locations.length)] ?? dailyLocation;
    const weekendLvl: GameLevel = {
      id: `weekend-${todayKey}`,
      order: 0,
      worldId: randomLoc.worldId,
      locationId: randomLoc.id,
      mode: 'time_attack',
      difficulty: 'hard',
      environment: 'night',
      timeLimitSec: 75,
      targetCount: 5,
      rewardCoins: 140,
      rewardXp: 160,
    };
    launchLevel(weekendLvl, 'weekend');
  };

  const canClaimDailyLogin = progress.lastDailyLoginClaim !== todayKey;

  const handleClaimDailyLogin = () => {
    if (!canClaimDailyLogin) return;
    soundEngine.playCorrect();
    updateProgress((prev) => {
      const nextStreak =
        prev.lastPlayedDate === todayKey
          ? Math.max(1, prev.streak)
          : isConsecutiveDay(prev.lastPlayedDate, todayKey)
          ? prev.streak + 1
          : 1;
      return {
        ...prev,
        coins: prev.coins + 50,
        streak: nextStreak,
        lastPlayedDate: todayKey,
        lastDailyLoginClaim: todayKey,
      };
    });
  };

  const handleSpendCoins = (amount: number): boolean => {
    if (progress.coins < amount) return false;
    updateProgress((prev) => ({
      ...prev,
      coins: Math.max(0, prev.coins - amount),
      hintsUsedTotal: prev.hintsUsedTotal + 1,
    }));
    return true;
  };

  const handleLevelComplete = useCallback(
    (result: {
      stars: number;
      score: number;
      mistakes: number;
      hintsUsed: number;
      solvedCount: number;
      explanationAr?: string;
      answerLabelAr?: string;
    }) => {
      if (!activeLevel) return;
      const loc = config.locations.find((l) => l.id === activeLevel.locationId) ?? dailyLocation;
      const prevStarsTotal = getTotalStars(progress);

      const existing = progress.completedLevels[activeLevel.id];
      const bestStars = Math.max(existing?.stars ?? 0, result.stars);
      const bestScore = Math.max(existing?.bestScore ?? 0, result.score);
      const coinsEarned = existing ? Math.round(activeLevel.rewardCoins * 0.35) : activeLevel.rewardCoins;
      const xpEarned = existing ? Math.round(activeLevel.rewardXp * 0.4) : activeLevel.rewardXp;

      const updatedCompleted =
        activeModeKind === 'normal'
          ? {
              ...progress.completedLevels,
              [activeLevel.id]: {
                levelId: activeLevel.id,
                stars: bestStars,
                bestScore,
                attempts: (existing?.attempts ?? 0) + 1,
                completedAt: new Date().toISOString(),
              },
            }
          : progress.completedLevels;

      const nextDiscovered = progress.discoveredLocationIds.includes(loc.id)
        ? progress.discoveredLocationIds
        : [...progress.discoveredLocationIds, loc.id];

      const nextStreak =
        progress.lastPlayedDate === todayKey
          ? Math.max(1, progress.streak)
          : isConsecutiveDay(progress.lastPlayedDate, todayKey)
          ? progress.streak + 1
          : 1;

      // Stage & journey progression evaluation
      const prevJourney = computeJourneyProgress(journeyStages, config.levels, progress.completedLevels);
      const nextJourney = computeJourneyProgress(journeyStages, config.levels, updatedCompleted);

      const activeStageEntry =
        activeModeKind === 'normal' && activeLevel.stageId
          ? nextJourney.perStage.find((s) => s.stage.id === activeLevel.stageId)
          : undefined;
      const prevStageEntry =
        activeModeKind === 'normal' && activeLevel.stageId
          ? prevJourney.perStage.find((s) => s.stage.id === activeLevel.stageId)
          : undefined;

      const justCompletedStage =
        activeModeKind === 'normal' &&
        activeStageEntry?.isCompleted &&
        !prevStageEntry?.isCompleted
          ? activeStageEntry.stage
          : undefined;

      const activeSecSummary =
        activeModeKind === 'normal' && activeLevel.sectionId
          ? activeStageEntry?.sectionSummaries.find((s) => s.section.id === activeLevel.sectionId)
          : undefined;
      const prevSecSummary =
        activeModeKind === 'normal' && activeLevel.sectionId
          ? prevStageEntry?.sectionSummaries.find((s) => s.section.id === activeLevel.sectionId)
          : undefined;
      const justCompletedSection =
        activeSecSummary?.isCompleted && !prevSecSummary?.isCompleted
          ? activeSecSummary.section
          : undefined;

      const nextClaimedStages = [...(progress.claimedStageBonuses ?? [])];
      let stageBonusCoins = 0;
      let stageBonusXp = 0;
      if (justCompletedStage && !nextClaimedStages.includes(justCompletedStage.id)) {
        stageBonusCoins = justCompletedStage.completionBonusCoins;
        stageBonusXp = justCompletedStage.completionBonusXp;
        nextClaimedStages.push(justCompletedStage.id);
      }

      const nextUnlockedStage =
        justCompletedStage
          ? nextJourney.perStage.find((s) => s.stage.order === justCompletedStage.order + 1)?.stage
          : undefined;

      const isFinalJourneyVictory =
        activeModeKind === 'normal' && nextJourney.journeyCompleted && !prevJourney.journeyCompleted;

      // World (full journey) completion bonus check
      let worldBonusEarned = 0;
      const nextClaimedWorlds = [...progress.claimedWorldBonuses];
      if (activeModeKind === 'normal') {
        const w = config.worlds.find((wd) => wd.id === activeLevel.worldId);
        const wLevels = config.levels.filter((lv) => lv.worldId === activeLevel.worldId);
        if (
          w &&
          wLevels.length > 0 &&
          !nextClaimedWorlds.includes(w.id) &&
          wLevels.every((lv) => updatedCompleted[lv.id])
        ) {
          worldBonusEarned = w.completionBonusCoins;
          nextClaimedWorlds.push(w.id);
        }
      }

      const rawCandidate: PlayerProgress = {
        ...progress,
        coins: progress.coins + coinsEarned + stageBonusCoins + worldBonusEarned,
        xp: progress.xp + xpEarned + stageBonusXp,
        totalScore: progress.totalScore + result.score,
        bestTimeAttackScore:
          activeLevel.mode === 'time_attack'
            ? Math.max(progress.bestTimeAttackScore, result.score)
            : progress.bestTimeAttackScore,
        streak: nextStreak,
        lastPlayedDate: todayKey,
        dailyChallengeCompletedDate:
          activeModeKind === 'daily' ? todayKey : progress.dailyChallengeCompletedDate,
        weekendChallengeCompletedKey:
          activeModeKind === 'weekend' ? todayKey : progress.weekendChallengeCompletedKey,
        completedLevels: updatedCompleted,
        discoveredLocationIds: nextDiscovered,
        claimedWorldBonuses: nextClaimedWorlds,
        claimedStageBonuses: nextClaimedStages,
        pictureWins:
          progress.pictureWins +
          (activeLevel.mode === 'word_search' ||
          activeLevel.mode === 'complete_name' ||
          activeLevel.mode === 'advanced_letters'
            ? 1
            : 0),
        timeAttackWins: progress.timeAttackWins + (activeLevel.mode === 'time_attack' ? 1 : 0),
      };

      const candidateProgress = syncJourneyProgressFields(rawCandidate, journeyStages, config.levels);

      // Achievement check
      const newlyUnlockedAchievements = ACHIEVEMENTS.filter(
        (ach) =>
          !candidateProgress.unlockedAchievementIds.includes(ach.id) &&
          computeAchievementValue(ach, candidateProgress, config.levels) >= ach.target
      );

      if (newlyUnlockedAchievements.length > 0) {
        const achCoins = newlyUnlockedAchievements.reduce((sum, a) => sum + a.rewardCoins, 0);
        candidateProgress.coins += achCoins;
        candidateProgress.unlockedAchievementIds = [
          ...candidateProgress.unlockedAchievementIds,
          ...newlyUnlockedAchievements.map((a) => a.id),
        ];
      }

      // World / stage unlock celebration audio
      const nextStarsTotal = getTotalStars(candidateProgress);
      const newlyUnlockedWorld = config.worlds.find(
        (w) => prevStarsTotal < w.unlockStarsRequired && nextStarsTotal >= w.unlockStarsRequired
      );
      if (newlyUnlockedWorld || justCompletedStage || isFinalJourneyVictory) {
        soundEngine.playWorldUnlock();
      }

      setProgress(candidateProgress);
      saveProgress(candidateProgress);
      setLeaderboard(saveLeaderboardEntry(candidateProgress));

      setVictory({
        level: activeLevel,
        location: loc,
        stars: result.stars,
        score: result.score,
        coinsEarned,
        xpEarned: xpEarned + stageBonusXp,
        worldBonusEarned,
        newlyUnlockedAchievements,
        newlyUnlockedWorld,
        isDaily: activeModeKind === 'daily',
        isWeekend: activeModeKind === 'weekend',
        solvedCount: result.solvedCount,
        explanationAr: result.explanationAr,
        answerLabelAr: result.answerLabelAr,
        completedSection: justCompletedSection,
        completedStage: justCompletedStage,
        stageCompletedPuzzles: activeStageEntry?.completedCount,
        nextUnlockedStage,
        stageBonusCoins,
        isFinalJourneyVictory,
        totalJourneyLevels: nextJourney.overallTotal,
        totalJourneySections: nextJourney.totalSectionsCount,
        totalJourneyRegions: journeyStages.length,
      });
    },
    [activeLevel, activeModeKind, config, dailyLocation, journeyStages, progress, todayKey]
  );

  const sortedLevels = useMemo(() => [...config.levels].sort((a, b) => a.order - b.order), [config.levels]);
  const nextLevelAfterActive = useMemo(() => {
    if (!activeLevel || activeModeKind !== 'normal') return null;
    const idx = sortedLevels.findIndex((l) => l.id === activeLevel.id);
    if (idx === -1 || idx + 1 >= sortedLevels.length) return null;
    const next = sortedLevels[idx + 1];
    // Stay strictly inside the same stage; crossing to a new stage goes via the stage-unlock button!
    if (activeLevel.stageId && next.stageId && next.stageId !== activeLevel.stageId) {
      return null;
    }
    return next;
  }, [activeLevel, activeModeKind, sortedLevels]);

  const handleOpenFinalVictory = () => {
    if (!journey.journeyCompleted) return;
    const lastLevel = sortedLevels[sortedLevels.length - 1];
    const lastLoc =
      (lastLevel && config.locations.find((l) => l.id === lastLevel.locationId)) ?? dailyLocation;
    const lastProg = lastLevel ? progress.completedLevels[lastLevel.id] : undefined;
    soundEngine.playWorldUnlock();
    setVictory({
      level: lastLevel,
      location: lastLoc,
      stars: lastProg?.stars ?? 3,
      score: lastProg?.bestScore ?? 0,
      coinsEarned: 0,
      xpEarned: 0,
      worldBonusEarned: 0,
      newlyUnlockedAchievements: [],
      isFinalJourneyVictory: true,
      totalJourneyLevels: journey.overallTotal,
      totalJourneySections: journey.totalSectionsCount,
      totalJourneyRegions: journeyStages.length,
    });
  };

  if (screen === 'splash') {
    return (
      <>
        <SplashIntro onStart={handleStartFromSplash} isFirstTime={firstTimeIntro} />
        <OfflineIndicator />
      </>
    );
  }

  return (
    <div className="min-h-[100svh] flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)] transition-colors duration-300">
      <DesktopHeader
        screen={screen}
        onNavigate={(s) => handleNavigate(s)}
        coins={progress.coins}
        stars={totalStars}
        streak={progress.streak}
      />

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 pt-5 pb-24 md:pb-10">
        {screen === 'menu' && (
          <MainMenuScreen
            progress={progress}
            settings={settings}
            levels={config.levels}
            locations={config.locations}
            dailyLocation={dailyLocation}
            canClaimDailyLogin={canClaimDailyLogin}
            onClaimDailyLogin={handleClaimDailyLogin}
            onPlayNext={handlePlayNext}
            onPlayRandom={handlePlayRandom}
            onNavigate={handleNavigate}
            onToggleTheme={handleToggleTheme}
          />
        )}

        {screen === 'worlds' && (
          <WorldsScreen
            levels={config.levels}
            progress={progress}
            onOpenDifficulty={(diff) => handleNavigate('map', diff)}
            onPlayRandom={handlePlayRandom}
          />
        )}

        {screen === 'map' && (
          <InteractiveMap
            stages={journeyStages}
            levels={config.levels}
            locations={config.locations}
            progress={progress}
            initialStageId={selectedStageId}
            onSelectLevel={(lv) => launchLevel(lv, 'normal')}
            onOpenFinalVictory={handleOpenFinalVictory}
          />
        )}

        {screen === 'play' && activeLevel && (() => {
          const stg = activeLevel.stageId
            ? journeyStages.find((s) => s.id === activeLevel.stageId)
            : undefined;
          const sec =
            stg && activeLevel.sectionId
              ? stg.sections.find((s) => s.id === activeLevel.sectionId)
              : undefined;
          return (
            <GameplayScreen
              key={`${activeLevel.id}-${playNonce}`}
              level={activeLevel}
              location={
                config.locations.find((l) => l.id === activeLevel.locationId) ??
                config.locations[0] ??
                dailyLocation
              }
              world={config.worlds.find((w) => w.id === activeLevel.worldId)}
              allLocations={config.locations}
              stageTitleAr={stg?.titleAr}
              sectionOrder={sec?.order}
              sectionTitleAr={sec?.titleAr}
              coins={progress.coins}
              totalScore={progress.totalScore}
              globalTheme={effectiveTheme}
              onSpendCoins={handleSpendCoins}
              onComplete={handleLevelComplete}
              onExit={() => {
                if (activeModeKind === 'normal') {
                  setSelectedStageId(activeLevel.stageId ?? null);
                  setScreen('map');
                } else {
                  handleNavigate('daily');
                }
              }}
              onToggleTheme={handleToggleTheme}
            />
          );
        })()}

        {screen === 'daily' && (
          <DailyChallengeScreen
            dailyLocation={dailyLocation}
            progress={progress}
            leaderboard={leaderboard}
            leaderboardEnabled={config.leaderboardEnabled}
            onStartDaily={handleStartDaily}
            onStartWeekend={handleStartWeekend}
          />
        )}

        {screen === 'profile' && (
          <ProfileScreen
            progress={progress}
            locations={config.locations}
            levels={config.levels}
            onRename={(name) => {
              const next = { ...progress, playerName: name };
              setProgress(next);
              saveProgress(next);
              setLeaderboard(saveLeaderboardEntry(next));
            }}
            onNavigateAdmin={() => handleNavigate('admin')}
          />
        )}

        {screen === 'achievements' && (
          <AchievementsScreen progress={progress} levels={config.levels} />
        )}

        {screen === 'settings' && (
          <SettingsScreen
            settings={settings}
            locations={config.locations}
            onChange={updateSettings}
            onReplayIntro={() => {
              setFirstTimeIntro(true);
              setScreen('splash');
            }}
            onOpenAdmin={() => handleNavigate('admin')}
            onResetProgress={() => {
              const reset = getDefaultProgress();
              setProgress(reset);
              saveProgress(reset);
              setLeaderboard([]);
            }}
          />
        )}

        {screen === 'admin' && (
          <AdminDashboard
            config={config}
            progress={progress}
            onSaveConfig={updateConfig}
            onExit={() => handleNavigate('settings')}
          />
        )}
      </main>

      {screen !== 'play' && <BottomNav screen={screen} onNavigate={(s) => handleNavigate(s)} />}

      {victory && (
        <VictoryModal
          summary={victory}
          defaultShowInfo={settings.showInfoCardAfterWin}
          hasNextLevel={Boolean(nextLevelAfterActive)}
          onNextLevel={() => {
            if (nextLevelAfterActive) launchLevel(nextLevelAfterActive, 'normal');
          }}
          onReplay={() => {
            if (activeLevel) launchLevel(activeLevel, activeModeKind);
            else if (victory.level) launchLevel(victory.level, 'normal');
          }}
          onEnterNextStage={(stageId) => {
            setVictory(null);
            setSelectedStageId(stageId);
            setScreen('map');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onReturnMap={() => {
            setVictory(null);
            if (victory.isFinalJourneyVictory) {
              setSelectedStageId(null);
              setScreen('map');
            } else if (activeModeKind === 'normal') {
              setSelectedStageId(activeLevel?.stageId ?? null);
              setScreen('map');
            } else {
              handleNavigate('daily');
            }
          }}
        />
      )}

      <OfflineIndicator />
    </div>
  );
}
