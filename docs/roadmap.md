# Roadmap de Misty

## Fase 1 — Base Visual y Arquitectura (Completada)
- Monorepo `pnpm` con tokens W3C DTCG compilados mediante Style Dictionary v4.
- Calibración del material de cristal ligero en Modo Claro (`opacity: 0.5`, `blur: 4px`, `radius-md: 4px` (sm `3px`, lg `8px`), `shadow: 0.4`, acento Iris `#5B5CE6`).
- 6 Web Components estándar (`surface`, `button`, `input`, `toggle`, `checkbox`, `badge`).
- Laboratorio visual interactivo en Vite con 4 fondos de prueba y calibrador en vivo.
- Documentación base en `docs/`.

---

## Fase 2 — Tipografía y Componentes de Navegación / Composición
- Selección de familias tipográficas definitivas (sans-serif de interfaz + monoespaciada para datos/código) y escala tipográfica completa.
- Nuevos componentes:
  - Barra superior / navegación estilo ventana (`<misty-navbar>`).
  - Pestañas (`<misty-tabs>`).
  - Diálogo / Modal flotante (`<misty-dialog>`).
  - Select / Menú desplegable y notificaciones tipo Toast.

---

## Fase 3 — Modo Oscuro y Generador de Fondos
- Tema oscuro (`semantic/dark.json`) calibrado para cristal ahumado con alto contraste.
- **Generador Procedural de Fondos Misty**: herramienta integrada en el laboratorio para crear, personalizar y exportar fondos SVG/CSS/Canvas inspirados en *Misty Sky* y *Frosted Meadow* (mallas suaves, auroras y paletas armónicas con el acento activo).

---

## Fase 4 — Target Nativo para Rust (`packages/rust`)
- Extensión en [style-dictionary.config.mjs](file:///Users/admin/dev/misty/packages/tokens/style-dictionary.config.mjs) para generar `dist/rust/tokens.rs` automáticamente desde los mismos JSON.
- Guía y adaptador de ejemplo para frameworks de UI en Rust (`iced`, `GPUI` o `Slint`).
