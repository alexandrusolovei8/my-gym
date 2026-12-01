# Cómo empezar con Claude Code

## Preparación (una sola vez)
1. Crea una carpeta vacía y un repo: `mkdir gymlog && cd gymlog && git init`
2. Copia dentro `CLAUDE.md` (de este paquete). Guarda también este archivo como `docs/PROMPT_INICIAL.md` si quieres.
3. Abre Claude Code en esa carpeta (`claude`).
4. Pega el **Prompt inicial** de abajo.

---

## Prompt inicial (pégalo tal cual)

```
Vamos a construir "GymLog", una PWA offline-first para registrar mis entrenamientos de gimnasio. Es de uso personal y también va a mi portfolio.

Lee primero CLAUDE.md completo: ahí están el stack, el modelo de datos, el alcance del MVP, las convenciones y cómo quiero que trabajes.

Tarea de esta primera fase (Fase 0 – Preparación):
1. Inicializa el proyecto con Vite + React + TypeScript (strict) y Tailwind CSS, usando pnpm.
2. Configura ESLint, Prettier, Vitest + Testing Library y los scripts descritos en CLAUDE.md (dev, build, preview, test, lint, typecheck).
3. Crea la estructura de carpetas de CLAUDE.md (con archivos .gitkeep donde haga falta).
4. Añade un workflow de GitHub Actions que ejecute lint, typecheck, test y build.
5. Crea un README.md inicial (descripción, stack, cómo ejecutar) y un .gitignore adecuado.
6. Haz un primer commit con Conventional Commits.

No implementes todavía funcionalidades de la app. Cuando termines: resume lo hecho, dime cómo verificarlo y propón el plan detallado de la Fase 1 para que lo apruebe antes de empezar.
```

---

## Hoja de ruta: prompts por fase
Usa uno después de aprobar la fase anterior.

### Fase 1 — Núcleo de datos
```
Fase 1: núcleo de datos. Implementa el esquema de Dexie según el modelo de CLAUDE.md (versión 1 del esquema, con índices útiles: workoutId, exerciseId, startedAt, name). Crea repositorios tipados para Exercise, Routine, Workout y WorkoutSet (CRUD con borrado lógico y updatedAt automático). Añade un seed de ~60 ejercicios comunes en español (con grupo muscular y equipamiento) que se cargue solo la primera vez. Escribe tests unitarios de los repositorios (usa fake-indexeddb). No toques la UI salvo lo mínimo para comprobar que el seed carga.
```

### Fase 2 — Registrar un entrenamiento (el corazón de la app)
```
Fase 2: pantalla de sesión activa. Quiero: iniciar un entrenamiento vacío, añadir ejercicios con buscador, registrar series con peso y reps usando steppers grandes (+/-) y un botón para marcar la serie como completada, y borrar/duplicar series. Para cada ejercicio muestra lo que hice la última vez y precarga esos valores en la nueva serie. Añade un temporizador de descanso que arranque al completar una serie (configurable, con vibración al terminar). La sesión debe sobrevivir a recargar la página. Diseño móvil primero. Antes de codificar, propón un wireframe en texto del flujo y espera mi OK.
```

### Fase 3 — Historial y rutinas
```
Fase 3: historial y rutinas. Lista de entrenamientos pasados (más recientes primero) con resumen (fecha, duración, ejercicios, volumen total), pantalla de detalle con edición y borrado. CRUD de rutinas y la opción "iniciar entrenamiento desde rutina" que precarga ejercicios y series objetivo. Tests de la lógica de volumen y resumen en lib/.
```

### Fase 4 — PWA y offline
```
Fase 4: PWA. Configura vite-plugin-pwa (manifest, iconos, service worker con precache), estrategia de actualización con aviso al usuario, y pide almacenamiento persistente (navigator.storage.persist). Explícame cómo probar la instalación y el modo offline con pnpm preview y en mi móvil.
```

### Fase 5 — Progreso (v2)
```
Fase 5: progreso. Implementa en lib/ (con tests) el cálculo de 1RM estimado (Epley), volumen y detección de récords personales. UI: pestaña de progreso por ejercicio con gráficas (peso máximo, 1RM estimado y volumen en el tiempo), lista de PRs, calendario de entrenamientos y racha semanal. Añade exportar/importar JSON y CSV en Ajustes, con validación del archivo importado.
```

### Fase 6 — Pulido y portfolio
```
Fase 6: pulido. Revisa accesibilidad (teclado, aria, contraste), rendimiento (objetivo Lighthouse >90 en las 4 categorías), modo oscuro y kg/lb. Añade 1–2 tests E2E con Playwright (registrar un entrenamiento completo; exportar e importar). Mejora el README con capturas/GIF, decisiones técnicas (docs/decisions/), roadmap y enlace a la demo. Añade un modo demo con datos de ejemplo. Despliégalo en Vercel/Netlify.
```

---

## Consejos para trabajar bien con Claude Code
- **Una fase por sesión**, y haz commit al terminar cada una. Si la conversación se alarga, abre una nueva: `CLAUDE.md` le devuelve el contexto.
- **Pide planes antes de código** en las partes de UX (usa el modo plan de Claude Code).
- **Prueba en tu móvil pronto.** Con `pnpm dev --host` puedes abrir la app desde tu red local.
- **Usa la app tú mismo** desde la Fase 3: lo que te moleste en el gimnasio es la siguiente tarea.
- **Actualiza `CLAUDE.md`** cuando tomes nuevas decisiones (añade una sección "Decisiones" o mueve lo hecho a "Estado actual").
- Si cambias de stack (por ejemplo a Next.js o SvelteKit), edita solo la sección 3 de `CLAUDE.md` antes de empezar.
