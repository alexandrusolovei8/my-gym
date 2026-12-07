const pad = (value: number): string => String(value).padStart(2, '0');

/** Local calendar day key, e.g. "2026-12-07". */
export function dayKey(timestamp: number): string {
  const date = new Date(timestamp);
  return `${String(date.getFullYear())}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Midnight (local) of the Monday of the week containing `timestamp`. */
export function startOfWeek(timestamp: number): number {
  const date = new Date(timestamp);
  date.setHours(0, 0, 0, 0);
  const daysSinceMonday = (date.getDay() + 6) % 7;
  date.setDate(date.getDate() - daysSinceMonday);
  return date.getTime();
}

export interface CalendarDay {
  key: string;
  day: number;
}

/**
 * Weeks of a month (Monday first). Days outside the month are `null` so the
 * grid always has 7 columns.
 */
export function monthGrid(year: number, month: number): (CalendarDay | null)[][] {
  const first = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const leading = (first.getDay() + 6) % 7;

  const cells: (CalendarDay | null)[] = Array.from({ length: leading }, () => null);
  for (let day = 1; day <= daysInMonth; day++) {
    cells.push({ key: dayKey(new Date(year, month, day).getTime()), day });
  }
  while (cells.length % 7 !== 0) cells.push(null);

  const weeks: (CalendarDay | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

/**
 * Consecutive weeks (Monday–Sunday) with at least one workout, ending this
 * week. The current week only adds to the streak: it does not break it until
 * it is over.
 */
export function weeklyStreak(workoutTimes: readonly number[], now: number): number {
  const weeks = new Set(workoutTimes.map(startOfWeek));
  const cursor = new Date(startOfWeek(now));
  if (!weeks.has(cursor.getTime())) cursor.setDate(cursor.getDate() - 7);

  let streak = 0;
  while (weeks.has(cursor.getTime())) {
    streak++;
    cursor.setDate(cursor.getDate() - 7);
  }
  return streak;
}
