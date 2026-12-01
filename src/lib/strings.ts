/**
 * Centralised UI copy (Spanish). Keeping strings here makes a future i18n
 * migration a matter of swapping this module for a translation layer.
 */
export const strings = {
  appName: 'GymLog',
  tagline: 'Registra tus entrenamientos, incluso sin conexión.',
  catalogLoading: 'Cargando catálogo…',
  catalogCount: (count: number): string =>
    count === 1 ? '1 ejercicio en el catálogo' : `${String(count)} ejercicios en el catálogo`,
} as const;
