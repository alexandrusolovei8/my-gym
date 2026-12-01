/**
 * Normalises text for search: lower case, no diacritics, collapsed spaces.
 * "Press  Banca Inclinado" and "press banca inclinádo" both become "press banca inclinado".
 */
export function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/** Turns a name into a URL/id-safe slug: "Press de banca" -> "press-de-banca". */
export function slugify(value: string): string {
  return normalizeText(value)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Compares strings the way a Spanish speaker expects (accents, case). */
export function compareEs(a: string, b: string): number {
  return a.localeCompare(b, 'es', { sensitivity: 'base' });
}
