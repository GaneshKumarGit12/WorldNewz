import { useCallback, useEffect, useState } from "react";
import type { SkinId } from "../scene/types";
import { isSkinId } from "../scene/config";
import { getStoredFestiveFx, getStoredThemeId, type GameThemeId } from "../themes";

export interface Achievement {
  id: string;
  name: string;
  description: string;
  unlocked: boolean;
}

export interface Skin {
  id: SkinId;
  name: string;
  color: string;
  cost: number;
  unlocked: boolean;
  badge?: string;
}

const INITIAL_ACHIEVEMENTS: Achievement[] = [
  { id: "first_merge", name: "First Eat", description: "Collect your first block in the arena", unlocked: false },
  { id: "snake_grow", name: "Growth Spurt", description: "Create a tail chain of 3 blocks", unlocked: false },
  { id: "double_digit", name: "Double Digit", description: "Merge your head block to 16", unlocked: false },
  { id: "triple_digit", name: "Triple Digit", description: "Merge your head block to 128", unlocked: false },
  { id: "legendary_merge", name: "Arena Legend", description: "Merge your head block to 1024!", unlocked: false },
  { id: "gold_medal_merge", name: "Name with Goldmedal", description: "Reach a score of 500M and earn your Gold Medal!", unlocked: false },
];

const INITIAL_SKINS: Skin[] = [
  { id: "santa", name: "Santa Candy", color: "#dc2626", cost: 0, unlocked: true, badge: "FREE GIFT" },
  { id: "ny2027", name: "New Year 2027 Gold", color: "#fde047", cost: 0, unlocked: true, badge: "FREE GIFT" },
  { id: "frost", name: "Frost Crystal", color: "#38bdf8", cost: 150, unlocked: false, badge: "WINTER" },
  { id: "aurora", name: "Aurora Borealis", color: "#14b8a6", cost: 300, unlocked: false, badge: "2027" },
  { id: "default", name: "Classic Cubie", color: "#fde047", cost: 0, unlocked: true },
  { id: "neon", name: "Neon Cyber", color: "#06b6d4", cost: 100, unlocked: false },
  { id: "gold", name: "Golden Aura", color: "#fbbf24", cost: 250, unlocked: false },
  { id: "magma", name: "Volcanic Magma", color: "#dc2626", cost: 400, unlocked: false },
  { id: "matrix", name: "Matrix Code", color: "#10b981", cost: 500, unlocked: false },
];

export function useGameStorage(onToast: (msg: string) => void) {
  const [highScore, setHighScore] = useState<number>(() => {
    const saved = localStorage.getItem("dvcubie2026_highscore");
    const parsed = saved ? parseInt(saved, 10) : 0;
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  });

  const [bestCompletionTimeMs, setBestCompletionTimeMs] = useState<number | null>(() => {
    const saved = localStorage.getItem("dvcubie2026_best_ct_ms");
    const parsed = saved ? parseInt(saved, 10) : NaN;
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  });

  const [bestScorerName, setBestScorerName] = useState<string>(() => {
    return localStorage.getItem("dvcubie2026_best_name") || "";
  });

  const [coins, setCoins] = useState<number>(() => {
    const saved = localStorage.getItem("dvcubie_coins");
    const parsed = saved ? parseInt(saved, 10) : 150;
    return Number.isFinite(parsed) ? parsed : 150;
  });

  const [achievements, setAchievements] = useState<Achievement[]>(() => {
    const saved = localStorage.getItem("dvcubie2026_achievements");
    if (!saved) return INITIAL_ACHIEVEMENTS;
    try {
      const parsed = JSON.parse(saved) as Record<string, boolean>;
      return INITIAL_ACHIEVEMENTS.map((ach) => ({ ...ach, unlocked: !!parsed[ach.id] }));
    } catch {
      return INITIAL_ACHIEVEMENTS;
    }
  });

  const [skins, setSkins] = useState<Skin[]>(() => {
    const saved = localStorage.getItem("dvcubie_unlocked_skins");
    if (!saved) return INITIAL_SKINS;
    try {
      const unlockedIds = JSON.parse(saved) as string[];
      return INITIAL_SKINS.map((s) => ({
        ...s,
        unlocked: s.unlocked || unlockedIds.includes(s.id),
      }));
    } catch {
      return INITIAL_SKINS;
    }
  });

  const [equippedSkin, setEquippedSkin] = useState<SkinId>(() => {
    const saved = localStorage.getItem("dvcubie_equipped_skin");
    return isSkinId(saved) ? saved : "default";
  });

  const [themeId, setThemeIdState] = useState<GameThemeId>(() => getStoredThemeId());
  const [festiveFxEnabled, setFestiveFxState] = useState<boolean>(() => getStoredFestiveFx());

  const setThemeId = useCallback(
    (nextTheme: GameThemeId) => {
      setThemeIdState(nextTheme);
      localStorage.setItem("dvcubie_theme", nextTheme);
      const label =
        nextTheme === "christmas"
          ? "🎄 Christmas Magic theme active!"
          : nextTheme === "newyear2027"
            ? "🎆 New Year 2027 Gala theme active!"
            : "⚡ Classic V2 Neon theme active!";
      onToast(label);
    },
    [onToast]
  );

  const setFestiveFxEnabled = useCallback((enabled: boolean) => {
    setFestiveFxState(enabled);
    localStorage.setItem("dvcubie_festive_fx", enabled ? "true" : "false");
  }, []);

  const [hideSearch, setHideSearch] = useState<boolean>(
    () => localStorage.getItem("dvcubie_hide_search") !== "false"
  );
  const [hideBadges, setHideBadges] = useState<boolean>(
    () => localStorage.getItem("dvcubie_hide_badges") !== "false"
  );

  // Sync header visibility on mount without wiping user preferences on unmount
  useEffect(() => {
    window.dispatchEvent(new CustomEvent("dvcubie-settings-changed"));
  }, []);

  const updateHeaderSettings = useCallback((nextHideSearch: boolean, nextHideBadges: boolean) => {
    setHideSearch(nextHideSearch);
    setHideBadges(nextHideBadges);
    localStorage.setItem("dvcubie_hide_search", nextHideSearch ? "true" : "false");
    localStorage.setItem("dvcubie_hide_badges", nextHideBadges ? "true" : "false");
    window.dispatchEvent(new CustomEvent("dvcubie-settings-changed"));
  }, []);

  const saveHighScoreIfBetter = useCallback((candidateScore: number, completionTimeMs?: number | null) => {
    const saved = localStorage.getItem("dvcubie2026_highscore");
    const currentHigh = saved ? parseInt(saved, 10) || 0 : 0;
    const savedCt = localStorage.getItem("dvcubie2026_best_ct_ms");
    const currentBestCt = savedCt ? parseInt(savedCt, 10) || null : null;
    const validCt = completionTimeMs && completionTimeMs > 0 ? Math.round(completionTimeMs) : null;

    if (candidateScore > currentHigh) {
      localStorage.setItem("dvcubie2026_highscore", candidateScore.toString());
      setHighScore(candidateScore);
      if (validCt !== null) {
        localStorage.setItem("dvcubie2026_best_ct_ms", validCt.toString());
        setBestCompletionTimeMs(validCt);
      }
      // Clear previous best scorer name until this new personal best is submitted
      localStorage.removeItem("dvcubie2026_best_name");
      setBestScorerName("");
    } else if (
      candidateScore === currentHigh &&
      validCt !== null &&
      (currentBestCt === null || validCt < currentBestCt)
    ) {
      localStorage.setItem("dvcubie2026_best_ct_ms", validCt.toString());
      setBestCompletionTimeMs(validCt);
      localStorage.removeItem("dvcubie2026_best_name");
      setBestScorerName("");
    }
  }, []);

  const addCoins = useCallback((amount: number) => {
    setCoins((prev) => {
      const next = prev + amount;
      localStorage.setItem("dvcubie_coins", next.toString());
      return next;
    });
  }, []);

  const unlockAchievement = useCallback(
    (id: string) => {
      setAchievements((prev) => {
        const target = prev.find((ach) => ach.id === id);
        if (!target || target.unlocked) return prev;

        const updated = prev.map((ach) => (ach.id === id ? { ...ach, unlocked: true } : ach));
        const persistenceMap: Record<string, boolean> = {};
        updated.forEach((a) => {
          persistenceMap[a.id] = a.unlocked;
        });
        localStorage.setItem("dvcubie2026_achievements", JSON.stringify(persistenceMap));
        onToast(`🏆 Achievement Unlocked: ${target.name}!`);
        return updated;
      });
    },
    [onToast]
  );

  const buySkin = useCallback(
    (skin: Skin): boolean => {
      if (coins < skin.cost) {
        onToast("Not enough coins! Merge cubes in the arena to earn more.");
        return false;
      }

      const nextCoins = coins - skin.cost;
      setCoins(nextCoins);
      localStorage.setItem("dvcubie_coins", nextCoins.toString());

      const nextSkins = skins.map((s) => (s.id === skin.id ? { ...s, unlocked: true } : s));
      setSkins(nextSkins);

      const unlockedIds = nextSkins.filter((s) => s.unlocked).map((s) => s.id);
      localStorage.setItem("dvcubie_unlocked_skins", JSON.stringify(unlockedIds));
      onToast(`🎨 Unlocked Skin: ${skin.name}!`);
      return true;
    },
    [coins, skins, onToast]
  );

  const equipSkin = useCallback(
    (id: SkinId) => {
      setEquippedSkin(id);
      localStorage.setItem("dvcubie_equipped_skin", id);
      onToast("Skin equipped! Takes effect on your next match.");
    },
    [onToast]
  );

  const hasTutorialPlayed = useCallback(() => {
    return localStorage.getItem("dvcubie_tutorial_played") === "true";
  }, []);

  const markTutorialPlayed = useCallback(() => {
    localStorage.setItem("dvcubie_tutorial_played", "true");
  }, []);

  const getSubmittedName = useCallback(() => {
    return localStorage.getItem("dvcubie_submitted_name") || "";
  }, []);

  const saveSubmittedName = useCallback((name: string, runScore?: number, runCtMs?: number | null) => {
    localStorage.setItem("dvcubie_submitted_name", name);

    // Only associate this username with the device's personal best if this run actually matched/set it
    const savedHigh = parseInt(localStorage.getItem("dvcubie2026_highscore") || "0", 10) || 0;
    const savedBestCt = parseInt(localStorage.getItem("dvcubie2026_best_ct_ms") || "0", 10) || null;
    const matchedBestScore = runScore !== undefined && runScore >= savedHigh && savedHigh > 0;
    const matchedBestCt =
      savedBestCt === null ||
      (runCtMs !== undefined && runCtMs !== null && runCtMs > 0 && Math.round(runCtMs) <= savedBestCt);

    if (matchedBestScore && matchedBestCt) {
      localStorage.setItem("dvcubie2026_best_name", name);
      setBestScorerName(name);
    }
  }, []);

  return {
    highScore,
    bestCompletionTimeMs,
    bestScorerName,
    coins,
    achievements,
    skins,
    equippedSkin,
    themeId,
    festiveFxEnabled,
    hideSearch,
    hideBadges,
    setThemeId,
    setFestiveFxEnabled,
    updateHeaderSettings,
    saveHighScoreIfBetter,
    addCoins,
    unlockAchievement,
    buySkin,
    equipSkin,
    hasTutorialPlayed,
    markTutorialPlayed,
    getSubmittedName,
    saveSubmittedName,
  };
}
