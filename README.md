# Misty Design System

**Español** · [English](README.en.md)

**Misty** es un sistema de diseño agnóstico a la tecnología cuya identidad visual combina **cristales ligeros y esmerilados** (inspirados en Windows 7 Aero), **jerarquía física sutil por elevación** (inspirada en Material Design) y un **sistema de color en capas translúcidas** (inspirado en Arco Design): paletas de 10 pasos y rellenos, bordes y tintes con alfa.

<!-- Cuando GitHub Pages esté activo:
**[Demo en vivo](https://taoreta-ed.github.io/misty/)**
-->

![Laboratorio de Misty sobre el fondo Misty Sky](docs/images/lab-sky-light.png)

---

## Capturas

El laboratorio sobre sus seis fondos de prueba y cada grupo de componentes. Se regeneran con `pnpm screenshots`.

| Misty Sky | Frosted Meadow |
| --- | --- |
| ![Misty Sky](docs/images/lab-sky-light.png) | ![Frosted Meadow](docs/images/lab-meadow-light.png) |
| **Geometric Grid** | **Clean Neutral** |
| ![Geometric Grid](docs/images/lab-grid-light.png) | ![Clean Neutral](docs/images/lab-neutral-light.png) |
| **Milky Way** | **8-bit Day** |
| ![Milky Way](docs/images/lab-milkyway-light.png) | ![8-bit Day](docs/images/lab-pixel-light.png) |

**Color**

![Color](docs/images/01-color-light.png)

**Superficies y elevación**

![Superficies y elevación](docs/images/02-superficies-y-elevacion-light.png)

**Botones**

![Botones](docs/images/03-botones-light.png)

**Controles de entrada**

![Controles de entrada](docs/images/04-controles-de-entrada-light.png)

**Badges y vista compuesta**

![Badges y vista compuesta](docs/images/05-badges-y-vista-compuesta-light.png)

**Formulario nativo**

![Formulario nativo](docs/images/06-formulario-nativo-light.png)

### Modo oscuro

Los mismos fondos en versión nocturna. *8-bit Day* pasa a ser **8-bit Night**.

| Misty Sky | Milky Way |
| --- | --- |
| ![Misty Sky (modo oscuro)](docs/images/lab-sky-dark.png) | ![Milky Way (modo oscuro)](docs/images/lab-milkyway-dark.png) |
| **8-bit Night** | **Frosted Meadow** |
| ![8-bit Night (modo oscuro)](docs/images/lab-pixel-dark.png) | ![Frosted Meadow (modo oscuro)](docs/images/lab-meadow-dark.png) |
| **Geometric Grid** | **Clean Neutral** |
| ![Geometric Grid (modo oscuro)](docs/images/lab-grid-dark.png) | ![Clean Neutral (modo oscuro)](docs/images/lab-neutral-dark.png) |

<details>
<summary>Componentes en modo oscuro</summary>

**Color**

![Color (modo oscuro)](docs/images/01-color-dark.png)

**Superficies y elevación**

![Superficies y elevación (modo oscuro)](docs/images/02-superficies-y-elevacion-dark.png)

**Botones**

![Botones (modo oscuro)](docs/images/03-botones-dark.png)

**Controles de entrada**

![Controles de entrada (modo oscuro)](docs/images/04-controles-de-entrada-dark.png)

**Badges y vista compuesta**

![Badges y vista compuesta (modo oscuro)](docs/images/05-badges-y-vista-compuesta-dark.png)

**Formulario nativo**

![Formulario nativo (modo oscuro)](docs/images/06-formulario-nativo-dark.png)

</details>

---

## Inicio Rápido

Requisitos: `Node.js` (v20+) y `pnpm`.

```bash
# Instalar dependencias del monorepo
pnpm install

# Compilar tokens + iniciar el laboratorio visual en http://localhost:5173
pnpm dev

# Solo compilar tokens (paletas + W3C DTCG JSON -> CSS / JSON)
pnpm tokens:build

# Verificar contraste WCAG AA del texto sobre cristal
pnpm tokens:check

# Build completo: tokens + contraste + laboratorio
pnpm build

# Regenerar las capturas de docs/images/ (después de pnpm build)
pnpm screenshots
```

---

## Usar Misty en otro proyecto

```bash
pnpm add @misty-ds/web @misty-ds/tokens
```

```js
import '@misty-ds/tokens/css';   // variables --misty-* (obligatorio)
import '@misty-ds/tokens/fonts'; // Figtree + JetBrains Mono (opcional)
import '@misty-ds/web';          // registra <misty-surface>, <misty-button>, …
```

El tema por defecto es el claro. Para el oscuro, pon `data-theme="dark"` en `<html>` o en cualquier contenedor ([detalles](docs/tokens.md#7-modo-oscuro)).

Para probar cambios sin publicar, enlaza el monorepo local desde el otro proyecto (ejecuta antes `pnpm tokens:build` aquí):

```bash
pnpm add link:../misty/packages/web link:../misty/packages/tokens
```

---

## Publicar una versión

Los paquetes `@misty-ds/tokens` y `@misty-ds/web` se publican en npm bajo la organización `misty-ds`, siempre con la misma versión. Mientras sea `0.x`, cualquier versión *minor* puede romper la API.

```bash
pnpm version:packages minor   # o patch; sube la versión de ambos paquetes
pnpm release:check            # build + contraste + simulación de lo que se publicaría
pnpm release                  # publica en npm (requiere `npm login`)
git commit -am "release: v0.3.0" && git tag v0.3.0 && git push --follow-tags
```

`pnpm publish` sustituye `workspace:^` por la versión real y compila los tokens antes de empaquetar (`prepack`).

---

## Estructura del Proyecto

```text
misty/
├── packages/
│   ├── tokens/     # Fuente de verdad W3C DTCG + generador de paletas + Style Dictionary v4
│   └── web/        # Web Components con Lit, form-associated (@misty-ds/web)
├── apps/
│   └── lab/        # Laboratorio visual interactivo en Vite (@misty-ds/lab)
└── docs/           # Documentación viva del sistema de diseño (docs-as-code)
```

---

## Documentación

- [Principios de Diseño](docs/design-principles.md) — Pilares visuales, estética del cristal y guía de *Do's & Don'ts*.
- [Arquitectura Agnóstica](docs/architecture.md) — Cómo se separan tokens, especificaciones y adaptadores (Web y futuro soporte para Rust).
- [Design Tokens](docs/tokens.md) — Paletas de 10 pasos, capas semánticas translúcidas, parámetros del cristal y flujo de calibración.
- [Especificación de Componentes](docs/components.md) — Anatomía, variantes, estados y contratos de accesibilidad de los componentes base.
- [Roadmap](docs/roadmap.md) — Plan por fases (tipografías, generador de fondos y target nativo en Rust).

---

## Licencia

[MIT](LICENSE) © 2026 Eduardo Castro
