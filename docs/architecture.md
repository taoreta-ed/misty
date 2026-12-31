# Arquitectura Agnóstica a la Tecnología

En la industria, un sistema de diseño independiente del framework o lenguaje se estructura como **documentación y tokens como código (*docs-as-code*)** en **3 capas**:

```mermaid
flowchart LR
    P["Generador de paletas\nlib/palette.mjs (OKLCH)"]
    T["1. Design Tokens\npackages/tokens/src/*.json\n(Estándar W3C DTCG)"]
    C["2. Compilador\nStyle Dictionary v4"]
    CSS["Web / Tauri / Electron\ndist/css/tokens.css\n(--misty-*, claro y oscuro)"]
    RS["(Fase 4) Rust Nativo\ndist/rust/tokens.rs\n(iced / GPUI / Slint)"]
    WC["3. Adaptador Web\npackages/web\n(Web Components con Lit)"]
    LAB["Laboratorio Visual\napps/lab (Vite)"]

    P --> T
    P -.-> LAB
    T --> C
    C --> CSS
    C -.-> RS
    CSS --> WC
    CSS --> LAB
    WC --> LAB
```

---

## Las 3 Capas

### 1. Fuente de Verdad en Tokens (`packages/tokens`)
Todos los valores visuales (colores, opacidades, blur, radios, sombras, espaciados y tipografía) viven en archivos JSON siguiendo el formato **W3C Design Tokens Community Group (DTCG)**.

Las paletas de color no se escriben a mano: `lib/palette.mjs` genera rampas de 10 pasos en OKLCH a partir de un color base, y `scripts/build-palettes.mjs` las vuelca a `src/primitive/palette.json`. `generatePalette()` se exporta en `@misty-ds/tokens/palette` para que el laboratorio regenere la paleta en vivo. Ver [tokens.md](tokens.md).

### 2. Compilador Multi-plataforma (`Style Dictionary v4`)
Traduce los JSON a artefactos consumibles por cada plataforma:
- **Hoy:** `dist/css/tokens.css` (variables CSS `--misty-*`, con los temas claro y oscuro) y un mapa plano por tema: `dist/json/tokens.json` y `dist/json/tokens.dark.json`.
- **Futuro (Rust):** Al registrar un `format` personalizado en [style-dictionary.config.mjs](../packages/tokens/style-dictionary.config.mjs), el mismo árbol de tokens generará `dist/rust/tokens.rs` con constantes tipadas (`pub const GLASS_OPACITY: f32 = 0.55;`, colores RGBA, radios y elevaciones) listas para frameworks como `iced`, `GPUI` o `Slint`.

### 3. Especificación + Adaptadores por Plataforma
- **Especificación agnóstica** ([components.md](components.md)): define anatomía, variantes, estados y accesibilidad sin amarrarse a un framework.
- **Adaptador Web (`@misty-ds/web`)**: **Web Components** con [Lit](https://lit.dev) (única dependencia, ~5 KB). Siguen siendo elementos estándar, utilizables en HTML plano, React, Vue, Svelte o Tauri. Los controles son *form-associated* (`ElementInternals`) y comparten las clases base `MistyFormControl` y `MistyCheckable`. Los tipos y los datos de autocompletado se generan desde el JSDoc del código al publicar (`prepack`), así que no hay una segunda definición que mantener.
- **Laboratorio Visual (`apps/lab`)**: entorno interactivo para calibrar materiales en vivo antes de congelar valores en los tokens. Lee sus valores por defecto de `@misty-ds/tokens/json` y `@misty-ds/tokens/json/dark`, así que nunca se desincroniza de la fuente de verdad.
