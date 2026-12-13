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
