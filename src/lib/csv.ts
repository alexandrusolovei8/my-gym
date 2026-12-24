const UTF8_BOM = String.fromCharCode(0xfeff);

export type CsvValue = string | number | boolean | null | undefined;

export interface CsvDialect {
  delimiter: ',' | ';';
  /** Mark used when writing numbers. */
  decimal: '.' | ',';
}

export const CSV_FORMATS = ['excel-es', 'standard'] as const;
export type CsvFormat = (typeof CSV_FORMATS)[number];

export const CSV_DIALECTS: Record<CsvFormat, CsvDialect> = {
  /** Excel with a Spanish (or most European) locale: `;` and decimal comma. */
  'excel-es': { delimiter: ';', decimal: ',' },
  /** RFC 4180, for other tools: `,` and decimal dot. */
  standard: { delimiter: ',', decimal: '.' },
};

export const isCsvFormat = (value: unknown): value is CsvFormat =>
  CSV_FORMATS.includes(value as CsvFormat);

/** Quotes a field when needed (delimiter, quote, newline) and doubles inner quotes. */
export function escapeCsvField(
  value: CsvValue,
  dialect: CsvDialect = CSV_DIALECTS.standard,
): string {
  if (value === null || value === undefined) return '';
  const text =
    typeof value === 'number' ? String(value).replace('.', dialect.decimal) : String(value);
  const needsQuotes = text.includes(dialect.delimiter) || /["\r\n]/.test(text);
  return needsQuotes ? `"${text.replaceAll('"', '""')}"` : text;
}

/** CSV with CRLF line endings and a UTF-8 BOM, so Excel opens accents correctly. */
export function toCsv(
  header: readonly string[],
  rows: readonly (readonly CsvValue[])[],
  dialect: CsvDialect = CSV_DIALECTS.standard,
): string {
  const lines = [header, ...rows].map((row) =>
    row.map((value) => escapeCsvField(value, dialect)).join(dialect.delimiter),
  );
  return `${UTF8_BOM}${lines.join('\r\n')}\r\n`;
}
