# 0005. kg/lb solo en la presentación y datos de ejemplo identificables

- **Estado:** Aceptada
- **Fecha:** 2026-12-07

## Contexto

Hay quien entrena en libras, y la app tiene que poder enseñarse (portfolio, demo) sin haber
entrenado semanas antes. Ninguna de las dos cosas debe complicar el modelo de datos ni arriesgar
los datos reales.

## Decisiones

### Los pesos se guardan siempre en kg; la unidad es una preferencia de visualización

- La preferencia (`kg` | `lb`) vive en `localStorage` (Zustand persistido), no en la base de datos
  ni en las copias: es del dispositivo, no del historial.
- Toda conversión pasa por funciones puras de `src/lib/units.ts`:
  - **Mostrar:** las libras se redondean a 0,25 (100 kg → 220,5 lb).
  - **Guardar:** lo que se escribe en libras se convierte a kg con 2 decimales. Los pesos habituales
    (45, 135, 225… lb) vuelven a mostrarse exactamente igual.
  - **Steppers:** el paso se aplica en la unidad visible (2,5 kg o 5 lb), así en libras se avanza
    225 → 230 y no por una rejilla de kg. Sigue siendo una actualización atómica en IndexedDB.
- Récords, 1RM, gráficas y el CSV usan la misma conversión; el CSV indica la unidad en el nombre
  de la columna (`peso_lb`).

| Opción                           | Problema                                                     |
| -------------------------------- | ------------------------------------------------------------ |
| Guardar en la unidad del usuario | Mezcla unidades en el historial; cambiar de unidad es migrar |
| Guardar en kg, mostrar en lb ✅  | Pequeño error de redondeo (< 0,02 lb) que no se llega a ver  |

### Datos de ejemplo con prefijo `demo-`

- Un generador determinista (PRNG con semilla) crea ~16 semanas de una rutina torso/pierna con
  progresión, sesiones saltadas y algún mal día, usando los ejercicios del catálogo.
- Se cargan con la misma importación por fusión de las copias ([ADR 0004](0004-copias-de-seguridad-y-progreso.md)).
- Todas las filas tienen ids `demo-…`, así que **borrar la demo** elimina exactamente esas filas
  (y las series que el usuario añadiera a un entrenamiento de ejemplo) sin tocar nada más. Es un
  borrado físico, no lógico: los datos de ejemplo no deben acabar en una copia de seguridad.
- El generador y el código de importación (con Zod) se cargan bajo demanda para no engordar el
  bundle principal.

## Consecuencias

- ✅ Cambiar de unidad es instantáneo y reversible; el historial nunca se toca.
- ✅ La app se puede enseñar en segundos y dejar limpia después.
- ⚠️ Si un día se sincroniza con un servidor, la demo debe excluirse del envío (el prefijo lo
  hace trivial).
