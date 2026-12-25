import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ThemeProvider } from "@mui/material/styles";
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import Typography from "@mui/material/Typography";
import IconButton from "@mui/material/IconButton";
import CloseIcon from "@mui/icons-material/Close";
import EmojiEventsIcon from "@mui/icons-material/EmojiEvents";
import { useNavigate } from "react-router-dom";
import Phaser from "phaser";
import DVCubie2026Scene from "./DVCubie2026Scene";
import type {
  ArenaRanking,
  BoosterActivatedPayload,
  BoosterTickPayload,
  BoosterType,
  CubeMergedPayload,
  GameCompletedPayload,
  MilestonePayload,
  SkinId,
  SnakeGrownPayload,
} from "./scene/types";
import { KEYFRAMES_CSS, TOKENS } from "./styles";
import { GAME_THEMES, createArcadeMuiTheme } from "./themes";
import { useGameAudio } from "./hooks/useGameAudio";
import { useGameStorage, type Skin } from "./hooks/useGameStorage";
import { useLeaderboard } from "./hooks/useLeaderboard";
import { FestiveBackdrop } from "./components/FestiveBackdrop";
import { MilestoneBanner, type MilestoneEvent } from "./components/MilestoneBanner";
import { ShareModal } from "./components/ShareModal";
import { HomeScreen } from "./screens/HomeScreen";
import { TutorialScreen } from "./screens/TutorialScreen";
import { GameplayHud } from "./screens/GameplayHud";
import { PauseOverlay } from "./screens/PauseOverlay";
import { GameOverScreen } from "./screens/GameOverScreen";
import { VictoryScreen, type VictoryData } from "./screens/VictoryScreen";
import { LeaderboardScreen } from "./screens/LeaderboardScreen";
import { ShopScreen } from "./screens/ShopScreen";
import { ProfileScreen } from "./screens/ProfileScreen";
import { SettingsDialog } from "./screens/SettingsDialog";
import { SEOMeta } from "../../seo/SEOMeta";
import { useKeywords } from "../../seo/useKeywords";

type ScreenState =
  | "home"
  | "tutorial"
  | "playing"
  | "paused"
  | "gameover"
  | "leaderboard"
  | "shop"
  | "profile"
  | "victory";

const DEFAULT_KEYWORDS = [
  "DVCubie2026",
  "Cubes 2048.io",
  "snake 2048 game",
  "merge cubes online",
  "Phaser arena game",
  "React snake game",
];

async function waitForOutfitFont(): Promise<void> {
  if (typeof document === "undefined" || !("fonts" in document)) return;
  try {
    await Promise.race([
      document.fonts.load('900 20px "Outfit"').then(() => document.fonts.ready),
      new Promise<void>((resolve) => setTimeout(resolve, 400)),
    ]);
  } catch {
    // Fallback gracefully to system sans-serif
  }
}

const GameWrapper: React.FC = () => {
  const gameContainerRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Phaser.Game | null>(null);
  const isStartingRef = useRef<boolean>(false);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const milestoneTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const launchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mountedRef = useRef<boolean>(true);
  const navigate = useNavigate();

  const [currentScreen, setCurrentScreen] = useState<ScreenState>("home");
  const [score, setScore] = useState<number>(4);
  const [elapsedTimeMs, setElapsedTimeMs] = useState<number>(0);
  const [boostCooldown, setBoostCooldown] = useState<number>(100);
  const [showSettingsDialog, setShowSettingsDialog] = useState<boolean>(false);
  const [showShareModal, setShowShareModal] = useState<boolean>(false);
  const [milestone, setMilestone] = useState<MilestoneEvent | null>(null);
  const [username, setUsername] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [victoryData, setVictoryData] = useState<VictoryData | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [nextCube, setNextCube] = useState<number>(2);
  const [leaderboardTab, setLeaderboardTab] = useState<number>(0);
  const [arenaRankings, setArenaRankings] = useState<ArenaRanking[]>([]);
  const [activeBooster, setActiveBooster] = useState<{ type: BoosterType; time: number } | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 3000);
  }, []);

  const audio = useGameAudio(currentScreen === "playing");
  const storage = useGameStorage(showToast);
  const { leaderboard, leaderboardLoading, fetchLeaderboard, submitScore } = useLeaderboard();

  const activeTheme = GAME_THEMES[storage.themeId];
  const dynamicMuiTheme = useMemo(() => createArcadeMuiTheme(storage.themeId), [storage.themeId]);

  const showMilestone = useCallback((event: MilestoneEvent) => {
    setMilestone(event);
    if (milestoneTimerRef.current) {
      clearTimeout(milestoneTimerRef.current);
    }
    milestoneTimerRef.current = setTimeout(() => {
      setMilestone(null);
      milestoneTimerRef.current = null;
    }, 2700);
  }, []);

  const dynamicKeywordsData = useKeywords("gaming");
  const combinedKeywords = dynamicKeywordsData
    ? [
        ...new Set([
          ...DEFAULT_KEYWORDS,
          ...dynamicKeywordsData.primary,
          ...dynamicKeywordsData.longtail,
          ...dynamicKeywordsData.trending,
        ]),
      ]
    : DEFAULT_KEYWORDS;

  const destroyPhaserGame = useCallback(() => {
    isStartingRef.current = false;
    if (launchTimerRef.current) {
      clearTimeout(launchTimerRef.current);
      launchTimerRef.current = null;
    }
    if (gameRef.current) {
      gameRef.current.destroy(true);
      gameRef.current = null;
    }
    if (gameContainerRef.current) {
      gameContainerRef.current.innerHTML = "";
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      destroyPhaserGame();
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
        toastTimerRef.current = null;
      }
      if (milestoneTimerRef.current) {
        clearTimeout(milestoneTimerRef.current);
        milestoneTimerRef.current = null;
      }
    };
  }, [destroyPhaserGame]);

  // Keep Global Top Scorer & Leaderboard fresh whenever returning to Home or Leaderboard
  useEffect(() => {
    if (currentScreen === "home" || currentScreen === "leaderboard") {
      void fetchLeaderboard();
    }
  }, [currentScreen, fetchLeaderboard]);

  const startPhaserGame = useCallback(async () => {
    if (gameRef.current || isStartingRef.current || !gameContainerRef.current) return;
    isStartingRef.current = true;

    await waitForOutfitFont();
    if (!mountedRef.current || !isStartingRef.current || gameRef.current || !gameContainerRef.current) {
      isStartingRef.current = false;
      return;
    }

    gameContainerRef.current.innerHTML = "";
    const width = gameContainerRef.current.clientWidth || 400;
    const height = gameContainerRef.current.clientHeight || 500;

    const config: Phaser.Types.Core.GameConfig = {
      type: Phaser.AUTO,
      width,
      height,
      parent: gameContainerRef.current,
      backgroundColor: activeTheme.arenaBgHex,
      scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.CENTER_BOTH,
      },
      physics: {
        default: "arcade",
        arcade: { gravity: { x: 0, y: 0 }, debug: false },
      },
      scene: [DVCubie2026Scene],
    };

    const game = new Phaser.Game(config);
    gameRef.current = game;
    isStartingRef.current = false;

    game.events.on("score-changed", (newScore: number) => {
      setScore(newScore);
    });

    game.events.on("boost-cooldown-changed", (cooldown: number) => {
      setBoostCooldown(cooldown);
    });

    game.events.on("elapsed-time-changed", (ms: number) => {
      setElapsedTimeMs(ms);
    });

    game.events.on("toast-alert", showToast);

    game.events.on("next-cube-changed", (val: number) => {
      setNextCube(val);
    });

    game.events.on("arena-rankings-updated", (rankings: ArenaRanking[]) => {
      setArenaRankings(rankings);
    });

    game.events.on("booster-activated", (data: BoosterActivatedPayload) => {
      setActiveBooster({ type: data.type, time: data.duration });
      audio.playSound("merge");
    });

    game.events.on("booster-tick", (data: BoosterTickPayload) => {
      setActiveBooster({ type: data.type, time: data.time });
    });

    game.events.on("booster-deactivated", () => {
      setActiveBooster(null);
    });

    game.events.on("coin-earned", (amt: number) => {
      storage.addCoins(amt);
    });

    game.events.on("snake-grown", (data: SnakeGrownPayload) => {
      if (data.tailLength >= 3) {
        storage.unlockAchievement("snake_grow");
      }
    });

    game.events.on("milestone-reached", (data: MilestonePayload) => {
      audio.playSound("upgrade");
      showMilestone(data);
    });

    game.events.on("cube-merged", (data: CubeMergedPayload) => {
      audio.playSound("merge");
      storage.unlockAchievement("first_merge");
      if (data.mergedValue >= 16) storage.unlockAchievement("double_digit");
      if (data.mergedValue >= 128) storage.unlockAchievement("triple_digit");
      if (data.mergedValue >= 1024) storage.unlockAchievement("legendary_merge");
      if (data.mergedValue >= 500_000_000) storage.unlockAchievement("gold_medal_merge");
      audio.vibrate(40);
    });

    // Preserves true final score and exact completion time on Game Over
    game.events.on("game-over", (finalScore: number, runTimeMs?: number) => {
      audio.playSound("gameover");
      setActiveBooster(null);
      setScore(finalScore);
      const validTimeMs = typeof runTimeMs === "number" && runTimeMs > 0 ? Math.round(runTimeMs) : 0;
      if (validTimeMs > 0) {
        setElapsedTimeMs(validTimeMs);
      }
      storage.saveHighScoreIfBetter(finalScore, validTimeMs > 0 ? validTimeMs : null);
      setCurrentScreen("gameover");
      destroyPhaserGame();
    });

    // Only updates player's Best Score, CT & Gold Medal when isPlayer === true!
    game.events.on("game-completed", (data: GameCompletedPayload) => {
      audio.playSound(data.isPlayer ? "upgrade" : "gameover");
      setActiveBooster(null);
      const completedMs = data.completionTimeMs > 0 ? Math.round(data.completionTimeMs) : 0;
      if (completedMs > 0) {
        setElapsedTimeMs(completedMs);
      }
      if (data.isPlayer) {
        setScore(data.finalScore);
        storage.saveHighScoreIfBetter(data.finalScore, completedMs > 0 ? completedMs : null);
        storage.unlockAchievement("gold_medal_merge");
      } else {
        const safePlayerScore = Math.max(2, data.playerScore || 4);
        setScore(safePlayerScore);
        storage.saveHighScoreIfBetter(safePlayerScore, completedMs > 0 ? completedMs : null);
      }
      setVictoryData({
        winnerName: data.winnerName,
        isPlayer: data.isPlayer,
        score: data.isPlayer ? data.finalScore : data.playerScore,
        completionTimeMs: completedMs,
      });
      setCurrentScreen("victory");
      destroyPhaserGame();
    });
  }, [activeTheme.arenaBgHex, audio, destroyPhaserGame, showMilestone, showToast, storage]);

  const launchGame = useCallback(() => {
    destroyPhaserGame();
    storage.markTutorialPlayed();
    setScore(4);
    setElapsedTimeMs(0);
    setBoostCooldown(100);
    setActiveBooster(null);
    setVictoryData(null);
    setCurrentScreen("playing");
    launchTimerRef.current = setTimeout(() => {
      void startPhaserGame();
    }, 80);
  }, [destroyPhaserGame, startPhaserGame, storage]);

  const handlePlayClick = useCallback(() => {
    audio.playSound("click");
    if (!storage.hasTutorialPlayed()) {
      setCurrentScreen("tutorial");
    } else {
      launchGame();
    }
  }, [audio, launchGame, storage]);

  const handlePause = useCallback(() => {
    if (gameRef.current) {
      audio.playSound("click");
      gameRef.current.scene.pause("DVCubie2026Scene");
      setCurrentScreen("paused");
    }
  }, [audio]);

  const handleResume = useCallback(() => {
    if (gameRef.current) {
      audio.playSound("click");
      gameRef.current.scene.resume("DVCubie2026Scene");
      setCurrentScreen("playing");
    }
  }, [audio]);

  const handleRestart = useCallback(() => {
    audio.playSound("click");
    launchGame();
  }, [audio, launchGame]);

  const handleExitToSite = useCallback(() => {
    audio.playSound("click");
    destroyPhaserGame();
    setCurrentScreen("home");
    navigate("/");
  }, [audio, destroyPhaserGame, navigate]);

  const handleBackToGameMenu = useCallback(() => {
    audio.playSound("click");
    destroyPhaserGame();
    setActiveBooster(null);
    setCurrentScreen("home");
  }, [audio, destroyPhaserGame]);

  const handleBuySkin = useCallback(
    (skin: Skin) => {
      const unlocked = storage.buySkin(skin);
      if (unlocked) {
        audio.playSound("upgrade");
      }
    },
    [audio, storage]
  );

  const handleEquipSkin = useCallback(
    (id: SkinId) => {
      audio.playSound("click");
      storage.equipSkin(id);
    },
    [audio, storage]
  );

  const handleSubmitScore = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      const trimmed = username.trim();
      if (!trimmed || isSubmitting) return;

      setIsSubmitting(true);
      try {
        const runTimeMs =
          victoryData?.completionTimeMs && victoryData.completionTimeMs > 0
            ? victoryData.completionTimeMs
            : elapsedTimeMs > 0
              ? elapsedTimeMs
              : null;
        await submitScore(trimmed, score, runTimeMs);
        showToast("🚀 Score & Completed Time uploaded!");
        storage.saveSubmittedName(trimmed, score, runTimeMs);
        setUsername("");
        setLeaderboardTab(0);
        setCurrentScreen("leaderboard");
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : "Failed to submit score";
        showToast(`⚠️ ${message}`);
      } finally {
        setIsSubmitting(false);
      }
    },
    [elapsedTimeMs, isSubmitting, score, showToast, storage, submitScore, username, victoryData]
  );

  const handleMobileBoostStart = useCallback(() => {
    const scene = gameRef.current?.scene.keys.DVCubie2026Scene as DVCubie2026Scene | undefined;
    scene?.setMobileBoost(true);
  }, []);

  const handleMobileBoostEnd = useCallback(() => {
    const scene = gameRef.current?.scene.keys.DVCubie2026Scene as DVCubie2026Scene | undefined;
    scene?.setMobileBoost(false);
  }, []);

  const handleToggleFestiveFx = useCallback(
    (checked: boolean) => {
      storage.setFestiveFxEnabled(checked);
      const scene = gameRef.current?.scene.keys.DVCubie2026Scene as DVCubie2026Scene | undefined;
      scene?.setFestiveFx(checked);
    },
    [storage]
  );

  const shareCardData = useMemo(() => {
    const isEndScreen = currentScreen === "gameover" || currentScreen === "victory";
    const unlockedCount = storage.achievements.filter((a) => a.unlocked).length;
    return {
      playerName: storage.bestScorerName || storage.getSubmittedName() || "Arena Player",
      score: isEndScreen ? score : storage.highScore,
      highScore: storage.highScore,
      completionTimeMs: isEndScreen
        ? (victoryData?.completionTimeMs || elapsedTimeMs || storage.bestCompletionTimeMs)
        : storage.bestCompletionTimeMs,
      achievementsUnlocked: unlockedCount,
      achievementsTotal: storage.achievements.length,
      themeId: storage.themeId,
      isChampion: Boolean(
        victoryData?.isPlayer ||
          (isEndScreen ? score >= 500_000_000 : storage.highScore >= 500_000_000)
      ),
    };
  }, [currentScreen, elapsedTimeMs, score, storage, victoryData]);

  return (
    <ThemeProvider theme={dynamicMuiTheme}>
      <style>{KEYFRAMES_CSS}</style>
      <SEOMeta
        title="DVCubie2026 — Christmas & Happy New Year 2027 Snake Arena"
        description="Celebrate Christmas & Happy New Year 2027 in DVCubie2026 Snake Arena! Switch festive themes, unlock holiday 3D cube skins, beat 550M speedrun records, and share your score card."
        keywords={combinedKeywords}
        ogType="website"
      />

      <Box
        sx={{
          position: "fixed",
          inset: 0,
          zIndex: 1300,
          backgroundColor: activeTheme.pageBg,
          backgroundImage: activeTheme.pageGradient,
          backgroundSize: "100% 100%, 100% 100%, 100% 100%, 48px 48px, 48px 48px",
          color: TOKENS.textPrimary,
          p: { xs: 0, sm: 2 },
          fontFamily: TOKENS.fontDisplay,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          overflow: "hidden",
          transition: "background-color 0.35s ease",
        }}
      >
        <Card
          sx={{
            width: "100%",
            maxWidth: { xs: "100%", sm: "768px", md: "1024px", lg: "1140px" },
            height: { xs: "100vh", sm: "min(860px, 94vh)", lg: "min(900px, 94vh)" },
            maxHeight: "100vh",
            background: activeTheme.shellGradient,
            backdropFilter: "blur(20px)",
            border: { xs: "none", sm: `1.5px solid ${activeTheme.borderGlow}` },
            borderRadius: { xs: 0, sm: "24px" },
            boxShadow: {
              xs: "none",
              sm: `0 24px 64px rgba(0, 0, 0, 0.65), 0 0 42px ${activeTheme.borderGlow}, inset 0 1px 0 rgba(255, 255, 255, 0.08)`,
            },
            display: "flex",
            flexDirection: "column",
            position: "relative",
            overflow: "hidden",
            p: { xs: 1, sm: 2, md: 2.5 },
            zIndex: 10,
          }}
        >
          {/* Ambient Festive Decorative Lights & Gentle Snowfall / Gold Starlight */}
          <FestiveBackdrop
            themeId={storage.themeId}
            enabled={storage.festiveFxEnabled}
            isPlaying={currentScreen === "playing"}
          />

          {/* Celebratory Milestone Pop Banner */}
          <MilestoneBanner milestone={milestone} />
          {/* Close / Exit to Site floating button */}
          {currentScreen !== "playing" && (
            <IconButton
              id="cabinet-exit-btn"
              onClick={handleExitToSite}
              sx={{
                position: "absolute",
                top: 14,
                right: 14,
                color: TOKENS.textSecondary,
                bgcolor: "rgba(255,255,255,0.06)",
                border: "1px solid rgba(255,255,255,0.12)",
                zIndex: 1000,
                "&:hover": {
                  color: "#f43f5e",
                  bgcolor: "rgba(244,63,94,0.15)",
                  borderColor: "#f43f5e",
                },
              }}
              aria-label="Exit Game"
            >
              <CloseIcon />
            </IconButton>
          )}

          {/* Toast Alert (top-center, non-blocking) */}
          {toastMessage && (
            <Box
              sx={{
                position: "fixed",
                top: 18,
                left: "50%",
                transform: "translateX(-50%)",
                zIndex: 2500,
                pointerEvents: "none",
                maxWidth: "90vw",
                background: "linear-gradient(135deg, #f43f5e, #a855f7)",
                borderRadius: "12px",
                px: 2.5,
                py: 1.25,
                boxShadow: "0 10px 30px rgba(168, 85, 247, 0.45)",
                display: "flex",
                alignItems: "center",
                gap: 1.2,
              }}
            >
              <EmojiEventsIcon sx={{ color: "#fff" }} />
              <Typography variant="body2" fontWeight={700} sx={{ color: "#fff" }}>
                {toastMessage}
              </Typography>
            </Box>
          )}

          {currentScreen === "home" && (
            <HomeScreen
              themeId={storage.themeId}
              highScore={storage.highScore}
              coins={storage.coins}
              bestCompletionTimeMs={storage.bestCompletionTimeMs}
              topScorer={leaderboard.length > 0 ? leaderboard[0] : null}
              bestScorerName={storage.bestScorerName}
              onSelectTheme={(nextTheme) => {
                audio.playSound("click");
                storage.setThemeId(nextTheme);
              }}
              onPlay={handlePlayClick}
              onOpenShop={() => {
                audio.playSound("click");
                setCurrentScreen("shop");
              }}
              onOpenLeaderboard={() => {
                audio.playSound("click");
                setCurrentScreen("leaderboard");
              }}
              onOpenProfile={() => {
                audio.playSound("click");
                setCurrentScreen("profile");
              }}
              onOpenSettings={() => {
                audio.playSound("click");
                setShowSettingsDialog(true);
              }}
              onOpenTutorial={() => {
                audio.playSound("click");
                setCurrentScreen("tutorial");
              }}
              onOpenShare={() => {
                audio.playSound("click");
                setShowShareModal(true);
              }}
            />
          )}

          {currentScreen === "tutorial" && <TutorialScreen onStart={launchGame} />}

          {(currentScreen === "playing" || currentScreen === "paused") && (
            <GameplayHud
              gameContainerRef={gameContainerRef}
              score={score}
              highScore={storage.highScore}
              elapsedTimeMs={elapsedTimeMs}
              boostCooldown={boostCooldown}
              nextCube={nextCube}
              arenaRankings={arenaRankings}
              activeBooster={activeBooster}
              onPause={handlePause}
              onMobileBoostStart={handleMobileBoostStart}
              onMobileBoostEnd={handleMobileBoostEnd}
            />
          )}

          {currentScreen === "paused" && (
            <PauseOverlay
              soundEnabled={audio.soundEnabled}
              musicEnabled={audio.musicEnabled}
              vibrationEnabled={audio.vibrationEnabled}
              festiveFxEnabled={storage.festiveFxEnabled}
              onToggleSound={audio.setSoundEnabled}
              onToggleMusic={audio.setMusicEnabled}
              onToggleVibration={audio.setVibrationEnabled}
              onToggleFestiveFx={handleToggleFestiveFx}
              onResume={handleResume}
              onRestart={handleRestart}
              onMainMenu={handleBackToGameMenu}
            />
          )}

          {currentScreen === "gameover" && (
            <GameOverScreen
              score={score}
              highScore={storage.highScore}
              completionTimeMs={elapsedTimeMs}
              username={username}
              isSubmitting={isSubmitting}
              onUsernameChange={setUsername}
              onSubmitScore={handleSubmitScore}
              onRetry={handlePlayClick}
              onHome={handleBackToGameMenu}
              onOpenShare={() => {
                audio.playSound("click");
                setShowShareModal(true);
              }}
            />
          )}

          {currentScreen === "victory" && victoryData && (
            <VictoryScreen
              victoryData={victoryData}
              score={score}
              highScore={storage.highScore}
              completionTimeMs={elapsedTimeMs}
              username={username}
              isSubmitting={isSubmitting}
              onUsernameChange={setUsername}
              onSubmitScore={handleSubmitScore}
              onPlayAgain={handleRestart}
              onHome={handleBackToGameMenu}
              onOpenShare={() => {
                audio.playSound("click");
                setShowShareModal(true);
              }}
            />
          )}

          {currentScreen === "leaderboard" && (
            <LeaderboardScreen
              leaderboard={leaderboard}
              loading={leaderboardLoading}
              activeTab={leaderboardTab}
              score={score}
              highScore={storage.highScore}
              bestCompletionTimeMs={storage.bestCompletionTimeMs}
              bestScorerName={storage.bestScorerName}
              submittedName={storage.getSubmittedName()}
              onTabChange={setLeaderboardTab}
              onSync={() => void fetchLeaderboard()}
              onBack={() => setCurrentScreen("home")}
            />
          )}

          {currentScreen === "shop" && (
            <ShopScreen
              coins={storage.coins}
              skins={storage.skins}
              equippedSkin={storage.equippedSkin}
              onBuySkin={handleBuySkin}
              onEquipSkin={handleEquipSkin}
              onBack={() => setCurrentScreen("home")}
            />
          )}

          {currentScreen === "profile" && (
            <ProfileScreen
              highScore={storage.highScore}
              coins={storage.coins}
              bestCompletionTimeMs={storage.bestCompletionTimeMs}
              achievements={storage.achievements}
              onOpenShare={() => {
                audio.playSound("click");
                setShowShareModal(true);
              }}
              onBack={() => setCurrentScreen("home")}
            />
          )}
        </Card>
      </Box>

      <SettingsDialog
        open={showSettingsDialog}
        themeId={storage.themeId}
        festiveFxEnabled={storage.festiveFxEnabled}
        hideSearch={storage.hideSearch}
        hideBadges={storage.hideBadges}
        onSelectTheme={(nextTheme) => {
          audio.playSound("click");
          storage.setThemeId(nextTheme);
        }}
        onToggleFestiveFx={handleToggleFestiveFx}
        onToggleSearch={(checked) => storage.updateHeaderSettings(checked, storage.hideBadges)}
        onToggleBadges={(checked) => storage.updateHeaderSettings(storage.hideSearch, checked)}
        onClose={() => setShowSettingsDialog(false)}
      />

      <ShareModal
        open={showShareModal}
        data={shareCardData}
        onClose={() => setShowShareModal(false)}
        onToast={showToast}
      />
    </ThemeProvider>
  );
};

export default GameWrapper;
