# 0002. Repositorios tipados y borrado lógico sobre Dexie

- **Estado:** Aceptada
- **Fecha:** 2026-12-01

## Contexto

Con los datos en IndexedDB ([ADR 0001](0001-offline-first-pwa-dexie.md)), los componentes podrían
llamar a Dexie directamente. Eso esparce por la UI detalles como los índices, las marcas de tiempo o
el filtrado de elementos borrados, y hace difícil testear. Además, el modelo debe estar preparado
para una sincronización futura, que necesita saber qué cambió y qué se borró.

## Opciones consideradas

1. **Acceso directo a las tablas de Dexie desde los componentes.** Menos código al principio, pero
   cada pantalla tendría que acordarse de poner `updatedAt` y de ocultar lo borrado.
2. **Una capa de servicios por pantalla.** Mezcla reglas de datos con casos de uso de UI.
3. **Repositorios tipados por entidad**, construidos sobre una clase base genérica, y hooks de
   React (`useLiveQuery`) que los usan.

## Decisión

Opción 3. `Repository<T>` (`src/db/repositories/Repository.ts`) centraliza:

- `create`: genera el UUID (`crypto.randomUUID()`, sin dependencias) y pone `createdAt`/`updatedAt`.
- `update`: aplica el cambio dentro de una transacción y actualiza `updatedAt`.
- `softDelete` / `restore`: marcan o quitan `deletedAt` en lugar de borrar la fila.
- Lecturas (`getById`, `getAll`, `count` y las consultas específicas): nunca devuelven borrados.

Cada entidad tiene su repositorio con consultas propias (`ExerciseRepository.search`,
`WorkoutRepository.listRecent`, `WorkoutSetRepository.getLastSession`…). Se crean con
`createRepositories(db, clock)`, de modo que los tests usan una base de datos aislada
(`fake-indexeddb`) y un reloj controlado.

Otras decisiones de esta fase:

- **"La última vez" se calcula por `startedAt` del entrenamiento**, no por la fecha de creación de
  la serie, para que registrar a posteriori un entrenamiento antiguo no se cuele como el más
  reciente. Por eso no hace falta el índice `[exerciseId+createdAt]` que se planteó al principio.
- **El seed usa ids deterministas** (`seed-press-de-banca`) y solo inserta los que faltan. Es
  idempotente, no resucita ejercicios que el usuario borró y permite ampliar el catálogo en
  versiones futuras sin duplicados.

## Consecuencias

- ✅ Los componentes no conocen Dexie; las reglas de `updatedAt` y borrado viven en un único sitio.
- ✅ La capa de datos se testea en Node sin navegador.
- ✅ `updatedAt` y `deletedAt` permiten sincronizar por "cambios desde X" más adelante.
- ⚠️ Los registros borrados ocupan espacio. Si llegara a importar, se puede purgar lo borrado hace
  más de N días cuando exista sincronización.
- ⚠️ Los filtros que no usan índices se hacen en memoria; con el volumen de un uso personal
  (miles de series) es despreciable.
