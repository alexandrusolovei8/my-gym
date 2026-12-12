/**
 * Formats the build identifier shown in Ajustes, e.g. "0f71e07 · 12 dic 2026".
 * An unknown or invalid date leaves just the commit.
 */
export function formatBuildInfo(commit: string, isoDate: string, locale = 'es-ES'): string {
  const date = new Date(isoDate);
  if (isoDate === '' || Number.isNaN(date.getTime())) return commit;
  const day = new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
  return `${commit} · ${day}`;
}

/** The running build, as injected at build time. */
export const buildInfo = formatBuildInfo(__APP_COMMIT__, __APP_COMMIT_DATE__);
