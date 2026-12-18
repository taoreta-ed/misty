# Misty Design System

**Español** · [English](README.en.md)

**Misty** es un sistema de diseño agnóstico a la tecnología cuya identidad visual combina **cristales ligeros y esmerilados** (inspirados en Windows 7 Aero), **jerarquía física sutil por elevación** (inspirada en Material Design) y un **sistema de color en capas translúcidas** (inspirado en Arco Design): paletas de 10 pasos y rellenos, bordes y tintes con alfa.

<!-- Cuando GitHub Pages esté activo:
**[Demo en vivo](https://taoreta-ed.github.io/misty/)**
-->

![Laboratorio de Misty sobre el fondo Misty Sky](https://raw.githubusercontent.com/taoreta-ed/misty/main/docs/images/lab-sky-light.png)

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
- [Roadmap](docs/roadmap.md) — Plan por fases (tipografías, generador de fondos, modo oscuro y target nativo en Rust).

---

## Licencia

[MIT](LICENSE) © 2026 Eduardo Castro
