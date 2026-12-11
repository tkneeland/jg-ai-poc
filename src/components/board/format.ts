/** Median acknowledgment time as value + unit: 9s, 2m, 1.4h. Zero means no data yet. */
export function formatDuration(seconds: number): { value: string; unit?: string } {
  if (!seconds || seconds <= 0) return { value: "—" };
  if (seconds < 60) return { value: String(Math.round(seconds)), unit: "s" };
  if (seconds < 3600) return { value: String(Math.round(seconds / 60)), unit: "m" };
  return { value: (seconds / 3600).toFixed(1), unit: "h" };
}
