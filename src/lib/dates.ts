const WEEKDAYS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'] as const;
const MONTHS_SHORT = [
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'sept',
  'oct',
  'nov',
  'dic',
] as const;
const MONTHS_LONG = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
] as const;

const pad = (value: number): string => String(value).padStart(2, '0');

/** "mié 2 dic · 18:30" in the local time zone. */
export function formatWorkoutDate(timestamp: number): string {
  const date = new Date(timestamp);
  return `${WEEKDAYS[date.getDay()] ?? ''} ${String(date.getDate())} ${MONTHS_SHORT[date.getMonth()] ?? ''} · ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** "2 dic" in the local time zone. */
export function formatShortDate(timestamp: number): string {
  const date = new Date(timestamp);
  return `${String(date.getDate())} ${MONTHS_SHORT[date.getMonth()] ?? ''}`;
}

/** Stable key of the local month, e.g. "2026-12". */
export function monthKey(timestamp: number): string {
  const date = new Date(timestamp);
  return `${String(date.getFullYear())}-${pad(date.getMonth() + 1)}`;
}

/** "Diciembre de 2026". */
export function formatMonth(timestamp: number): string {
  const date = new Date(timestamp);
  const month = MONTHS_LONG[date.getMonth()] ?? '';
  return `${month.charAt(0).toUpperCase()}${month.slice(1)} de ${String(date.getFullYear())}`;
}

export interface MonthGroup<T> {
  key: string;
  label: string;
  items: T[];
}

/** Groups items (already sorted) by local month, keeping their order. */
export function groupByMonth<T>(
  items: readonly T[],
  getTime: (item: T) => number,
): MonthGroup<T>[] {
  const groups: MonthGroup<T>[] = [];
  for (const item of items) {
    const time = getTime(item);
    const key = monthKey(time);
    const last = groups.at(-1);
    if (last?.key === key) {
      last.items.push(item);
    } else {
      groups.push({ key, label: formatMonth(time), items: [item] });
    }
  }
  return groups;
}

/** Local time as the value of a `datetime-local` input: "2026-12-07T18:30". */
export function toDateTimeInput(timestamp: number): string {
  const date = new Date(timestamp);
  return `${String(date.getFullYear())}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** Reads a `datetime-local` value as local time; `undefined` if incomplete. */
export function fromDateTimeInput(value: string): number | undefined {
  const timestamp = new Date(value).getTime();
  return Number.isNaN(timestamp) || timestamp < 0 ? undefined : timestamp;
}
