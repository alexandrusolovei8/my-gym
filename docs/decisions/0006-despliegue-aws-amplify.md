# 0006. Despliegue en AWS Amplify en lugar de Vercel

- **Estado:** Aceptada
- **Fecha:** 2026-12-12
- **Sustituye:** la sección "Despliegue en Vercel" de [ADR 0003](0003-pwa-actualizaciones-y-despliegue.md)

## Contexto

La PWA necesita HTTPS para instalarse y funcionar sin conexión en el móvil
([ADR 0003](0003-pwa-actualizaciones-y-despliegue.md)). Estaba previsto publicarla en Vercel, pero
nunca llegó a conectarse: la demo pública vive en GitHub Pages bajo `/my-gym/`, que no admite
_rewrites_ (se copia `index.html` a `404.html` como apaño). Se prefiere AWS por ser la nube más
usada en la industria y por su valor en el portfolio.

## Opciones

| Opción                           | Configuración en el repo                       | Cabeceras propias en un sitio estático | Recomendación de AWS para apps nuevas |
| -------------------------------- | ---------------------------------------------- | -------------------------------------- | ------------------------------------- |
| Vercel                           | `vercel.json`                                  | Sí                                     | n/a                                   |
| Amplify Hosting (clásico)        | `amplify.yml` (+ reglas de rewrite en consola) | Sí (`customHttp.yml`)                  | No                                    |
| **AWS Amplify (nuevo, "Gen 3")** | `amplify.jsonc` (build, fallback SPA y rutas)  | No                                     | **Sí**                                |
| S3 + CloudFront montado a mano   | Plantilla de infraestructura propia            | Sí                                     | n/a                                   |

## Decisión

Desplegar en el **nuevo AWS Amplify**, conectado al repositorio de GitHub:

- `amplify.jsonc` versiona toda la configuración: instalación con pnpm (respeta la versión fijada en
  `packageManager`), `pnpm build`, salida en `dist/` y `spa_fallback: /index.html` para que las
  rutas del cliente (`/history/:id`, …) funcionen al abrirlas o recargarlas. Un fichero que falta
  con extensión (p. ej. un `/assets/*.js` antiguo) sigue devolviendo 404, igual que con el
  _rewrite_ de Vercel.
- Cada push a `main` despliega en el entorno `production`; cada pull request despliega en `preview`
  con su propia URL y un comentario en la PR.
- La app se sirve en `/`, así que no hace falta `BASE_PATH`.
- Se elimina `vercel.json`, que nunca llegó a usarse, y después el flujo de GitHub Pages junto con
  `BASE_PATH`, una vez pasados los datos al nuevo dominio (exportar e importar el JSON, porque cada
  dominio tiene su propio IndexedDB).

## Consecuencias

- ✅ Despliegue continuo y previsualización por PR sin flujos de CI adicionales ni credenciales de
  AWS en GitHub.
- ✅ Configuración como código: cambiar el build o las rutas es un cambio revisable en una PR.
- ⚠️ El nuevo Amplify no permite cabeceras HTTP propias en sitios estáticos, así que se pierden
  `X-Frame-Options`, `Permissions-Policy`, etc. que definía `vercel.json`. Para una app sin
  backend ni sesión el riesgo es bajo. Si se necesitan, la alternativa es Amplify Hosting clásico
  con `customHttp.yml`.
- ⚠️ Tampoco se pueden fijar `Cache-Control` propios para `sw.js`. No afecta a las
  actualizaciones: el navegador ignora la caché HTTP al comprobar el service worker y cada
  despliegue de Amplify es una instantánea nueva.
- ⚠️ Puede generar coste en AWS fuera de la capa gratuita; conviene activar una alerta de
  presupuesto en la cuenta.
