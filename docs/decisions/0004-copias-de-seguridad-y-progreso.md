# 0004. Copias de seguridad JSON versionadas, importación por fusión y progreso calculado al vuelo

- **Estado:** Aceptada
- **Fecha:** 2026-12-07

## Contexto

Los datos de GymLog solo existen en el dispositivo ([ADR 0001](0001-offline-first-pwa-dexie.md)).
Si el navegador borra el almacenamiento o cambio de móvil, se pierden. Hacía falta una forma de
sacar los datos y volver a meterlos, sin servidor, y una pantalla de progreso (récords, 1RM,
gráficas) que no complique el modelo de datos.

## Decisiones

### Formato de copia: JSON con versión de esquema

```json
{
  "app": "gymlog",
  "schemaVersion": 1,
  "exportedAt": 0,
  "data": { "exercises": [], "routines": [], "workouts": [], "sets": [] }
}
```

- Incluye **todas las filas, también las borradas** (`deletedAt`): así un borrado viaja a otro
  dispositivo en lugar de "resucitar" al importar.
- `app` y `schemaVersion` permiten rechazar archivos ajenos y migrar copias antiguas cuando cambie
  el esquema.
- El **CSV** es solo de exportación (una fila por serie, con BOM UTF-8 para que Excel muestre bien
  las tildes). Sirve para analizar en una hoja de cálculo, no para restaurar. El separador y el
  decimal se eligen en Ajustes ([ADR 0007](0007-marcas-del-catalogo-descanso-y-csv.md)).

### Validación con Zod (`zod/mini`)

Un archivo importado es entrada no confiable. Se valida entero antes de tocar la base de datos.

| Opción             | Ventaja                                       | Problema                                   |
| ------------------ | --------------------------------------------- | ------------------------------------------ |
| Validación a mano  | Sin dependencias                              | Mucho código repetitivo y fácil de olvidar |
| Zod 4 (`zod/mini`) | Esquema declarativo, tipos inferidos, ~10 KiB | Una dependencia más                        |

Se eligió `zod/mini` (API funcional, más pequeña que `zod` completo) con los mensajes en español
(`zod/locales`). Los errores indican la ruta exacta (`data.sets[3].reps: …`).

### Importar = fusionar, gana la versión más reciente

- Nunca se borra nada al importar. Cada fila se compara por `id`: si no existe se añade; si existe,
  se queda la que tenga el `updatedAt` mayor.
- Todo ocurre en **una transacción**: o se importa la copia entera o nada.
- Importar dos veces la misma copia no cambia nada (idempotente).
- Antes de importar se muestra un resumen (entrenamientos, series, rutinas, ejercicios propios) y
  se pide confirmación.

Es la misma regla de "último en escribir gana" que usaría una futura sincronización, aprovechando
los UUID y `updatedAt` que ya tiene el modelo ([ADR 0002](0002-repositorios-y-borrado-logico.md)).

### Progreso calculado, no guardado

- Récords personales (peso máximo, 1RM estimado con Epley y mejor serie por volumen), series de las
  gráficas y racha semanal se calculan con **funciones puras** en `src/lib/` a partir de las series
  completadas. No hay tablas nuevas ni migración, y editar el historial corrige los récords solo.
- La primera sesión de cada ejercicio es el punto de partida: no cuenta como récord.
- El 1RM estimado solo se considera fiable entre 1 y 12 repeticiones.
- **Recharts** dibuja las gráficas y se carga **de forma diferida** (`React.lazy`): ~117 KiB gzip
  que solo se descargan al abrir el detalle de un ejercicio. Cada gráfica tiene además una tabla
  accesible para lectores de pantalla.

## Consecuencias

- ✅ Copias portables y verificables sin servidor; la base para sincronizar más adelante.
- ✅ El progreso siempre es coherente con el historial.
- ⚠️ Calcular récords recorre todas las series de un ejercicio. Con años de datos (decenas de miles
  de series) puede hacer falta cachear resultados; hoy tarda milisegundos.
- ⚠️ Una copia de una versión de esquema más nueva se rechaza con un mensaje claro en lugar de
  intentar importarla.
