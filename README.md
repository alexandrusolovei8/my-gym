# GymLog

> PWA **offline-first** para registrar entrenamientos de gimnasio y seguir el progreso. Pensada para
> usarse con una mano, de pie, entre series.

[![CI](https://github.com/alexandrusolovei8/my-gym/actions/workflows/ci.yml/badge.svg)](https://github.com/alexandrusolovei8/my-gym/actions/workflows/ci.yml)

## Overview (English)

GymLog is an **offline-first PWA workout tracker** built to be used one-handed between sets. All
data stays on the device (IndexedDB): no account, no backend, works in airplane mode.

**[▶ Try the live demo](https://my-gym.amplify.app/?demo=1)**: the link loads 16 weeks of sample
training, and a banner removes it with one tap.

- **Logging:** warm-up, drop and failure sets, optional RPE, bodyweight and timed exercises, copy a
  weight to the remaining sets, undo for every removal.
- **Rest timer:** per-exercise duration, progress bar, sound and vibration, screen kept awake.
- **Progress:** personal records (weight, estimated 1RM, reps, hold time), weekly sets per muscle
  group, bodyweight trend, streak and calendar.
- **Your data:** versioned JSON backups validated before a merge import, CSV export for Excel.
- **Stack:** React, strict TypeScript, Vite, Tailwind CSS, Dexie, Zustand, Vitest, Playwright + axe.

The UI is in Spanish. The rest of this document is too; code and comments are in English.

## En español

GymLog es una app personal que uso a diario y, a la vez, un proyecto de portfolio. Los datos se
guardan en el propio dispositivo (IndexedDB), así que funciona sin conexión dentro del gimnasio.

> ✅ **Estado:** MVP completo (v1.0). Uso diario, PWA instalable y offline, con progreso, copias de
> seguridad, kg/lb y modo demo.

## Pruébala en 10 segundos

1. Abre **[my-gym.amplify.app/?demo=1](https://my-gym.amplify.app/?demo=1)** en el móvil o el
   ordenador: carga 16 semanas de entrenamientos de ejemplo (o entra sin `?demo=1` y pulsa
   **Probar con datos de ejemplo**).
2. Mira la pestaña **Progreso**, entra en un ejercicio y empieza la rutina _Torso_.
3. Cuando termines, pulsa **Salir de la demo** en el aviso inferior.

El enlace de demo nunca carga datos si ya tienes entrenamientos propios.

<p align="center">
  <img src="docs/screenshots/flujo.gif" alt="Recorrido: datos de ejemplo, progreso, gráfica de un ejercicio y entrenamiento con récord" width="300" />
</p>

<p align="center">
  <img src="docs/screenshots/inicio.png" alt="Inicio con racha semanal, última sesión y siguiente rutina" width="280" />
  <img src="docs/screenshots/sesion-activa.png" alt="Sesión activa con series, steppers y temporizador de descanso" width="280" />
  <img src="docs/screenshots/anadir-ejercicio.png" alt="Buscador de ejercicios con filtros por grupo muscular" width="280" />
</p>
<p align="center">
  <img src="docs/screenshots/editor-rutina.png" alt="Editor de rutinas con series y repeticiones objetivo" width="280" />
  <img src="docs/screenshots/detalle-entrenamiento.png" alt="Detalle editable de un entrenamiento del historial" width="280" />
</p>
<p align="center">
  <img src="docs/screenshots/progreso.png" alt="Pantalla de progreso con racha semanal, calendario y últimos récords" width="280" />
  <img src="docs/screenshots/progreso-ejercicio.png" alt="Progreso de un ejercicio con récords y gráfica de 1RM estimado" width="280" />
</p>

## Qué puedes hacer ya

- **Inicio como panel:** racha, entrenamientos de la semana, resumen de la última sesión y la
  siguiente rutina lista para empezar.
- Añadir ejercicios con un buscador que ignora tildes y mayúsculas, filtrar por grupo muscular o
  crear un ejercicio propio al vuelo.
- Registrar series con botones grandes de −/+ (2,5 kg y 1 rep) o escribiendo el número, y marcarlas
  como hechas. Duplicar o borrar series y quitar ejercicios, siempre con opción de **deshacer**.
- **Tipos de serie** (calentamiento `W`, drop set `D`, al fallo `F`) y **RPE** opcional. El
  calentamiento no cuenta para récords, volumen ni series por grupo muscular.
- **Aplicar un peso al resto de series** pendientes del ejercicio.
- **Notas y peso corporal** en la propia sesión, y título de cada ejercicio que lleva a su progreso.
- Ver qué hiciste **la última vez** en cada ejercicio; la nueva serie N se precarga con la serie N
  de entonces.
- **Temporizador de descanso** con duración por defecto y por ejercicio, barra de progreso, ±15 s,
  vibración y pitido. Sobrevive a recargar la página y, si vuelves tarde, dice cuándo terminó. La
  pantalla no se apaga durante el entrenamiento (donde el navegador lo permite).
- Terminar con un resumen (duración, ejercicios, series y volumen) o descartar el entrenamiento.
- **Historial** agrupado por mes, con duración, series, volumen y ejercicios de cada sesión. El
  detalle se puede editar (fecha, duración, series, ejercicios, notas y peso corporal) y borrar con
  opción de **deshacer**.
- **Rutinas** con series y repeticiones objetivo, ordenables con ↑/↓. Al empezar desde una rutina
  se crean las series objetivo precargadas con la última vez (o con las reps objetivo si es la
  primera) y se muestra el objetivo en cada ejercicio.
- **Guardar como rutina** cualquier entrenamiento del historial.
- **Progreso:** racha de semanas seguidas, calendario mensual, **series semanales por grupo
  muscular**, **peso corporal**, últimos récords personales y, por ejercicio, peso máximo, **1RM
  estimado** (Epley), mejor serie (peso × reps) y volumen, con gráficas por periodo (3 meses,
  6 meses, 1 año, todo).
- **Récords sin peso:** máximo de repeticiones en ejercicios con el peso corporal y máximo tiempo
  en isométricos.
- Aviso de **récord personal en directo** al completar una serie durante el entrenamiento.
- **Isométricos por tiempo:** las series de aguante (plancha, sentadilla en pared…) se registran en
  segundos y no cuentan para el volumen ni el 1RM; cualquier ejercicio se puede cambiar a tiempo.
- **Ejercicios propios con categoría:** al crear un ejercicio se elige su categoría (espalda,
  pecho, pliometría…) y si se registra en repeticiones o segundos; la categoría de cualquier
  ejercicio se puede cambiar desde su menú de opciones.
- **kg o lb** a elegir en Ajustes: los datos siempre se guardan en kg y los steppers saltan de
  2,5 kg o de 5 lb.
- **Modo demo** (también con `?demo=1`) con datos de ejemplo que se borran sin tocar tus datos.
- **Ajustes:** exportar una copia de seguridad (JSON) o las series (CSV para Excel en español, con
  `;`, o estándar), importar una copia validada que se fusiona con tus datos y ver si el
  almacenamiento está protegido.

## Calidad

| Qué                | Cómo                                                                                      |
| ------------------ | ----------------------------------------------------------------------------------------- |
| Tests unitarios    | 240 tests (Vitest): funciones puras, repositorios y flujos de pantalla completos          |
| E2E                | Playwright en CI: offline, flujo completo con copia de seguridad, teclado, enlace de demo |
| Accesibilidad      | axe (WCAG 2.1 AA) en cada pantalla con datos reales, foco visible, movimiento reducido    |
| Lighthouse (móvil) | En la v1.0: Rendimiento 99 · Accesibilidad 100 · Buenas prácticas 100 · SEO 100           |
| Tamaño             | 137 KiB gzip de JavaScript para entrenar; gráficas y copias se cargan bajo demanda        |
| Tipos              | TypeScript estricto (`noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`), sin `any` |

## Objetivos del MVP

- Catálogo de ejercicios en español, con ejercicios propios y buscador.
- Registrar series (peso, reps, ✓) en 1–2 toques, con los valores de la última sesión precargados.
- Temporizador de descanso configurable.
- Historial editable y rutinas.
- Exportar e importar datos (JSON y CSV).
- PWA instalable que funciona sin conexión, con tema oscuro y kg/lb.

## Stack

| Área         | Tecnología                                                                                |
| ------------ | ----------------------------------------------------------------------------------------- |
| UI           | React 18, TypeScript (estricto), Tailwind CSS 4, React Router                             |
| Estado de UI | Zustand (temporizador de descanso y preferencias, persistidos)                            |
| Build        | Vite                                                                                      |
| Datos        | IndexedDB con Dexie.js y `dexie-react-hooks`                                              |
| Validación   | Zod (`zod/mini`) para validar las copias de seguridad importadas                          |
| Gráficas     | Recharts, cargado de forma diferida solo en el detalle de un ejercicio                    |
| Offline      | `vite-plugin-pwa` (Workbox): precache completo y aviso de actualización                   |
| Tests        | Vitest + Testing Library + fake-indexeddb; Playwright + axe-core (E2E en CI)              |
| Calidad      | ESLint (typescript-eslint estricto, jsx-a11y), Prettier                                   |
| CI/CD        | GitHub Actions (lint, formato, typecheck, tests, build y E2E) y despliegue en AWS Amplify |

## Instalar y usar sin conexión

1. Abre [la app](https://my-gym.amplify.app/) en el móvil (Chrome en Android o
   Safari en iOS).
2. Android: menú ⋮ → **Instalar aplicación**. iOS: botón Compartir → **Añadir a pantalla de
   inicio**.
3. Tras la primera carga aparece "Lista para usar sin conexión": desde ahí funciona en modo avión.
4. Mantén pulsado el icono para los accesos directos (empezar entrenamiento, historial, rutinas).

En local, el service worker solo existe en el build de producción:

```bash
pnpm build && pnpm preview   # http://localhost:4173
```

En Chrome DevTools → **Application** puedes ver el manifest y el service worker, y marcar
**Offline** en _Service workers_ para probar sin red. Desde el móvil hace falta HTTPS, por eso se
usa el despliegue con HTTPS en AWS Amplify en lugar de `pnpm dev --host`.

## Cómo ejecutarlo

Requisitos: Node.js 22+ y pnpm 10 (`corepack enable` lo instala a partir de `packageManager`).

```bash
pnpm install
pnpm dev          # servidor de desarrollo en http://localhost:5173
pnpm dev --host   # para abrirlo desde el móvil en la misma red
```

### Scripts

| Comando           | Descripción                           |
| ----------------- | ------------------------------------- |
| `pnpm dev`        | Servidor de desarrollo                |
| `pnpm build`      | Typecheck + build de producción       |
| `pnpm preview`    | Sirve el build (para probar la PWA)   |
| `pnpm test`       | Tests unitarios (Vitest)              |
| `pnpm test:watch` | Tests en modo watch                   |
| `pnpm test:e2e`   | Tests E2E (Playwright) sobre el build |
| `pnpm lint`       | ESLint                                |
| `pnpm typecheck`  | `tsc` sin emitir                      |
| `pnpm format`     | Formatea con Prettier                 |

## Despliegue

La app se publica en **AWS Amplify** ([ADR 0006](docs/decisions/0006-despliegue-aws-amplify.md)). Toda
la configuración está en [`amplify.jsonc`](amplify.jsonc): instala con pnpm, ejecuta `pnpm build`,
publica `dist/` y sirve `index.html` en las rutas del cliente (`spa_fallback`). No hay variables de
entorno.

- Push a `main` → entorno `production`.
- Pull request → entorno `preview`, con URL propia y un comentario de Amplify en la PR.

Conexión inicial (una sola vez, desde la consola de AWS):

1. Abre la consola de **AWS Amplify** y elige la región.
2. **Create app** → **Git** → **GitHub**, autoriza a Amplify en tu cuenta de GitHub y da acceso al
   repositorio `my-gym`.
3. Rama de producción: `main`. Amplify lee `amplify.jsonc` y no hay que tocar los ajustes de build.
4. **Create and deploy**. La URL de producción es <https://my-gym.amplify.app/>.

Con la CLI de AWS (v2 reciente), desde la raíz del repo, el equivalente es:

```bash
aws amplifygen3 create --git https://github.com/alexandrusolovei8/my-gym
# Si la app ya existe sin repositorio conectado:
aws amplifygen3 app edit --git . --git-branch main
```

Un commit con `[skip amplify]` en el mensaje no despliega.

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
- [0003 · PWA: actualizaciones con aviso, precache y despliegue](docs/decisions/0003-pwa-actualizaciones-y-despliegue.md)
- [0004 · Copias de seguridad, importación por fusión y progreso calculado](docs/decisions/0004-copias-de-seguridad-y-progreso.md)
- [0005 · kg/lb solo en la presentación y datos de ejemplo identificables](docs/decisions/0005-unidades-y-datos-de-ejemplo.md)
- [0006 · Despliegue en AWS Amplify](docs/decisions/0006-despliegue-aws-amplify.md)
- [0007 · Marcas de tiempo del catálogo, descanso, peso corporal y CSV](docs/decisions/0007-marcas-del-catalogo-descanso-y-csv.md)

### Capa de datos

- **Esquema versionado** en `src/db/database.ts` (v1). Todas las entidades tienen UUID,
  `createdAt`, `updatedAt` y borrado lógico (`deletedAt`) para poder sincronizar en el futuro.
- **Repositorios tipados** (`src/db/repositories/`): CRUD con marcas de tiempo automáticas,
  búsqueda de ejercicios sin tener en cuenta mayúsculas ni tildes y consulta de "la última vez"
  que hiciste un ejercicio.
- **Catálogo inicial** de ~90 ejercicios en español (incluida pliometría e isométricos) con ids
  deterministas; los nuevos se añaden solos al actualizar la app.
- Los pesos se guardan **siempre en kg**.

## Licencia

[MIT](LICENSE).

## Hoja de ruta

- [x] Fase 0: preparación del proyecto
- [x] Fase 1: núcleo de datos (Dexie, repositorios, seed)
- [x] Fase 2: registrar un entrenamiento
- [x] Fase 3: historial y rutinas
- [x] Fase 4: PWA y offline
- [x] Fase 5: progreso (PRs, 1RM, gráficas) y exportar/importar
- [x] Fase 6: pulido (kg/lb, demo, accesibilidad, rendimiento, E2E)
- [x] Publicar en AWS Amplify

### Después del MVP

- [ ] Sincronización con un backend ligero (p. ej. Supabase), aprovechando los UUID, `updatedAt` y
      el borrado lógico que ya tiene el modelo.
- [ ] **Resumen semanal/mensual por correo**, como ejercicio de integración con herramientas de IA:
  1. Lógica de resumen en la app (volumen, PRs, frecuencia) como funciones puras y testeadas.
  2. Sincronizar los datos con el backend para que estén accesibles fuera del dispositivo.
  3. Un **servidor MCP propio de GymLog** que exponga los entrenamientos a Claude.
  4. Una **tarea programada de Claude** que lea los datos por ese MCP, redacte un resumen con
     observaciones útiles y lo envíe por correo.
- [ ] Una **skill de Claude** para analizar el progreso y **hooks** de Claude Code que ejecuten
      lint y tests al editar.
