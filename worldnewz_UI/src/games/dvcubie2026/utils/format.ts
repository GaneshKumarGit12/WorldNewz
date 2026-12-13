export function formatCubeValue(val: number): string {
  if (!Number.isFinite(val)) return "0";
  const rounded = Math.floor(val);
  if (rounded >= 1_000_000) {
    return `${(rounded / 1_000_000).toFixed(0)}M`;
  }
  if (rounded >= 1_000) {
    return `${(rounded / 1_000).toFixed(0)}K`;
  }
  return rounded.toString();
}

export function formatCompletionTime(ms: number | null | undefined): string {
  if (ms === null || ms === undefined || !Number.isFinite(ms) || ms <= 0) {
    return "--:--.--";
  }

  const totalMs = Math.max(0, Math.round(ms));
  const hours = Math.floor(totalMs / 3_600_000);
  const minutes = Math.floor((totalMs % 3_600_000) / 60_000);
  const seconds = Math.floor((totalMs % 60_000) / 1000);
  const centiseconds = Math.floor((totalMs % 1000) / 10);

  const mm = minutes.toString().padStart(2, "0");
  const ss = seconds.toString().padStart(2, "0");
  const cc = centiseconds.toString().padStart(2, "0");

  if (hours > 0) {
    return `${hours.toString().padStart(2, "0")}:${mm}:${ss}.${cc}`;
  }
  return `${mm}:${ss}.${cc}`;
}
