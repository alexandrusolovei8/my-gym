# Registro de decisiones de arquitectura (ADR)

Cada decisión técnica relevante se documenta en un archivo numerado con el formato
[MADR](https://adr.github.io/madr/) simplificado: contexto, opciones, decisión y consecuencias.

| Nº                                                 | Decisión                                                                 | Estado                                    |
| -------------------------------------------------- | ------------------------------------------------------------------------ | ----------------------------------------- |
| [0001](0001-offline-first-pwa-dexie.md)            | Offline-first: PWA + IndexedDB con Dexie.js                              | Aceptada                                  |
| [0002](0002-repositorios-y-borrado-logico.md)      | Repositorios tipados y borrado lógico sobre Dexie                        | Aceptada                                  |
| [0003](0003-pwa-actualizaciones-y-despliegue.md)   | PWA: actualizaciones con aviso, precache completo y despliegue en Vercel | Aceptada (despliegue sustituido por 0006) |
| [0004](0004-copias-de-seguridad-y-progreso.md)     | Copias JSON versionadas, importación por fusión y progreso calculado     | Aceptada                                  |
| [0005](0005-unidades-y-datos-de-ejemplo.md)        | kg/lb solo en la presentación y datos de ejemplo identificables          | Aceptada                                  |
| [0006](0006-despliegue-aws-amplify.md)             | Despliegue en AWS Amplify en lugar de Vercel                             | Aceptada                                  |
| [0007](0007-marcas-del-catalogo-descanso-y-csv.md) | Marcas de tiempo del catálogo, descanso, peso corporal y CSV             | Aceptada                                  |
