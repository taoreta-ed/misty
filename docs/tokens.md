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
| `--misty-radius-sm` | `3px` | Radio pequeño (botones, inputs, checkboxes) |
| `--misty-radius-md` | `4px` | Radio estándar (superficies, tarjetas) |
| `--misty-radius-lg` | `8px` | Radio amplio para contenedores grandes |
| `--misty-accent-base` | `#5B5CE6` | Color de acento Iris por defecto |
| `--misty-accent-rgb` | `91, 92, 230` | Triplete RGB del acento para transparencias |

---

## Flujo de Calibración en Vivo

1. Ejecuta `pnpm dev` para abrir el Laboratorio Visual.
2. Ajusta los sliders del panel **Calibrador**; los cambios actualizan las variables `--misty-*` en `:root` en tiempo real y atraviesan el Shadow DOM de todos los Web Components.
3. Pulsa **Copiar tokens** para obtener el snapshot JSON y trasladarlo a `packages/tokens/src/`.
4. Ejecuta `pnpm tokens:build` para regenerar `dist/css/tokens.css` y `dist/json/tokens.json`.
