import { useCallback, useEffect, useRef, useState } from "react";

export type SoundEffectType = "click" | "merge" | "gameover" | "upgrade";

type WebkitWindow = Window & {
  webkitAudioContext?: typeof AudioContext;
};

export function useGameAudio(isPlaying: boolean) {
  const [soundEnabled, setSoundEnabledState] = useState<boolean>(
    () => localStorage.getItem("dvcubie_sound") !== "false"
  );
  const [musicEnabled, setMusicEnabledState] = useState<boolean>(
    () => localStorage.getItem("dvcubie_music") !== "false"
  );
  const [vibrationEnabled, setVibrationEnabledState] = useState<boolean>(
    () => localStorage.getItem("dvcubie_vibration") !== "false"
  );

  // Refs prevent stale closures inside Phaser game event listeners
  const soundRef = useRef<boolean>(soundEnabled);
  const musicRef = useRef<boolean>(musicEnabled);
  const vibrationRef = useRef<boolean>(vibrationEnabled);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const musicIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const getAudioContext = useCallback((): AudioContext | null => {
    try {
      if (!audioCtxRef.current || audioCtxRef.current.state === "closed") {
        const AudioCtx = window.AudioContext || (window as WebkitWindow).webkitAudioContext;
        if (!AudioCtx) return null;
        audioCtxRef.current = new AudioCtx();
      }
      if (audioCtxRef.current.state === "suspended") {
        void audioCtxRef.current.resume().catch(() => {
          // Suspended until next user gesture
        });
      }
      return audioCtxRef.current;
    } catch {
      return null;
    }
  }, []);

  const setSoundEnabled = useCallback((enabled: boolean) => {
    soundRef.current = enabled;
    setSoundEnabledState(enabled);
    localStorage.setItem("dvcubie_sound", enabled ? "true" : "false");
  }, []);

  const setMusicEnabled = useCallback((enabled: boolean) => {
    musicRef.current = enabled;
    setMusicEnabledState(enabled);
    localStorage.setItem("dvcubie_music", enabled ? "true" : "false");
  }, []);

  const setVibrationEnabled = useCallback((enabled: boolean) => {
    vibrationRef.current = enabled;
    setVibrationEnabledState(enabled);
    localStorage.setItem("dvcubie_vibration", enabled ? "true" : "false");
  }, []);

  const playSound = useCallback(
    (type: SoundEffectType) => {
      if (!soundRef.current) return;
      const ctx = getAudioContext();
      if (!ctx) return;

      try {
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);

        if (type === "click") {
          osc.type = "sine";
          osc.frequency.setValueAtTime(400, now);
          gain.gain.setValueAtTime(0.04, now);
          gain.gain.linearRampToValueAtTime(0.001, now + 0.05);
          osc.start(now);
          osc.stop(now + 0.05);
        } else if (type === "merge") {
          osc.type = "triangle";
          osc.frequency.setValueAtTime(330, now);
          osc.frequency.exponentialRampToValueAtTime(660, now + 0.12);
          gain.gain.setValueAtTime(0.08, now);
          gain.gain.linearRampToValueAtTime(0.001, now + 0.12);
          osc.start(now);
          osc.stop(now + 0.12);
        } else if (type === "gameover") {
          osc.type = "sawtooth";
          osc.frequency.setValueAtTime(160, now);
          osc.frequency.linearRampToValueAtTime(50, now + 0.45);
          gain.gain.setValueAtTime(0.11, now);
          gain.gain.linearRampToValueAtTime(0.001, now + 0.45);
          osc.start(now);
          osc.stop(now + 0.45);
        } else if (type === "upgrade") {
          osc.type = "sine";
          osc.frequency.setValueAtTime(520, now);
          osc.frequency.setValueAtTime(780, now + 0.08);
          gain.gain.setValueAtTime(0.09, now);
          gain.gain.linearRampToValueAtTime(0.001, now + 0.25);
          osc.start(now);
          osc.stop(now + 0.25);
        }
      } catch {
        // Ignore transient Web Audio errors
      }
    },
    [getAudioContext]
  );

  const vibrate = useCallback((durationMs = 40) => {
    if (!vibrationRef.current) return;
    if (typeof window !== "undefined" && window.navigator && typeof window.navigator.vibrate === "function") {
      try {
        window.navigator.vibrate(durationMs);
      } catch {
        // Ignore unsupported haptics
      }
    }
  }, []);

  // Ambient synth chord loop while playing
  useEffect(() => {
    const playAmbientNote = () => {
      if (!musicRef.current) return;
      const ctx = getAudioContext();
      if (!ctx || ctx.state !== "running") return;

      try {
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.type = "sine";
        const notes = [130.81, 164.81, 196.0, 220.0]; // C3, E3, G3, A3
        const freq = notes[Math.floor(Math.random() * notes.length)];

        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.012, now);
        gain.gain.linearRampToValueAtTime(0.001, now + 1.8);

        osc.start(now);
        osc.stop(now + 1.8);
      } catch {
        // Ignore
      }
    };

    if (isPlaying && musicEnabled) {
      musicIntervalRef.current = setInterval(playAmbientNote, 2800);
    }

    return () => {
      if (musicIntervalRef.current) {
        clearInterval(musicIntervalRef.current);
        musicIntervalRef.current = null;
      }
    };
  }, [isPlaying, musicEnabled, getAudioContext]);

  // Close reused AudioContext cleanly on unmount
  useEffect(() => {
    return () => {
      if (audioCtxRef.current && audioCtxRef.current.state !== "closed") {
        void audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
    };
  }, []);

  return {
    soundEnabled,
    musicEnabled,
    vibrationEnabled,
    setSoundEnabled,
    setMusicEnabled,
    setVibrationEnabled,
    playSound,
    vibrate,
  };
}
