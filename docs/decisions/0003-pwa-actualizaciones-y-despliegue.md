# 0003. PWA: actualizaciones con aviso, precache completo y despliegue en Vercel

- **Estado:** Aceptada
- **Fecha:** 2026-12-02

## Contexto

GymLog tiene que abrirse y funcionar sin conexión dentro del gimnasio
([ADR 0001](0001-offline-first-pwa-dexie.md)). Los datos ya viven en IndexedDB; faltaba que la
propia aplicación (HTML, JS, CSS, iconos) estuviera disponible sin red, que se pudiera instalar y
decidir cómo llegan las versiones nuevas a un móvil que la tiene en caché.

## Decisiones

### Service worker generado con `vite-plugin-pwa` (Workbox, `generateSW`)

- **Precache de todo el build.** La app pesa ~400 KiB; cachearla entera en la instalación es más
  simple y fiable que estrategias por ruta. No hay llamadas a red en tiempo de ejecución.
- **`navigateFallback: index.html`**, para que las rutas del cliente (`/history/:id`, …) se abran
  offline aunque nunca se hayan visitado.
- **Iconos generados** desde `public/favicon.svg` con `@vite-pwa/assets-generator`, integrado en el
  build: cambiar el logo regenera favicon, iconos, versión _maskable_ y `apple-touch-icon`.

### Actualizaciones con aviso (`registerType: 'prompt'`) en lugar de automáticas

| Opción       | Ventaja                      | Problema                                                |
| ------------ | ---------------------------- | ------------------------------------------------------- |
| `autoUpdate` | Siempre en la última versión | Puede recargar la página en mitad de una serie          |
| `prompt`     | El usuario decide cuándo     | Una versión antigua puede quedarse un rato si se ignora |

Se elige `prompt`: aparece "Nueva versión disponible · Actualizar / Más tarde". Aunque los datos
están a salvo en IndexedDB, una recarga inesperada entre series es mala experiencia. Como la app es
de un solo usuario y no hay API que versionar, convivir un tiempo con la versión anterior no rompe
nada.

### Almacenamiento persistente

Se llama a `navigator.storage.persist()` al empezar un entrenamiento (un gesto del usuario, que
hace que Chrome lo conceda con más facilidad) para que el navegador no borre IndexedDB bajo presión
de espacio. Sigue siendo imprescindible poder exportar los datos (Fase 5).

### Despliegue en Vercel

> **Sustituido** por [ADR 0006](0006-despliegue-aws-amplify.md): el despliegue pasa a AWS Amplify.

Los service workers exigen HTTPS, así que probar la instalación en el móvil requiere publicarla.
Se adelanta el despliegue: Vercel publica cada push a `main` y crea una URL de previsualización por
PR. `vercel.json` añade los _rewrites_ de SPA y evita que `sw.js` y el manifest se cacheen en el CDN
(si no, las actualizaciones tardarían en detectarse).

### Test E2E del modo offline

Un test de Playwright carga el build de producción, espera al service worker, corta la red,
recarga y navega a rutas internas. Al escribirlo detectó un fallo real: el manifest aparecía dos
veces en la lista de precache con revisiones distintas, Workbox abortaba la instalación y la app
**no** funcionaba offline aunque todo lo demás pasaba. Por eso se ejecuta en CI en cada push.

## Consecuencias

- ✅ La app se instala, abre sin red y conserva rutas y datos.
- ✅ Las versiones nuevas nunca interrumpen un entrenamiento.
- ✅ Hay una demo pública con HTTPS para el portfolio.
- ⚠️ iOS: el aviso de fin de descanso solo suena (no hay API de vibración) y Safari puede limpiar
  datos de webs no instaladas; instalarla en la pantalla de inicio lo evita.
