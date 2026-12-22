# Especificación de componentes

Contrato **agnóstico a la tecnología** de cada componente, junto con su implementación en `@misty-ds/web` (Web Components con [Lit](https://lit.dev)).

Reglas comunes:
- Solo consumen tokens semánticos (`--misty-text-*`, `--misty-fill-*`, `--misty-surface-*`, …). Nada de colores fijos.
- Los controles de formulario son **form-associated** (`ElementInternals`): participan en `<form>`, `FormData`, `reset`, validación nativa y en el `disabled` de un `<fieldset>`.
- El foco visible usa `--misty-focus-ring`. Se respeta `prefers-reduced-motion`.
- Todos exponen `form`, `validity`, `validationMessage`, `checkValidity()`, `reportValidity()` y `focus()`, como los controles nativos.
- Los eventos `input` y `change` atraviesan el Shadow DOM (`composed: true`).

---

## Surface: `<misty-surface>`
Contenedor de cristal esmerilado.

| Atributo | Valores | Por defecto |
| :--- | :--- | :--- |
| `elevation` | `1` ancla de agrupación · `2` tarjeta · `3` panel flotante | `2` |
| `padding` | `none` · `sm` · `md` · `lg` | `md` |
| `interactive` | booleano. En hover se densifica a surface-3 y gana sombra, **sin desplazarse**. | — |

`interactive` solo aporta los estilos de hover, foco y pulsación. Para que la superficie sea accesible con teclado, añade `tabindex="0"`, un `role` y el manejo de `Enter` y `Space`, o coloca dentro un enlace o un botón.

Anidada dentro de otra `misty-surface`, reduce su opacidad con `--misty-glass-nested` y no aplica su propio desenfoque, para que la capa interior siga siendo translúcida.

Radio de esquinas: `--misty-radius-md`. CSS part: `surface`.

---

## Button: `<misty-button>`

| Atributo | Valores | Por defecto |
| :--- | :--- | :--- |
| `variant` | `primary` sólido (accent-6, texto blanco) · `tinted` cristal tintado (accent-light) · `glass` cristal neutro · `ghost` transparente | `primary` |
| `size` | `sm` (28 px) · `md` (36 px) · `lg` (44 px) | `md` |
| `type` | `button` · `submit` · `reset`. Actúa sobre el `<form>` padre. | `button` |
| `name`, `value` | Con `type="submit"`, se añaden a `FormData` | — |
| `disabled` | booleano | — |

Jerarquía recomendada: **una** acción `primary` por vista, `tinted` para acciones secundarias destacadas, `glass` o `ghost` para el resto. Onda *ripple* suave al pulsar. Radio de esquinas: `--misty-radius-lg` en todos los tamaños. CSS part: `button`.

---

## Input: `<misty-input>`

Atributos: `label`, `placeholder`, `value`, `helper`, `error`, `type`, `name`, `required`, `disabled`, `autocomplete`.

- El `<label>` está vinculado al `<input>` interno. El `helper` o el `error` se exponen mediante `aria-describedby`.
- Con `error`, el campo queda en `aria-invalid="true"` y reporta `customError` en su `validity`. Sin `error`, hereda la validación del `<input>` interno (`required`, `type="email"`…).
- `select()` selecciona el texto.
- Al recibir foco, el cristal pasa de `surface-field` a `surface-field-focus` (más opaco) para priorizar la lectura.
- Radio de esquinas: `--misty-radius-sm`.
- CSS parts: `field`, `input`.

---

## Toggle: `<misty-toggle>`
Interruptor (`role="switch"`). Atributos: `checked`, `label`, `name`, `value` (por defecto `on`), `required`, `missing-message`, `disabled`.
Teclado: `Space` y `Enter`. Pista translúcida (`fill-3`) que se vuelve sólida (`accent-6`) al activarse.

## Checkbox: `<misty-checkbox>`
Casilla (`role="checkbox"`). Mismos atributos que el toggle, más `indeterminate` (`aria-checked="mixed"`; al hacer clic se resuelve a `checked`).
Teclado: `Space`.

Ambos comparten la clase base `MistyCheckable`. La etiqueta puede ir en `label` o como contenido del elemento, y `toggle()` cambia el estado como si el usuario hubiera hecho clic (emite `input` y `change`).

Con `required` y sin marcar, reportan `valueMissing` en su `validity`. El mensaje es el nativo del navegador, en su idioma. Para usar otro texto, indícalo en `missing-message` (propiedad `missingMessage`; requiere una versión posterior a la `0.2.0`):

```html
<misty-checkbox label="Acepto los términos" required missing-message="Acepta los términos para continuar."></misty-checkbox>
```

Radio de esquinas: pista del toggle `--misty-radius-pill` con perilla circular (`50%`); casilla del checkbox `--misty-radius-sm`.

---

## Badge: `<misty-badge>`
Etiqueta compacta tipo píldora en cristal tintado: 20 px de alto, texto en mayúsculas de 11 px (`--misty-font-size-2xs`) en peso 700 (`--misty-font-weight-bold`) con espaciado de 0.06em. Su forma y tipografía la distinguen de un botón. Radio de esquinas: `--misty-radius-pill`.

| Atributo | Valores |
| :--- | :--- |
| `variant` | `neutral` (por defecto) · `accent` · `info` · `success` · `warning` · `danger` |
| `appearance` | `tinted` (por defecto): píldora con fondo y borde tintados · `plain`: solo el texto en color, sin fondo, borde ni relleno lateral |
| `dot` | booleano: muestra un punto de estado |

Receta de color: fondo `*-light-2`, borde `*-light-4` (en `neutral`, `fill-2` y `border-3`) de `--misty-badge-border-width` (2 px, más grueso y marcado que el de los botones, para que un badge no se confunda con una acción) y texto `*-text`. El borde se controla con `--misty-badge-outline` (`1`/`0`). Al desactivarlo, el borde se vuelve transparente pero conserva su grosor, así que el badge no cambia de tamaño.

```html
<misty-badge variant="success" dot>Listo</misty-badge>
<!-- Solo texto en color -->
<misty-badge variant="danger" appearance="plain">Error</misty-badge>
<!-- Texto en color con punto -->
<misty-badge variant="warning" appearance="plain" dot>Calibrando</misty-badge>
```

Usa `plain` dentro de tablas, listas o texto corrido, donde una píldora tintada recargaría la vista. El contraste del texto en color sobre cristal ya lo verifica `pnpm tokens:check`.

---

## Extender el sistema
Para crear un control nuevo, extiende `MistyFormControl` (o `MistyCheckable` si es binario), exportados desde `@misty-ds/web`, y reutiliza los estilos `reset`, `motion`, `glass` y `focusRing` de `src/styles/shared.js`.
