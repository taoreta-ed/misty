# Design Tokens

Los tokens viven en `packages/tokens/src/` en formato **W3C DTCG** y se compilan con Style Dictionary v4 a `dist/css/tokens.css` (variables `--misty-*`) y `dist/json/tokens.json`.

```text
packages/tokens/
├── lib/palette.mjs            # Generador de paletas OKLCH (compartido por el build y el lab)
├── scripts/build-palettes.mjs # Colores base → src/primitive/palette.json
├── scripts/check-contrast.mjs # Verificación WCAG de texto sobre cristal
└── src/
    ├── primitive/  palette.json (generado) · glass.json · dimension.json
    └── semantic/   light.json · elevation.json · motion.json · typography.json · components.json
```

---

## 1. Paletas de 10 pasos (estilo Arco)

Cada familia de color se **genera** desde un único color base, que se convierte en el **paso 6**:

| Pasos | Uso típico |
| :--- | :--- |
| 1–2 | Fondos lavados y tintes muy suaves |
| 3–4 | Bordes de color y estados deshabilitados |
| 5 | Hover de elementos sólidos |
| **6** | **Color base**: botones sólidos, toggles, checkboxes |
| 7 | Estado activo/presionado |
| 8–10 | Texto de color sobre fondos claros |

Familias actuales (en `scripts/build-palettes.mjs`): `iris` (acento, `#5B5CE6`), `gray` (`#64748B`), `blue` (info), `green` (éxito), `orange` (aviso), `red` (peligro).

> **No edites `palette.json` a mano.** Cambia el color base en `BASES` y ejecuta `pnpm tokens:build`.

---

## 2. Capas semánticas translúcidas

Los componentes **solo** consumen tokens semánticos. A diferencia de Arco, donde los rellenos son grises opacos, en Misty **son colores con alfa**, de modo que los controles se funden con el cristal y con el fondo.

| Grupo | Tokens | Definición |
| :--- | :--- | :--- |
| Texto | `--misty-text-1…4` | gray-10 / 9 / 8 / 5 (primario, secundario, terciario, deshabilitado) |
| Texto sobre acento | `--misty-text-on-accent` | blanco |
| Rellenos | `--misty-fill-1…4` | gray-10 al 4 / 7 / 11 / 16 % |
| Bordes | `--misty-border-1…4` | gray-10 al 6 / 10 / 16 / 26 % |
| Superficies | `--misty-surface-1/2/3/popup` | tinte del cristal a `opacity − 10 %`, `opacity`, `+14 %`, `+30 %` |
| Campos | `--misty-surface-field`, `--misty-surface-field-focus` | `opacity + 8 %` en reposo, `+36 %` con foco |
| Acento | `--misty-accent-1…10` | referencia a `iris-1…10` |
| Tintes de acento | `--misty-accent-light-1…4` | accent-6 al 8 / 14 / 22 / 32 % |
| Texto de acento | `--misty-accent-text` | iris-8 |
| Estados | `--misty-{success,warning,danger,info}-6`, `-light-1…4`, `-text` | misma receta que el acento |
| Foco | `--misty-focus-ring` | accent-6 al 32 % |
| Material de cristal | `--misty-glass-effect-filter`, `-edge`, `-highlight`, `-outline` | `backdrop-filter`, canto blanco de 1 px, highlight superior y contorno oscuro |
| Elevación | `--misty-elevation-1…3` | sombra de 2 capas; su alfa se escala con `--misty-glass-shadow-strength` |

Las transparencias usan `color-mix(in srgb, <color> N%, transparent)`, así que **no hacen falta tripletes RGB**: si cambias un color de la paleta, todos sus tintes se recalculan solos.

---

## 3. Parámetros del cristal (`primitive/glass.json`)

| Token CSS | Valor | Descripción |
| :--- | :--- | :--- |
| `--misty-glass-tint` | `#FFFFFF` | Color lechoso del cristal (en modo oscuro será un tono ahumado) |
| `--misty-glass-opacity` | `0.5` | Alfa base, que corresponde a `surface-2` |
| `--misty-glass-nested` | `0.5` | Multiplicador de opacidad para el cristal dentro de otro cristal (ver *Cristal anidado*) |
| `--misty-glass-blur` | `4px` | Desenfoque del `backdrop-filter` |
| `--misty-glass-saturate` | `145%` | Realce de saturación del fondo |
| `--misty-glass-specular` | `0` | Highlight interior superior (borde Aero); `0` = desactivado |
| `--misty-glass-edge` | `0` | Alfa del canto blanco de 1 px |
| `--misty-glass-outline` | `1` | Contorno oscuro de 1 px que separa los paneles del fondo (`1` = activado, `0` = desactivado) |
| `--misty-glass-shadow-strength` | `0` | Multiplicador global de las sombras |
| `--misty-badge-outline` | `1` | Borde tintado de 1 px en los badges, que los distingue de los botones (`1` = activado, `0` = desactivado; en `semantic/components.json`) |
| `--misty-badge-border-width` | `2px` | Grosor del borde de los badges, mayor que el de 1 px de los botones |
| `--misty-radius-sm / md / lg` | `11 / 15 / 30px` | Controles / superficies / botones |

---

### Cristal anidado
Las capas translúcidas se suman: un surface-3 (64 %) sobre un surface-1 (40 %) queda en torno al 78 % de blanco. Además, un segundo `backdrop-filter` solo captura el relleno lechoso del panel padre y lo vuelve a pintar. Por eso, cuando un `misty-surface` está dentro de otro:
- su opacidad se multiplica por `--misty-glass-nested` (0.5 por defecto);
- su desenfoque se desactiva, porque el padre ya desenfoca la página.

Las superficies de primer nivel (header, tarjetas, calibrador) no cambian.

## Tipografía

| Token CSS | Familia | Uso |
| :--- | :--- | :--- |
| `--misty-font-family-sans` | **Figtree** (variable, 300–900) | Toda la interfaz |
| `--misty-font-family-mono` | **JetBrains Mono** (variable) | Código, nombres de tokens y datos |

Ambas son OFL y vienen alojadas en el propio paquete (Fontsource). La aplicación debe cargarlas una vez:

```js
import '@misty-ds/tokens/css';
import '@misty-ds/tokens/fonts';
```

Si no se cargan, los tokens caen a la fuente del sistema. Escala de tamaños: `2xs` 11 px (badges), `xs` 12, `sm` 13, `md` 14, `lg` 16 y `xl` 20 px.

## 4. Contraste garantizado

`pnpm tokens:check` compone cada superficie translúcida sobre seis fondos representativos (blanco, neutro y el punto más saturado de cada escena del lab) y verifica que `text-1…3`, `accent-text` y los textos de estado alcanzan **WCAG AA (≥ 4.5:1)**. También comprueba el texto de cada badge sobre su propio tinte (`*-light-2`) encima del cristal. Se ejecuta automáticamente dentro de `pnpm build`.

---

## 5. Flujo de calibración

1. `pnpm dev` abre el laboratorio.
2. Ajusta los sliders y el color de acento: la paleta se regenera en vivo con el mismo `generatePalette()` del build.
3. **Copiar tokens** genera un snapshot DTCG: copia los valores a `glass.json` y `dimension.json`, y el color base de acento a `BASES.iris` en `build-palettes.mjs`.
4. `pnpm build` recompila los tokens, verifica el contraste y construye el lab.

---

## 6. Radio de esquinas

Los radios se definen en `packages/tokens/src/primitive/dimension.json`. Uso en `@misty-ds/web`:

| Componente | Elemento | Radio |
| :--- | :--- | :--- |
| `<misty-surface>` | Contenedor | `--misty-radius-md` |
| `<misty-button>` | Botón | `--misty-radius-lg` |
| `<misty-input>` | Campo | `--misty-radius-sm` |
| `<misty-checkbox>` | Casilla | `--misty-radius-sm` |
| `<misty-badge>` | Etiqueta | `--misty-radius-pill` |
| `<misty-toggle>` | Pista / perilla | `--misty-radius-pill` / `50%` |

Notas:

- Los componentes leen `var(--misty-radius-*)` **sin valor de respaldo**. El proyecto que los usa debe importar `@misty-ds/tokens/css`; si no, el radio queda en `0`.
- El slider **Radio de esquinas** del calibrador controla `md` y deriva el resto manteniendo la proporción: `sm = md × 0.75` y `lg = md × 2`. **Copiar tokens** exporta los tres. `pill` no cambia.

---

## Preparado para modo oscuro

Todos los tokens se emiten bajo `:root, [data-theme="light"]`. Un tema oscuro solo necesita un `dark.json` que sobrescriba la capa semántica (por ejemplo `glass.tint` ahumado, `fill` en blanco con alfa y `text` invertido) y una segunda salida con el selector `[data-theme="dark"]`. Los componentes no cambian.
