# 0007. Marcas de tiempo del catálogo, descanso por ejercicio, peso corporal y CSV

- **Estado:** Aceptada
- **Fecha:** 2026-12-24

## Contexto

La importación por fusión ([ADR 0004](0004-copias-de-seguridad-y-progreso.md)) se queda con la fila
de `updatedAt` mayor. El catálogo se sembraba con la hora de la instalación, así que en un móvil
nuevo los ejercicios «de fábrica» eran más recientes que cualquier copia y **se perdían los cambios
hechos a ejercicios del catálogo** (categoría, repeticiones o segundos) al restaurar.

Además hacía falta configurar el descanso, anotar el peso corporal y que el CSV se abriera bien en
un Excel en español.

## Decisiones

- **El catálogo se siembra con `createdAt = 0` y `updatedAt = 0`.** `updatedAt = 0` significa «sin
  tocar»: cualquier edición del usuario gana. Las actualizaciones del propio catálogo (nombres,
  isométricos) no mueven la marca.
- **Instalaciones y copias antiguas** se normalizan al arrancar y al importar
  (`src/db/seed/builtInExercises.ts`): una fila del catálogo recupera `updatedAt = 0` si nunca se
  modificó (`updatedAt === createdAt`) o si coincide con los valores de fábrica. No hace falta subir
  la versión del esquema de Dexie.
- **Descanso:** el valor por defecto es una preferencia del dispositivo; la excepción por ejercicio
  es un campo opcional `Exercise.restSeconds` (0 = sin temporizador) que sí viaja en la copia.
- **Peso corporal:** se guarda en `Workout.bodyweightKg`, que ya existía en el modelo. No hay tabla
  nueva; a cambio, solo se puede anotar en un día con entrenamiento.
- **CSV:** por defecto `;` y coma decimal (Excel en español), con BOM UTF-8; en Ajustes se puede
  elegir el formato estándar (`,` y punto decimal).

## Consecuencias

- ✅ Restaurar una copia conserva los cambios del catálogo.
- ⚠️ Deshacer a mano un cambio y volver a los valores de fábrica deja `updatedAt` reciente, que es
  lo correcto para la fusión.
- ⚠️ Una versión anterior de la app no rechaza una copia con `restSeconds`, pero ignora el campo.
