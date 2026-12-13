import { useCallback, useEffect, useState } from "react";
import { HubConnectionBuilder, HubConnectionState, type HubConnection } from "@microsoft/signalr";
import { apiClient } from "../../../api/apiClient";

export interface LeaderboardScore {
  id: number;
  username: string;
  points: number;
  completionTimeMs?: number | null;
  createdAt: string;
}

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "https://worldnewz.onrender.com/api";
const HUB_URL = API_BASE_URL.replace("/api", "") + "/hubs/leaderboard";

export function useLeaderboard() {
  const [leaderboard, setLeaderboard] = useState<LeaderboardScore[]>([]);
  const [leaderboardLoading, setLeaderboardLoading] = useState<boolean>(false);

  const fetchLeaderboard = useCallback(async () => {
    setLeaderboardLoading(true);
    try {
      const res = await apiClient.get<LeaderboardScore[]>("/game/leaderboard", {
        params: { _t: Date.now() },
        headers: { "Cache-Control": "no-cache", Pragma: "no-cache" },
      });
      setLeaderboard(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error("Failed to fetch leaderboard:", err);
    } finally {
      setLeaderboardLoading(false);
    }
  }, []);

  const submitScore = useCallback(
    async (username: string, points: number, completionTimeMs?: number | null) => {
      const cleanName = username.trim();
      const validTimeMs =
        completionTimeMs !== undefined && completionTimeMs !== null && completionTimeMs > 0
          ? Math.round(completionTimeMs)
          : null;
      const payload: { username: string; points: number; completionTimeMs?: number } = {
        username: cleanName,
        points,
      };
      if (validTimeMs !== null) {
        payload.completionTimeMs = validTimeMs;
      }
      const res = await apiClient.post<{ success?: boolean; score?: LeaderboardScore }>("/game/score", payload);

      // Optimistically merge & sort so Top Scorer updates immediately without waiting on network cache
      const created = res.data?.score;
      const newEntry: LeaderboardScore = {
        id: created?.id ?? Date.now(),
        username: created?.username ?? cleanName,
        points: created?.points ?? points,
        completionTimeMs: created?.completionTimeMs ?? validTimeMs,
        createdAt: created?.createdAt ?? new Date().toISOString(),
      };
      setLeaderboard((prev) => {
        const next = [...prev.filter((r) => r.id !== newEntry.id), newEntry];
        next.sort((a, b) => {
          if (b.points !== a.points) return b.points - a.points;
          const aHasCt = Boolean(a.completionTimeMs && a.completionTimeMs > 0);
          const bHasCt = Boolean(b.completionTimeMs && b.completionTimeMs > 0);
          if (aHasCt !== bHasCt) return aHasCt ? -1 : 1;
          if (aHasCt && bHasCt && a.completionTimeMs !== b.completionTimeMs) {
            return (a.completionTimeMs as number) - (b.completionTimeMs as number);
          }
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        });
        return next.slice(0, 10);
      });

      await fetchLeaderboard();
    },
    [fetchLeaderboard]
  );

  useEffect(() => {
    let cancelled = false;
    let fallbackInterval: ReturnType<typeof setInterval> | null = null;
    let connection: HubConnection | null = null;

    void fetchLeaderboard();

    const startSignalR = async () => {
      const hubUrlClean = HUB_URL.startsWith("/") ? window.location.origin + HUB_URL : HUB_URL;
      const conn = new HubConnectionBuilder()
        .withUrl(hubUrlClean)
        .withAutomaticReconnect()
        .build();
      connection = conn;

      conn.on("UpdateLeaderboard", () => {
        if (!cancelled) {
          void fetchLeaderboard();
        }
      });

      try {
        await conn.start();
        if (cancelled && conn.state !== HubConnectionState.Disconnected) {
          await conn.stop().catch(() => {});
        }
      } catch (err) {
        if (cancelled) return;
        console.warn("SignalR unavailable, using 30s polling fallback:", err);
        fallbackInterval = setInterval(() => {
          void fetchLeaderboard();
        }, 30000);
      }
    };

    void startSignalR();

    return () => {
      cancelled = true;
      if (fallbackInterval) {
        clearInterval(fallbackInterval);
        fallbackInterval = null;
      }
      if (connection) {
        connection.off("UpdateLeaderboard");
        if (connection.state !== HubConnectionState.Disconnected) {
          void connection.stop().catch(() => {});
        }
      }
    };
  }, [fetchLeaderboard]);

  return {
    leaderboard,
    leaderboardLoading,
    fetchLeaderboard,
    submitScore,
  };
}
