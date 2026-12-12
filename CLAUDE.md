# GymLog — Contexto del proyecto

> Este archivo es la fuente de verdad para Claude Code. Léelo entero antes de escribir código y respeta sus decisiones. Si algo aquí entra en conflicto con una petición mía, pregúntame antes de continuar.

## 1. Qué es
App personal para registrar entrenamientos de gimnasio (ejercicios, series, repeticiones, peso) y seguir mi progreso. Es de uso real diario y además es una pieza de **portfolio**, así que importan tanto la calidad del código como la UX móvil y la documentación.

## 2. Principios
1. **Móvil primero.** Se usa de pie, con una mano, entre series. Botones grandes, pocos toques, números legibles.
2. **Offline-first.** Debe funcionar sin conexión en el gimnasio. Los datos viven en el dispositivo (IndexedDB).
3. **Rápida de registrar.** Registrar una serie debe costar 1–2 toques gracias a valores por defecto (los de la última sesión).
4. **Mis datos son míos.** Exportar/importar JSON y CSV desde el principio.
5. **Simple y mantenible.** Nada de sobreingeniería. Lógica de cálculo en funciones puras y testeadas.

## 3. Stack (decidido)
- React 18 + TypeScript (estricto) + Vite
- Tailwind CSS
- IndexedDB con Dexie.js (+ `dexie-react-hooks` / `useLiveQuery`)
- Zustand solo si hace falta estado global de UI (p. ej. sesión activa); no duplicar datos de Dexie en el store
- React Router
- Recharts para gráficas
- `vite-plugin-pwa` para PWA/offline
- Vitest + Testing Library; Playwright para 1–2 flujos E2E
- ESLint + Prettier; GitHub Actions (lint, typecheck, test, build)
- Despliegue: AWS Amplify (`amplify.jsonc`, ver `docs/decisions/0006`)
- Gestor de paquetes: pnpm (o npm si pnpm no está disponible)

> Backend/nube (Supabase) queda **fuera del MVP**. Diseñar los datos para poder sincronizar después (UUIDs, `updatedAt`, borrado lógico).

## 4. Modelo de datos
```ts
type UUID = string;

interface Exercise {
  id: UUID; name: string;
  muscleGroup: 'chest'|'back'|'shoulders'|'biceps'|'triceps'|'quads'|'hamstrings'|'glutes'|'calves'|'core'|'other';
  equipment: 'barbell'|'dumbbell'|'machine'|'cable'|'bodyweight'|'other';
  isCustom: boolean; notes?: string;
  createdAt: number; updatedAt: number; deletedAt?: number;
}

interface Routine {
  id: UUID; name: string;
  items: { exerciseId: UUID; order: number; targetSets?: number; targetReps?: string }[];
  createdAt: number; updatedAt: number; deletedAt?: number;
}

interface Workout {
  id: UUID; routineId?: UUID;
  startedAt: number; endedAt?: number;
  notes?: string; bodyweightKg?: number;
  createdAt: number; updatedAt: number; deletedAt?: number;
}

interface WorkoutSet {
  id: UUID; workoutId: UUID; exerciseId: UUID; order: number;
  weightKg: number; reps: number; rpe?: number;
  type: 'normal'|'warmup'|'dropset'|'failure';
  completed: boolean;
  createdAt: number; updatedAt: number; deletedAt?: number;
}
```
- Guardar **siempre en kg**; convertir a lb solo al mostrar.
- Fechas como timestamps (ms). Versionar el esquema de Dexie desde la v1.

## 5. Estructura de carpetas
```
src/
  db/            # esquema Dexie, migraciones, seed de ejercicios
  features/
    workout/     # sesión activa, series, temporizador de descanso
    exercises/   # catálogo, buscador, ejercicios propios
    routines/
    history/
    progress/    # PRs, gráficas
    settings/    # unidades, tema, exportar/importar
  components/    # UI reutilizable (Button, NumberStepper, Modal...)
  lib/           # funciones puras: 1RM (Epley), volumen, PRs, formateo, export
  pages/
  tests/
```

## 6. Alcance del MVP
**Dentro:**
- Catálogo de ejercicios (~60 de seed, en español) + crear propios + buscador/filtros
- Iniciar entrenamiento (vacío o desde rutina), añadir ejercicios, registrar series (peso, reps, ✓)
- Mostrar el rendimiento de la **última sesión** de cada ejercicio mientras se entrena y precargarlo como valor por defecto
- Temporizador de descanso (configurable, con vibración/sonido al terminar)
- Historial con detalle, edición y borrado
- Crear/editar rutinas
- Exportar/importar datos (JSON; CSV de series)
- PWA instalable y funcional offline
- Modo oscuro y kg/lb

**Fuera del MVP (no implementar aún):** login, sincronización en la nube, IA, fotos, superseries, compartir enlaces, notificaciones push.

**Después del MVP (v2):** PRs automáticos, 1RM estimado, gráficas por ejercicio, calendario/racha, volumen semanal por grupo muscular, calculadora de discos.

## 7. Convenciones de código
- TypeScript `strict`; sin `any` (usar `unknown` + validación).
- Componentes funcionales, un componente por archivo, nombres en PascalCase; hooks `useXxx`.
- Acceso a datos solo mediante repositorios/hooks en `db/` y `features/*/` (los componentes no llaman a Dexie directamente salvo con `useLiveQuery` encapsulado en hooks).
- Funciones de cálculo puras en `lib/` con tests unitarios.
- Código y nombres de variables en **inglés**; textos de la UI en **español** (preparado para i18n: no hardcodear strings dispersos, centralizarlos).
- Accesibilidad: elementos semánticos, `aria-label` en botones de icono, foco visible, contraste AA.
- Commits en estilo Conventional Commits (`feat:`, `fix:`, `test:`, `docs:`, `chore:`), pequeños y atómicos.

## 8. Calidad y definición de "hecho"
Una tarea está terminada cuando:
- Compila sin errores de TypeScript y pasa lint.
- Tiene tests si toca lógica de `lib/` o `db/`.
- Funciona en viewport móvil (375×667) y escritorio.
- No rompe el uso offline.
- Está documentada si cambia decisiones o comandos (README / `docs/decisions/`).

## 9. Comandos esperados
```
pnpm dev        # servidor de desarrollo
pnpm build      # build de producción
pnpm preview    # servir el build (probar PWA/offline)
pnpm test       # unitarios
pnpm test:e2e   # Playwright
pnpm lint       # ESLint
pnpm typecheck  # tsc --noEmit
```

## 10. Cómo quiero que trabajes
- Trabaja **por fases pequeñas** (ver `PROMPT_INICIAL.md`). Al terminar cada una: resume qué hiciste, cómo probarlo y propón la siguiente. No avances a la siguiente sin mi OK.
- Antes de decisiones no triviales (librerías nuevas, cambios de modelo de datos), explica opciones y recomienda una.
- No añadas dependencias sin justificarlas.
- Si algo no está claro, pregunta en lugar de suponer.
- Mantén un `README.md` vivo (qué es, capturas, stack, cómo ejecutar, decisiones técnicas) pensando en que lo leerá un reclutador.
