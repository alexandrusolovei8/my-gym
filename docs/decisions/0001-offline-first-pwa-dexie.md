# 0001. Offline-first: PWA + IndexedDB con Dexie.js

- **Estado:** Aceptada
- **Fecha:** 2026-12-01

## Contexto

GymLog se usa dentro del gimnasio, donde la cobertura móvil suele ser mala o inexistente. Registrar
una serie tiene que ser instantáneo (1–2 toques) y no puede depender de la red. Además, es una app
personal: no hay otros usuarios con los que compartir datos y no quiero mantener un backend en el
MVP. Aun así, quiero poder añadir sincronización en la nube más adelante.

## Opciones consideradas

1. **App con backend (p. ej. Supabase) desde el principio.** Datos en la nube y multi-dispositivo,
   pero cada registro depende de la red, añade autenticación, costes y superficie de fallo.
2. **App nativa (React Native / Flutter).** Buen soporte offline, pero exige publicar en tiendas y
   duplica el esfuerzo frente a una web que ya funciona en el móvil.
3. **PWA offline-first con IndexedDB (Dexie.js).** Instalable desde el navegador, funciona sin red
   gracias al service worker y los datos viven en el dispositivo.

Para el almacenamiento local dentro de la opción 3:

- **`localStorage`:** síncrono, limitado (~5 MB) y sin índices ni consultas.
- **IndexedDB "a pelo":** potente pero con una API verbosa basada en eventos.
- **Dexie.js:** envoltorio fino y tipado sobre IndexedDB, con versionado de esquema, índices,
  transacciones y `useLiveQuery` para que la UI de React reaccione a los cambios.

## Decisión

Construir GymLog como **PWA offline-first** (`vite-plugin-pwa`) con los datos en **IndexedDB a
través de Dexie.js**. Dexie es la única fuente de verdad de los datos de dominio; si hace falta
estado global de UI se usará Zustand, sin duplicar datos de Dexie.

Para no cerrar la puerta a la sincronización futura, el modelo de datos usa desde la v1:

- Identificadores **UUID** generados en el cliente.
- Campos `createdAt` / `updatedAt` en todas las entidades.
- **Borrado lógico** (`deletedAt`) en lugar de borrar filas.
- Esquema de Dexie **versionado** desde la versión 1.

## Consecuencias

- ✅ La app funciona igual con o sin conexión y registrar es instantáneo.
- ✅ Sin servidor que mantener ni costes en el MVP; despliegue como sitio estático.
- ✅ El usuario es dueño de sus datos; se compensa con exportar/importar JSON y CSV.
- ⚠️ Los datos viven en un solo dispositivo y el navegador podría liberarlos bajo presión de
  almacenamiento: se pedirá almacenamiento persistente (`navigator.storage.persist()`) y se
  ofrecerá exportación desde el principio.
- ⚠️ Los tests de la capa de datos necesitan `fake-indexeddb` para ejecutarse en Node.
- 🔜 Sincronizar en la nube (p. ej. Supabase) más adelante requerirá resolver conflictos, para lo que
  `updatedAt` y `deletedAt` ya dejan la base preparada.
