# Design Tokens

Los tokens de Misty están organizados en dos niveles dentro de `packages/tokens/src/`:

1. **Tokens Primitivos (`primitive/`)**: Valores puros sin contexto de uso (`color.json`, `dimension.json`, `glass.json`).
2. **Tokens Semánticos (`semantic/`)**: Intención de diseño mapeada a primitivos (`light.json`, `elevation.json`, `motion.json`, `typography.json`).

---

## Valores Calibrados Actuales (Fase 1 · Modo Claro)

| Token CSS | Valor por defecto | Descripción |
| :--- | :--- | :--- |
| `--misty-glass-opacity-base` | `0.5` | Opacidad base del cristal (nivel 2; nivel 1 y 3 derivan vía `calc()`) |
| `--misty-glass-blur` | `4px` | Radio de desenfoque *backdrop-filter* |
| `--misty-glass-saturate` | `145%` | Saturación del fondo detrás del cristal |
| `--misty-glass-specular-opacity` | `0` | Opacidad del bisel especular superior de `1px` |
| `--misty-glass-border-opacity` | `0.55` | Opacidad del borde cristalino exterior |
| `--misty-glass-shadow-strength` | `0.4` | Multiplicador global de sombras Material |
| `--misty-radius-sm` | `3px` | Radio pequeño (inputs) |
| `--misty-radius-md` | `4px` | Radio estándar (superficies, tarjetas) |
| `--misty-radius-lg` | `8px` | Radio amplio (botones) |
| `--misty-radius-pill` | `9999px` | Forma de píldora (badges, pista del toggle) |
| `--misty-accent-base` | `#5B5CE6` | Color de acento Iris por defecto |
| `--misty-accent-rgb` | `91, 92, 230` | Triplete RGB del acento para transparencias |

---

## Radio de Esquinas

Los radios se definen en `packages/tokens/src/primitive/dimension.json`. Uso actual en `@misty/web`:

| Componente | Elemento | Radio |
| :--- | :--- | :--- |
| `<misty-surface>` | Contenedor | `--misty-radius-md` |
| `<misty-button>` | Botón | `--misty-radius-lg` |
| `<misty-input>` | Campo | `--misty-radius-sm` |
| `<misty-checkbox>` | Casilla | `5px` fijo (no usa token) |
| `<misty-badge>` | Etiqueta | `--misty-radius-pill` |
| `<misty-toggle>` | Pista / perilla | `--misty-radius-pill` / `50%` |

Notas:

- Los componentes leen `var(--misty-radius-*)` **sin valor de respaldo**. Para que haya esquinas redondeadas, el proyecto que los usa debe compilar los tokens (`pnpm tokens:build`) e importar `@misty/tokens/css`; si no, el radio queda en `0`.
- El slider **Radio de esquinas** del calibrador solo modifica `--misty-radius-md`. `sm`, `lg` y `pill` no cambian con él, y **Copiar tokens** solo exporta `--misty-radius-md`: los otros radios hay que ajustarlos a mano en `dimension.json`.

---

## Flujo de Calibración en Vivo

1. Ejecuta `pnpm dev` para abrir el Laboratorio Visual.
2. Ajusta los sliders del panel **Calibrador**; los cambios actualizan las variables `--misty-*` en `:root` en tiempo real y atraviesan el Shadow DOM de todos los Web Components.
3. Pulsa **Copiar tokens** para obtener el snapshot JSON y trasladarlo a `packages/tokens/src/`.
4. Ejecuta `pnpm tokens:build` para regenerar `dist/css/tokens.css` y `dist/json/tokens.json`.
