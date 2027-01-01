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

## v0.2 — Publicación en npm (Completada)
- Paquetes publicados como `@misty-ds/tokens` y `@misty-ds/web` (v0.2.0) bajo la organización `misty-ds`, con licencia MIT.
- Flujo de publicación con `pnpm version:packages`, `pnpm release:check` y `pnpm release`; los tokens se compilan y verifican en `prepack`.
- README por paquete con instrucciones de uso.

---

## v0.3.0 — Modo oscuro y cristal recalibrado
Cambios respecto a la `0.2.0`:

- **Modo oscuro**: bloque `[data-theme="dark"]` en `@misty-ds/tokens/css` y nuevo export `@misty-ds/tokens/json/dark`.
- **Cristal recalibrado** (cambia el aspecto de las aplicaciones existentes): `glass.opacity` 0.5 → 0.55, `glass.nested` 0.5 → 0.9, `glass.saturate` 145 % → 160 % y `glass.outline` 1 → 0.
- **Mensaje de validación** en toggle y checkbox: por defecto pasa a ser el nativo del navegador, y `missing-message` permite cambiarlo.
- El asterisco de los campos obligatorios usa `danger-text` en lugar de `danger-6`.

---

## v0.4.0 — Fondos, enlaces y tema
Cambios respecto a la `0.3.0`. El detalle está en el changelog de [tokens](../packages/tokens/CHANGELOG.md) y de [web](../packages/web/CHANGELOG.md):

- **Fondos**: `<misty-backdrop>`, en `@misty-ds/web/backdrop`.
- **Enlaces con aspecto de botón**: `href` en `misty-button`.
- **Tema**: `initTheme()` y `themeScript()`, en `@misty-ds/tokens/theme`.
- **Tokens nuevos**: acento sobre el fondo e íconos de acento y de estado. El punto de `misty-badge` se ve más claro en oscuro.
- **Tipos y autocompletado** en ambos paquetes.

---

## v0.5.0 — Formularios y accesibilidad
Cambios respecto a la `0.4.0`. El detalle está en el changelog de [tokens](../packages/tokens/CHANGELOG.md) y de [web](../packages/web/CHANGELOG.md):

- **Formularios**: los controles se comportan como los nativos (`Enter`, `event.submitter`, `click()`, `<label>`, `reset` y `disabled`).
- **Accesibilidad**: `aria-label`, alto contraste, y foco y bordes con contraste de 3:1, verificado en `tokens:check`.
- **iPhone**: Safari ya no amplía la página al tocar un `misty-input`.
- **CI**: build y pruebas en cada *pull request*.

---

## v0.6.0 — Select y diálogo
Cambios respecto a la `0.5.0`. El detalle está en el [changelog de web](../packages/web/CHANGELOG.md):

- **Select y diálogo**: `<misty-select>`, con lista de cristal propia (o la del sistema si el navegador no admite `popover`), y `<misty-dialog>`, que en el teléfono queda abajo y por encima del teclado.
- **`misty-input` completo**: `readonly`, `minlength`, `maxlength`, `pattern`, `min` / `max` / `step` e `inputmode`.
- **`<label>` externo**: da nombre accesible a los controles.

---

## v0.7.0 — API pública
Cambios respecto a la `0.6.0`. El detalle está en el changelog de [tokens](../packages/tokens/CHANGELOG.md) y de [web](../packages/web/CHANGELOG.md):

- **[API pública](api.md)**: qué es estable, qué puede cambiar y qué es interno, con una prueba que avisa si algo cambia.
- **Badge**: el color pasa a `tone` y la forma a `variant`, como en el botón.
- **`@misty-ds/web/base`**: clases y estilos para crear controles propios (experimental).
- **Acento**: se cambia con `--misty-accent-1…10`.

---

## v0.8.0 — Bordes suaves y reglas de uso
Cambios respecto a la `0.7.0`. El detalle está en el changelog de [tokens](../packages/tokens/CHANGELOG.md) y de [web](../packages/web/CHANGELOG.md):

- **Controles sin bordes marcados**: los campos se separan por su relleno, y la casilla, ahora cuadrada, y el toggle llevan un borde suave. El contorno marcado vuelve con `prefers-contrast: more`.
- **[Qué hacer y qué evitar](design-principles.md#qué-hacer-y-qué-evitar)**: reglas de uso por tema y por componente, sacadas de 15 páginas de prueba.
- **`misty-button`**: pasa su estado ARIA a los lectores de pantalla y se crea más rápido cuando hay cientos.

---

## Camino a la v1
1. **Con la `0.8.0`**: usarla en un proyecto real y completar la lista de teléfonos.
2. **Mientras tanto**: guía de uso por componente y escala tipográfica, que solo añaden.
3. **`1.0.0-rc.1`**: todo lo anterior junto. Se publica con `--tag next`, para que `latest` no apunte a ella.
4. **`1.0.0`**: la misma, si la rc no descubre nada que obligue a romper la API.

- Candidatos para la 1.x, porque solo añaden: `tone` en `misty-button`, `helper`, `error` y *parts* en toggle y checkbox, `setCustomValidity()` y tipos de JSX.
- Para la 1.x: editor de gradientes, navbar, pestañas, toasts y Rust.

---

## Fase 2 — Presentación, Temas y Fondos
- ~~**Capturas en el README**~~ ✔ `pnpm build && pnpm screenshots` (Playwright) genera la bienvenida del laboratorio sobre cada fondo y una imagen por sección en `docs/images/`, además de la imagen para compartir el enlace (`apps/lab/public/og.png`). Los README de la raíz las enlazan con rutas relativas; los de los paquetes, con URL absoluta de GitHub para que también se vean en npm. Hay que regenerarlas tras cada cambio visual.
- ~~**Rediseño del laboratorio**~~ ✔ Página pública en español e inglés: una bienvenida con una ventana de cristal que se arrastra sobre el nombre y, debajo, el laboratorio en tres capítulos (Fundamentos, Componentes y En contexto). El calibrador pasa a ser un panel flotante. Publicada en [GitHub Pages](https://taoreta-ed.github.io/misty/) con el workflow manual `deploy-lab.yml`.
- ~~**Modo oscuro**~~ ✔ `src/themes/dark.json` bajo `[data-theme="dark"]`: cristal ahumado, rellenos y bordes en blanco con alfa, texto invertido y contraste verificado en ambos temas. El laboratorio incluye el selector de tema y una versión de día y otra de noche de sus seis fondos, incluidos dos cielos pintados (*Milky Way* y *8-bit Day / Night*). Ver [tokens.md](tokens.md#7-modo-oscuro).
- **Fondos y editor de gradientes**: herramienta en el laboratorio para crear, personalizar y exportar fondos (gradientes, mallas suaves, auroras) en armonía con el acento activo, inspirados en *Misty Sky* y *Frosted Meadow*. Los fondos prediseñados ya se pueden usar con `<misty-backdrop>`; falta el editor.
- **Reglas de construcción y uso**: ficha por componente con cuándo usarlo y cuándo no, combinaciones recomendadas y ejemplos correctos e incorrectos, acompañada de sus capturas; en `docs/` y en el laboratorio. Incluye la guía para crear componentes nuevos a partir de `MistyFormControl` y `MistyCheckable`.
  - En `docs/` ✔: reglas por tema en [design-principles.md](design-principles.md#qué-hacer-y-qué-evitar) y por componente en [components.md](components.md), sacadas de 15 páginas de prueba. Falta la versión visual en el laboratorio y la guía de componentes nuevos.

---

## Fase 3 — Tipografía y Componentes de Navegación / Composición
- ~~Selección de familias tipográficas~~ ✔ Figtree + JetBrains Mono, alojadas en `@misty-ds/tokens/fonts`. Falta la escala tipográfica completa (alturas de línea y estilos de título).
- Nuevos componentes:
  - Barra superior / navegación estilo ventana (`<misty-navbar>`).
  - Pestañas (`<misty-tabs>`).
  - ~~Diálogo / Modal flotante (`<misty-dialog>`)~~ ✔ y ~~Select (`<misty-select>`)~~ ✔ en la `0.6.0`.
  - Menú desplegable y notificaciones tipo Toast.

---

## Fase 4 — Target Nativo para Rust (`packages/rust`)
- Extensión en [style-dictionary.config.mjs](../packages/tokens/style-dictionary.config.mjs) para generar `dist/rust/tokens.rs` automáticamente desde los mismos JSON.
- Incluir los archivos TTF de Figtree y JetBrains Mono (Fontsource solo distribuye `woff2`), descargados de sus repositorios oficiales, para incrustarlos en la app nativa.
- Guía y adaptador de ejemplo para frameworks de UI en Rust (`iced`, `GPUI` o `Slint`).

---

## Pendientes por revisar
Notas surgidas al usar Misty en otro sitio y comentarios recibidos. Lo marcado está en la `0.4.0`, salvo que indique otra versión.

- [ ] **Darle vida a la web**: animaciones y elementos que se muevan en la página del laboratorio, respetando `prefers-reduced-motion`. También detrás del cristal, con cuidado: cada cambio ahí recalcula el desenfoque de todos los paneles visibles.
  - Mejor breve o a saltos que continuo: una estrella fugaz de vez en cuando en *Milky Way*, o las nubes de *8-bit Day* avanzando un píxel cada medio segundo.
  - Opcional en `<misty-backdrop>`, con forma de pausarlo y sin salirse de los colores verificados en `check-contrast.mjs`.
  - Antes de decidir, medir la fluidez con y sin animación, también en teléfonos.
- [ ] **Ejemplos visuales de qué hacer y qué evitar**: una sección en el laboratorio con cada [regla](design-principles.md#qué-hacer-y-qué-evitar) y sus dos versiones, la mala y la buena, hechas con componentes de verdad para que sigan al tema.
  - De ahí salen también las imágenes para los docs, que hoy solo tienen dos ejemplos: los planes de precio y los iconos de línea.
- [ ] **Quitar el sol del fondo *8-bit Day***: es el disco amarillo de `painted-sky.js`; la versión de noche no tiene. Hay que regenerar las capturas.
- [x] **Campos sin borde marcado**: `misty-input` y `misty-select` se separan por relleno; en claro, con una línea muy suave (`border-field`), y en oscuro, sin ella y más claros que el panel. El contorno marcado vuelve con `prefers-contrast: more`. En la `0.8.0`.
- [x] **Casilla cuadrada**: radio de 5 px y borde suave (`border-3`), también en el toggle. En la `0.8.0`.
- [x] **Contraste de `primary` en hover**: ahora oscurece en lugar de aclarar, y en pantallas táctiles ya no se queda así después de tocar. Lo vigila `check-contrast.mjs`. En la `0.8.0`.
- [x] **`error = ''` deja el campo en rojo**: corregido en `misty-input` y `misty-select`. En la `0.8.0`.
- [x] **Estado de `misty-button` para lectores de pantalla**: `aria-pressed`, `aria-expanded`, `aria-haspopup` y `aria-current` llegan al botón interno. En la `0.8.0`.
- [ ] **Variante de peligro en `misty-button`**: aprobada; la cubre el `tone` previsto para la 1.x. Hoy se consigue [con unas líneas de CSS](components.md#dialog-misty-dialog).
- [ ] **Tamaños de título**: 28, 36 y 48 px, aprobados. La escala termina en 20 px.
- [ ] **Nivel de cristal para barras fijas**: aprobado como opción, más denso y con más desenfoque. `elevation="3"` sigue siendo lo normal.
- [ ] **Botón de solo icono**: hoy sale una píldora ancha; falta una forma cuadrada, de 36 px y de 44 al tacto.
- [x] **Publicar los fondos**: `<misty-backdrop scene="milkyway">`, en `@misty-ds/web/backdrop`. Ver [components.md](components.md#backdrop-misty-backdrop).
- [x] **Enlaces con aspecto de botón**: atributo `href` en `misty-button`.
- [x] **Utilidad para el tema**: `initTheme()` y `themeScript()` en `@misty-ds/tokens/theme`. Ver [tokens.md](tokens.md#utilidad-para-el-tema).
- [x] **Token para acento sobre el fondo**: `--misty-accent-text-on-backdrop`.
- [x] **Token para íconos de acento**: `--misty-accent-icon` y sus equivalentes de estado, que también usa el punto de `misty-badge`.
- [x] **Chip o etiqueta sin mayúsculas**: descartado. Los badges van siempre en mayúsculas por diseño; la regla está en [components.md](components.md#badge-misty-badge).
- [x] **Tipos y autocompletado**: `.d.ts`, `custom-elements.json` y datos para VS Code, generados al publicar.
- [x] **`CHANGELOG.md` en cada paquete**.
- [x] **Franjas blancas en el móvil (iOS)**: Safari recorta el fondo detrás de sus barras, así que la página toma ahí el color del borde más cercano de la escena. Comprobado en un iPhone; ver [testing.md](testing.md#registro).
- [x] **Texto ilegible en Samsung Internet**: descartado. Con su modo oscuro activado, el navegador repinta la página y no permite evitarlo ni detectarlo; no se adaptarán los componentes. Ver [tokens.md](tokens.md#navegadores-que-oscurecen-la-página).
