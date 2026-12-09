# SporixData

Página web para registrar en vivo las estadísticas de nuestro equipo de voleibol (piso y playa) y sacar el reporte del partido.

## Cómo arrancar con Claude Code

1. Copia este paquete en una carpeta vacía y pon el logo en `public/logo.svg` (o `public/logo.png`).
2. `git init && git add . && git commit -m "Especificación inicial"`
3. Abre Claude Code en la carpeta y ejecuta `/fase 0`.
4. Al terminar cada fase: revisa, prueba con `npm run dev`, haz commit y sigue con `/fase 1`, `/fase 2`…
5. Después de la fase 3, valida con un partido real antes de continuar.

Los documentos de `docs/` mandan sobre el código: para cambiar una regla, cámbiala primero allí.

## Uso

Guía para quien registra los partidos: [`docs/GUIA-USUARIO.md`](docs/GUIA-USUARIO.md).

## Desarrollo

```
npm ci
npm run dev          # http://localhost:5173
npm run check        # tipos + lint + pruebas
npm run test:e2e     # E2E en 1280×800 y 844×390 (celular horizontal)
```

En local, las E2E pueden usar el Edge o el Chrome instalados en lugar de descargar Chromium:
`PW_CHANNEL=msedge npm run test:e2e` (en PowerShell: `$env:PW_CHANNEL='msedge'; npm run test:e2e`).

## Publicar en Cloudflare Pages

La app es estática (HashRouter, sin reglas de reescritura ni variables de entorno).

1. Sube el repositorio a GitHub y comprueba que la integración continua (`.github/workflows/ci.yml`) quede en verde.
2. En Cloudflare: **Workers & Pages → Create → Pages → Connect to Git** y elige el repositorio.
3. Configuración de compilación:
   - Framework preset: **None** (o Vite)
   - Build command: `npm run build`
   - Build output directory: `dist`
   - Variable de entorno `NODE_VERSION` = `24`
4. Guarda y despliega. Cada `push` a la rama principal publica una versión nueva.
5. Marca la versión: `git tag v1.0.0 && git push origin v1.0.0`.
