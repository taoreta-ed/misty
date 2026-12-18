# Roadmap de Misty

## Fase 1 — Base Visual y Arquitectura (Completada)
- Monorepo `pnpm` con tokens W3C DTCG compilados mediante Style Dictionary v4.
- Calibración del material de cristal ligero en Modo Claro (`opacity: 0.5`, `blur: 4px`, `radius-md: 4px` (sm `3px`, lg `8px`), `shadow: 0.4`, acento Iris `#5B5CE6`).
- 6 Web Components estándar (`surface`, `button`, `input`, `toggle`, `checkbox`, `badge`).
- Laboratorio visual interactivo en Vite con 4 fondos de prueba y calibrador en vivo.
- Documentación base en `docs/`.

---

## v0.2 — Color en capas y Lit (Completada)
- Sistema de color estilo Arco: paletas de 10 pasos generadas en OKLCH (`lib/palette.mjs`) y capas semánticas translúcidas (`text`, `fill`, `border`, `surface`, `accent-light`, estados).
- Verificación automática de contraste WCAG AA sobre cristal (`pnpm tokens:check`).
- Componentes migrados a Lit, *form-associated* y sin colores fijos; nueva variante de botón `tinted`, badge `info` y `dot`, checkbox `indeterminate`.
- Laboratorio con sección de color, paleta regenerada en vivo y formulario de prueba.
- Tokens emitidos bajo `:root, [data-theme="light"]`, preparados para el modo oscuro.

---

## Fase 2 — Tipografía y Componentes de Navegación / Composición
- ~~Selección de familias tipográficas~~ ✔ Figtree + JetBrains Mono, alojadas en `@misty-ds/tokens/fonts`. Falta la escala tipográfica completa (alturas de línea y estilos de título).
- Nuevos componentes:
  - Barra superior / navegación estilo ventana (`<misty-navbar>`).
  - Pestañas (`<misty-tabs>`).
  - Diálogo / Modal flotante (`<misty-dialog>`).
  - Select / Menú desplegable y notificaciones tipo Toast.

---

## Fase 3 — Modo Oscuro y Generador de Fondos
- Tema oscuro (`dark.json` bajo `[data-theme="dark"]`): `glass.tint` ahumado, `fill` y `border` en blanco con alfa (como los fills oscuros de Arco), y la verificación de contraste extendida a ese tema.
- **Generador Procedural de Fondos Misty**: herramienta integrada en el laboratorio para crear, personalizar y exportar fondos SVG/CSS/Canvas inspirados en *Misty Sky* y *Frosted Meadow* (mallas suaves, auroras y paletas armónicas con el acento activo).

---

## Fase 4 — Target Nativo para Rust (`packages/rust`)
- Extensión en [style-dictionary.config.mjs](../packages/tokens/style-dictionary.config.mjs) para generar `dist/rust/tokens.rs` automáticamente desde los mismos JSON.
- Incluir los archivos TTF de Figtree y JetBrains Mono (Fontsource solo distribuye `woff2`), descargados de sus repositorios oficiales, para incrustarlos en la app nativa.
- Guía y adaptador de ejemplo para frameworks de UI en Rust (`iced`, `GPUI` o `Slint`).
