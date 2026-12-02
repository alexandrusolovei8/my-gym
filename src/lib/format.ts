const MS_PER_DAY = 86_400_000;

const weightFormatter = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 });

/** 62.5 -> "62,5"; 60 -> "60". */
export function formatWeight(kg: number): string {
  return weightFormatter.format(kg);
}

const pad = (value: number): string => String(value).padStart(2, '0');

/** 754_000 -> "12:34"; 3_754_000 -> "1:02:34". Negative values count as 0. */
export function formatDuration(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return hours > 0
    ? `${String(hours)}:${pad(minutes)}:${pad(seconds)}`
    : `${String(minutes)}:${pad(seconds)}`;
}

/** Calendar-day distance in the local time zone: "hoy", "ayer", "hace 4 días". */
export function formatDaysAgo(timestamp: number, now: number): string {
  const startOfDay = (value: number) => {
    const date = new Date(value);
    date.setHours(0, 0, 0, 0);
    return date.getTime();
  };
  const days = Math.round((startOfDay(now) - startOfDay(timestamp)) / MS_PER_DAY);
  if (days <= 0) return 'hoy';
  if (days === 1) return 'ayer';
  return `hace ${String(days)} días`;
}

/**
 * Parses user input that may use a comma as decimal separator ("62,5").
 * Returns `undefined` for empty or invalid input.
 */
export function parseDecimal(input: string): number | undefined {
  const normalized = input.trim().replace(',', '.');
  if (normalized === '') return undefined;
  const value = Number(normalized);
  return Number.isFinite(value) ? value : undefined;
}
