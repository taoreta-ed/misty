# Design Tokens

Los tokens viven en `packages/tokens/src/` en formato **W3C DTCG** y se compilan con Style Dictionary v4 a `dist/css/tokens.css` (variables `--misty-*`, con ambos temas) y `dist/json/tokens.json` / `tokens.dark.json`.

```text
packages/tokens/
├── palette.js                 # Entrada pública del generador: generatePalette()
├── lib/palette.mjs            # Generador de paletas OKLCH y utilidades de contraste para el build
├── scripts/build-palettes.mjs # Colores base → src/primitive/palette.json
├── scripts/check-contrast.mjs # Verificación WCAG de texto sobre cristal
└── src/
    ├── primitive/  palette.json (generado) · glass.json · dimension.json
    ├── themes/     dark.json (solo lo que cambia en oscuro)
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

Los valores de esta sección y la siguiente son los del tema claro; los del oscuro están en [Modo oscuro](#7-modo-oscuro).

Los componentes **solo** consumen tokens semánticos. A diferencia de Arco, donde los rellenos son grises opacos, en Misty **son colores con alfa**, de modo que los controles se funden con el cristal y con el fondo.

| Grupo | Tokens | Definición |
| :--- | :--- | :--- |
| Texto | `--misty-text-1…4` | gray-10 / 9 / 8 / 5 (primario, secundario, terciario, deshabilitado) |
| Texto sobre acento | `--misty-text-on-accent` | blanco |
| Rellenos | `--misty-fill-1…4` | gray-10 al 4 / 7 / 11 / 16 % |
| Bordes | `--misty-border-1…4` | gray-10 al 6 / 10 / 16 / 26 % |
| Borde de campos | `--misty-border-field` | `border-2`; también para los recuadros propios con `surface-field` |
| Borde de controles | `--misty-border-control` | gray-10 al 55 %; contorno de campos, casillas y toggles con `prefers-contrast: more` (los `border-1…4` solo decoran) |
| Superficies | `--misty-surface-1/2/3/popup` | tinte del cristal a `opacity − 10 %`, `opacity`, `+14 %`, `+30 %` |
| Campos | `--misty-surface-field`, `--misty-surface-field-focus` | `opacity + 8 %` en reposo, `+36 %` con foco. También para recuadros propios, como un área de texto |
| Acento | `--misty-accent-1…10` | referencia a `iris-1…10` |
| Tintes de acento | `--misty-accent-light-1…4` | accent-6 al 8 / 14 / 22 / 32 % |
| Texto de acento | `--misty-accent-text` | accent-8 |
| Texto de acento sobre el fondo | `--misty-accent-text-on-backdrop` | accent-9, para enlaces y etiquetas sin cristal detrás |
| Íconos y puntos | `--misty-{accent,success,warning,danger,info}-icon` | paso 6 de cada familia |
| Estados | `--misty-{success,warning,danger,info}-6`, `-light-1…4`, `-text` | misma receta que el acento |
| Foco | `--misty-focus-ring` | accent-8 al 80 % |
| Material de cristal | `--misty-glass-effect-filter`, `-edge`, `-highlight`, `-outline` | `backdrop-filter`, canto blanco de 1 px, highlight superior y contorno oscuro |
| Elevación | `--misty-elevation-1…3` | sombra de 2 capas; su alfa se escala con `--misty-glass-shadow-strength` |

Las transparencias usan `color-mix(in srgb, <color> N%, transparent)`, así que **no hacen falta tripletes RGB**: si cambias un color de la paleta, todos sus tintes se recalculan solos.

### Cambiar el acento

Define `--misty-accent-1…10` después de importar los tokens. Los tintes, los textos, los íconos y el foco se recalculan solos, en ambos temas:

```js
import { generatePalette } from '@misty-ds/tokens/palette';

const steps = generatePalette('#0F9D58').map((color, i) => `--misty-accent-${i + 1}: ${color};`);
const css = `:root, [data-theme] { ${steps.join(' ')} }`; // en un <style> o en tu hoja de estilos
```

El selector incluye `[data-theme]` porque cada contenedor con tema propio vuelve a declarar los tokens. El contraste solo está verificado con el acento de Misty: con otro, comprueba el texto blanco sobre `accent-6`, y `accent-text` sobre el cristal en ambos temas.

> Desde la `0.7.0`. Antes, los textos de acento no seguían a `--misty-accent-*`.

---

## 3. Parámetros del cristal (`primitive/glass.json`)

| Token CSS | Valor | Descripción |
| :--- | :--- | :--- |
| `--misty-glass-tint` | `#FFFFFF` | Color lechoso del cristal (en modo oscuro, un tono ahumado) |
| `--misty-glass-opacity` | `0.55` | Alfa base, que corresponde a `surface-2` |
| `--misty-glass-nested` | `0.9` | Multiplicador de opacidad para el cristal dentro de otro cristal (ver *Cristal anidado*) |
| `--misty-glass-blur` | `4px` | Desenfoque del `backdrop-filter` |
| `--misty-glass-saturate` | `160%` | Realce de saturación del fondo |
| `--misty-glass-specular` | `0` | Highlight interior superior (borde Aero); `0` = desactivado |
| `--misty-glass-edge` | `0` | Alfa del canto blanco de 1 px |
| `--misty-glass-outline` | `0` | Contorno de 1 px que separa los paneles del fondo: oscuro en el tema claro y claro en el oscuro (`1` = activado, `0` = desactivado) |
| `--misty-glass-shadow-strength` | `0` | Multiplicador global de las sombras |
| `--misty-badge-outline` | `1` | Borde tintado de los badges, que los distingue de los botones (`1` = activado, `0` = desactivado; en `semantic/components.json`) |
| `--misty-badge-border-width` | `2px` | Grosor del borde de los badges, mayor que el de 1 px de los botones |
| `--misty-radius-sm / md / lg` | `11 / 15 / 30px` | Controles / superficies / botones |

---

### Cristal anidado
Las capas translúcidas se suman: un surface-3 (69 %) sobre un surface-1 (45 %) queda en torno al 83 % de blanco. Además, un segundo `backdrop-filter` solo captura el relleno lechoso del panel padre y lo vuelve a pintar. Por eso, cuando un `misty-surface` está dentro de otro:
- su opacidad se multiplica por `--misty-glass-nested` (0.9 por defecto);
- su desenfoque se desactiva, porque el padre ya desenfoca la página.

Las superficies de primer nivel (header, tarjetas, calibrador) no cambian.

### Tipografía

| Token CSS | Familia | Uso |
| :--- | :--- | :--- |
| `--misty-font-family-sans` | **Figtree** (variable, 300–900) | Toda la interfaz |
| `--misty-font-family-mono` | **JetBrains Mono** (variable) | Código, nombres de tokens y datos |

Ambas son OFL y vienen alojadas en el propio paquete (Fontsource). La aplicación debe cargarlas una vez:

```js
import '@misty-ds/tokens/css';
import '@misty-ds/tokens/fonts';
```

Si no se cargan, los tokens caen a la fuente del sistema. Escala de tamaños: `2xs` 11 px (badges), `xs` 12, `sm` 13, `md` 14, `lg` 16 y `xl` 20 px. Pesos (`--misty-font-weight-*`): `regular` 400, `medium` 500, `semibold` 600 y `bold` 700.

### Espaciado y movimiento

| Token CSS | Valor |
| :--- | :--- |
| `--misty-space-1 / 2 / 3 / 4 / 5 / 6 / 8` | `4 / 8 / 12 / 16 / 20 / 24 / 32px`. No hay `space-7` |
| `--misty-motion-duration-fast / normal` | `120ms` / `220ms` |
| `--misty-motion-easing-standard` | `cubic-bezier(0.2, 0, 0, 1)` |

---

## 4. Contraste garantizado

`pnpm tokens:check` compone cada superficie translúcida sobre fondos representativos (en claro, blanco, neutro y el punto más saturado de cada escena del lab) y verifica que `text-1…3`, `accent-text` y los textos de estado alcanzan **WCAG AA (≥ 4.5:1)**. También comprueba el texto de cada badge sobre su propio tinte (`*-light-2`, o `fill-2` en el neutro) encima del cristal. Cada tema se mide contra sus propios fondos; nueve en el claro y once en el oscuro, y además se comprueban `text-1`, `text-2` y `accent-text-on-backdrop` directamente sobre el fondo, sin cristal. En oscuro, los tokens `*-icon` deben alcanzar 3:1. En claro no se exige: el verde y el naranja rondan 2:1 y el punto del badge es decorativo, porque su texto ya comunica el estado. Cada campo debe distinguirse del panel que tiene detrás, por su relleno o por su borde: muy por debajo de 3:1, pero nunca cerca de 1:1. El texto blanco sobre acento sólido se comprueba en `accent-6` y `accent-7`, los extremos entre los que se mueve un botón `primary`. `focus-ring` y `border-control` deben alcanzar 3:1 sobre cristal en ambos temas, y `focus-ring` también directamente sobre el fondo. El nombre grande de la bienvenida cuenta como un fondo más: se verifica el texto de la ventana y de la barra superior encima de sus letras. Se ejecuta automáticamente dentro de `pnpm build`.

---

## 5. Flujo de calibración

1. `pnpm dev` abre el laboratorio. El botón **Calibrar** abre el panel de ajustes; la ventana de la bienvenida controla los mismos valores de opacidad y desenfoque.
2. Ajusta los sliders y el color de acento: la paleta se regenera en vivo con el mismo `generatePalette()` del build.
   La sección **Tinte del cristal** compara varios `glass.tint` a la vez sobre el fondo activo y permite aplicar uno a toda la página.
3. **Copiar tokens** genera un snapshot DTCG: copia los valores de `glass` a `glass.json`, los de `radius` a `dimension.json`, los de `badge` a `semantic/components.json` y el color base de acento a `BASES.iris` en `build-palettes.mjs`. En modo oscuro, `glass` y `badge` van en `themes/dark.json`. Al cambiar de tema, los controles que no has tocado toman los valores del nuevo tema y los calibrados se conservan, salvo el tinte, que vuelve al del nuevo tema.
4. `pnpm build` recompila los tokens, verifica el contraste y construye el lab.

---

## 6. Radio de esquinas

Los radios se definen en `packages/tokens/src/primitive/dimension.json`. Uso en `@misty-ds/web`:

| Componente | Elemento | Radio |
| :--- | :--- | :--- |
| `<misty-surface>` | Contenedor | `--misty-radius-md` |
| `<misty-button>` | Botón | `--misty-radius-lg` |
| `<misty-input>` | Campo | `--misty-radius-sm` |
| `<misty-checkbox>` | Casilla | un tercio de `--misty-radius-md` (5 px) |
| `<misty-badge>` | Etiqueta | `--misty-radius-pill` |
| `<misty-toggle>` | Pista / perilla | `--misty-radius-pill` / `50%` |

Notas:

- Los componentes leen `var(--misty-radius-*)` **sin valor de respaldo**. El proyecto que los usa debe importar `@misty-ds/tokens/css`; si no, el radio queda en `0`.
- El slider **Radio de esquinas** del calibrador controla `md` y deriva el resto manteniendo la proporción: `sm = md × 0.75` y `lg = md × 2`. **Copiar tokens** exporta los tres. `pill` no cambia.

---

## 7. Modo oscuro

> Disponible desde `@misty-ds/tokens` `0.3.0`.

El tema claro se emite bajo `:root, [data-theme="light"]` y el oscuro bajo `[data-theme="dark"]`, ambos en el mismo `tokens.css`. `src/themes/dark.json` contiene solo lo que cambia; los componentes son los mismos. Los demás parámetros del cristal (opacidad, anidado, desenfoque, saturación y contorno) son comunes a ambos temas.

| Grupo | Claro | Oscuro |
| :--- | :--- | :--- |
| `glass.tint` | blanco | `#1E1E24` (ahumado casi neutro) |
| `text-1…4` | gray-10 / 9 / 8 / 5 | gray-1 / 3 / 4 / 6 |
| `fill-1…4` | gray-10 al 4 / 7 / 11 / 16 % | blanco al 5 / 9 / 13 / 17 % |
| `border-1…4` | gray-10 al 6 / 10 / 16 / 26 % | blanco al 8 / 12 / 18 / 28 % |
| `accent-text` y textos de estado | pasos 8–9 | paso 3 |
| `accent-text-on-backdrop` | accent-9 | accent-3 |
| `*-icon` | paso 6 | paso 4 |
| `*-light-1…4` | paso 6 al 8 / 14 / 22 / 32 % | paso 6 al 14 / 22 / 32 / 44 % |
| `surface-field`, `surface-field-focus` | tinte del cristal a `opacity + 8 %` y `+36 %` | tinte aclarado con gray-5 (al 26 y 28 %), a `opacity + 36 %` y `+45 %` |
| `border-field` | `border-2` | transparente |
| `border-control` | gray-10 al 55 % | blanco al 40 % |
| `focus-ring` | accent-8 al 80 % | accent-4 al 90 % |
| `glass-effect-outline` | gray-10 al 6 % (si `glass.outline` es `1`) | blanco al 10 % (si `glass.outline` es `1`) |
| `elevation-1…3` | sombras gray-10 | sombras negras con más alfa |

Notas:

- **Se activa de forma explícita** con `data-theme="dark"` en `<html>` o en cualquier contenedor. Actualizar el paquete no cambia el aspecto de una aplicación existente.
- **El bloque oscuro repite todos los tokens que dependen del tema**, no solo los sobrescritos. Una variable como `--misty-surface-2` resuelve sus `var()` donde se declara; sin repetirla, un contenedor oscuro heredaría el cristal ya calculado en claro.
- **En oscuro, el campo es más claro que el panel**, porque no tiene borde que lo separe. No es un velo blanco: dejaría pasar los fondos claros y el texto de ejemplo bajaría de 4.5:1.
- Cada bloque declara su `color-scheme`, así que los controles nativos y las barras de desplazamiento también cambian.
- **El fondo lo pone la aplicación.** El tinte ahumado es más claro que un fondo nocturno, de modo que una capa más densa se ve más elevada. Sobre fondos claros el tema oscuro no garantiza el contraste.

### Utilidad para el tema

> Disponible desde `@misty-ds/tokens` `0.4.0`.

`@misty-ds/tokens/theme` resuelve lo que cada sitio tendría que reescribir: seguir al sistema, guardar la elección y no mostrar un instante el tema equivocado.

```js
import { initTheme } from '@misty-ds/tokens/theme';

const theme = initTheme({ onChange: (name) => console.log(name) });
if (theme.forced) button.remove(); // el navegador ya oscurece la página: el botón no haría nada
else button.addEventListener('click', theme.toggle);
```

| Miembro | Qué hace |
| :--- | :--- |
| `theme.theme` | Tema en uso: `light` o `dark` |
| `theme.set(name)`, `theme.toggle()` | Cambian el tema y guardan la elección |
| `theme.followSystem()` | Olvida la elección y vuelve al tema del sistema |
| `theme.forced` | El navegador oscurece la página por su cuenta (ver abajo) |

Opciones: `storageKey` (por defecto `misty-theme`), `onChange(theme)` y `around(change)`, que envuelve cada cambio, por ejemplo para conservar la posición de lectura.

Para evitar el parpadeo, el tema se fija antes del primer pintado con un script en el `<head>`. `themeScript({ storageKey })` devuelve su código; insértalo al compilar o en el servidor, con la misma `storageKey`. El laboratorio lo hace con un plugin de Vite de pocas líneas (`apps/lab/vite.config.js`).

#### Navegadores que oscurecen la página
Algunos navegadores pueden oscurecer por su cuenta una página clara. Cambian el color del texto y del cristal, pero no el de las imágenes ni el de un `<canvas>`, y el texto claro acaba sobre un fondo claro. Hay dos defensas:

1. El tema claro declara `color-scheme: only light`, con lo que pide al navegador que no lo toque.
2. Si Chrome u otro navegador basado en Chromium la oscurece de todos modos, `initTheme()` y `themeScript()` lo detectan y usan el tema oscuro, que sigue siendo legible. La elección guardada no se borra, pero `forced` vale `true` y conviene ocultar el botón de tema. Está comprobado en una simulación, no en un teléfono.

**Limitación conocida: Samsung Internet.** Con su modo oscuro activado, ninguna de las dos funciona. Ignora `color-scheme` y repinta la página sin que esta pueda saberlo: los colores calculados y `prefers-color-scheme` siguen informando de una página y un sistema claros, y `forced` vale `false`. Comprobado en la versión 31. Quien visita la página puede desactivar en ese navegador el modo oscuro forzado para el contenido web, o abrirla en otro. Con el navegador en claro se ve bien.

### Fondos
Los seis fondos del laboratorio se publican como [`<misty-backdrop>`](components.md#backdrop-misty-backdrop) y tienen versión clara y oscura. Los degradados están en `packages/web/src/components/misty-backdrop.js`. *Milky Way* y *8-bit Day / Night* los dibuja `packages/web/src/backdrop/painted-sky.js` en un `<canvas>`, con semilla fija. Son estáticos: animar algo detrás del cristal obligaría a recalcular el desenfoque de todos los paneles en cada fotograma. Si cambias sus colores, actualiza en `check-contrast.mjs` el punto más brillante del fondo nocturno o el más oscuro del diurno, y en el componente los colores de sus bordes (`EDGES`).
