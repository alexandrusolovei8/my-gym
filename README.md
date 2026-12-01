# GymLog

> PWA **offline-first** para registrar entrenamientos de gimnasio y seguir el progreso. Pensada para
> usarse con una mano, de pie, entre series.

[![CI](https://github.com/alexandrusolovei8/my-gym/actions/workflows/ci.yml/badge.svg)](https://github.com/alexandrusolovei8/my-gym/actions/workflows/ci.yml)

GymLog es una app personal que uso a diario y, a la vez, un proyecto de portfolio. Los datos se
guardan en el propio dispositivo (IndexedDB), así que funciona sin conexión dentro del gimnasio.

> 🚧 **Estado:** Fase 1 completada (núcleo de datos). La interfaz llegará en la Fase 2.

## Objetivos del MVP

- Catálogo de ejercicios en español, con ejercicios propios y buscador.
- Registrar series (peso, reps, ✓) en 1–2 toques, con los valores de la última sesión precargados.
- Temporizador de descanso configurable.
- Historial editable y rutinas.
- Exportar e importar datos (JSON y CSV).
- PWA instalable que funciona sin conexión, con modo oscuro y kg/lb.

## Stack

| Área    | Tecnología                                                   |
| ------- | ------------------------------------------------------------ |
| UI      | React 18, TypeScript (estricto), Tailwind CSS 4              |
| Build   | Vite                                                         |
| Datos   | IndexedDB con Dexie.js (próximamente)                        |
| Offline | `vite-plugin-pwa` (próximamente)                             |
| Tests   | Vitest + Testing Library; Playwright para E2E (próximamente) |
| Calidad | ESLint (typescript-eslint estricto, jsx-a11y), Prettier      |
| CI      | GitHub Actions: lint, formato, typecheck, tests y build      |

## Cómo ejecutarlo

Requisitos: Node.js 22+ y pnpm 10 (`corepack enable` lo instala a partir de `packageManager`).

```bash
pnpm install
pnpm dev          # servidor de desarrollo en http://localhost:5173
pnpm dev --host   # para abrirlo desde el móvil en la misma red
```

### Scripts

| Comando           | Descripción                         |
| ----------------- | ----------------------------------- |
| `pnpm dev`        | Servidor de desarrollo              |
| `pnpm build`      | Typecheck + build de producción     |
| `pnpm preview`    | Sirve el build (para probar la PWA) |
| `pnpm test`       | Tests unitarios (Vitest)            |
| `pnpm test:watch` | Tests en modo watch                 |
| `pnpm lint`       | ESLint                              |
| `pnpm typecheck`  | `tsc` sin emitir                    |
| `pnpm format`     | Formatea con Prettier               |

## Estructura

```
src/
  db/          # esquema Dexie, migraciones, seed de ejercicios
  features/    # workout, exercises, routines, history, progress, settings
  components/  # UI reutilizable
  lib/         # funciones puras (cálculos, formateo, export)
  pages/
  tests/       # configuración y utilidades de test
docs/
  decisions/   # registro de decisiones de arquitectura (ADR)
```

## Decisiones técnicas

Las decisiones relevantes están documentadas como ADR en [`docs/decisions/`](docs/decisions/):

- [0001 · Offline-first: PWA + IndexedDB con Dexie.js](docs/decisions/0001-offline-first-pwa-dexie.md)
- [0002 · Repositorios tipados y borrado lógico sobre Dexie](docs/decisions/0002-repositorios-y-borrado-logico.md)

### Capa de datos

- **Esquema versionado** en `src/db/database.ts` (v1). Todas las entidades tienen UUID,
  `createdAt`, `updatedAt` y borrado lógico (`deletedAt`) para poder sincronizar en el futuro.
- **Repositorios tipados** (`src/db/repositories/`): CRUD con marcas de tiempo automáticas,
  búsqueda de ejercicios sin tener en cuenta mayúsculas ni tildes y consulta de "la última vez"
  que hiciste un ejercicio.
- **Catálogo inicial** de ~70 ejercicios en español con ids deterministas, cargado una sola vez.
- Los pesos se guardan **siempre en kg**.

## Hoja de ruta

- [x] Fase 0: preparación del proyecto
- [x] Fase 1: núcleo de datos (Dexie, repositorios, seed)
- [ ] Fase 2: registrar un entrenamiento
- [ ] Fase 3: historial y rutinas
- [ ] Fase 4: PWA y offline
- [ ] Fase 5: progreso (PRs, 1RM, gráficas)
- [ ] Fase 6: pulido y despliegue
