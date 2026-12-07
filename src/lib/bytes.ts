const formatter = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 });

/** 1536 -> "1,5 KB". */
export function formatBytes(bytes: number): string {
  const units = ['B', 'KB', 'MB', 'GB'] as const;
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit++;
  }
  return `${formatter.format(value)} ${units[unit] ?? 'B'}`;
}
