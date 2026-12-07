const UTF8_BOM = String.fromCharCode(0xfeff);

export type CsvValue = string | number | boolean | null | undefined;

/** Quotes a field when needed (comma, quote, newline) and doubles inner quotes. */
export function escapeCsvField(value: CsvValue): string {
  if (value === null || value === undefined) return '';
  const text = String(value);
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

/**
 * RFC 4180 CSV with CRLF line endings and a UTF-8 BOM, so Excel opens
 * accents correctly.
 */
export function toCsv(header: readonly string[], rows: readonly (readonly CsvValue[])[]): string {
  const lines = [header, ...rows].map((row) => row.map(escapeCsvField).join(','));
  return `${UTF8_BOM}${lines.join('\r\n')}\r\n`;
}
