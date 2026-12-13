# Misty Design System

**Misty** es un sistema de diseño agnóstico a la tecnología cuya identidad visual combina **cristales ligeros y esmerilados** (inspirados en Windows 7 Aero) con **jerarquía física sutil por elevación** (inspirada en Material Design), acentos planos tintados y transiciones suaves.

---

## Inicio Rápido

Requisitos: `Node.js` (v20+) y `pnpm`.

```bash
# Instalar dependencias del monorepo
pnpm install

# Compilar tokens + iniciar el laboratorio visual en http://localhost:5173
pnpm dev

# Solo compilar tokens (W3C DTCG JSON -> CSS / JSON)
pnpm tokens:build

# Verificar build de producción del laboratorio
pnpm build
```

---

## Estructura del Proyecto

```text
misty/
├── packages/
│   ├── tokens/     # Fuente de verdad en W3C DTCG JSON + Style Dictionary v4
│   └── web/        # Web Components estándar sin dependencias (@misty/web)
├── apps/
│   └── lab/        # Laboratorio visual interactivo en Vite (@misty/lab)
└── docs/           # Documentación viva del sistema de diseño (docs-as-code)
```

---

## Documentación

- [Principios de Diseño](docs/design-principles.md) — Pilares visuales, estética del cristal y guía de *Do's & Don'ts*.
- [Arquitectura Agnóstica](docs/architecture.md) — Cómo se separan tokens, especificaciones y adaptadores (Web y futuro soporte para Rust).
- [Design Tokens](docs/tokens.md) — Catálogo de tokens primitivos/semánticos, valores calibrados y flujo de calibración en vivo.
- [Especificación de Componentes](docs/components.md) — Anatomía, variantes, estados y contratos de accesibilidad de los componentes base.
- [Roadmap](docs/roadmap.md) — Plan por fases (tipografías, generador de fondos, modo oscuro y target nativo en Rust).
