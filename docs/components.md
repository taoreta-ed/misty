# Especificación de componentes

Contrato **agnóstico a la tecnología** de cada componente, junto con su implementación en `@misty-ds/web` (Web Components con [Lit](https://lit.dev)).

Reglas comunes:
- Solo consumen tokens semánticos (`--misty-text-*`, `--misty-fill-*`, `--misty-surface-*`, …). Nada de colores fijos.
- Los controles de formulario son **form-associated** (`ElementInternals`): participan en `<form>`, `FormData`, `reset`, validación nativa y en el `disabled` de un `<fieldset>`.
- El foco visible es un contorno translúcido de 3 px en `--misty-focus-ring`, separado 2 px del control. Se respeta `prefers-reduced-motion`.
- En reposo, los campos se separan del panel por su relleno (`surface-field`). En claro llevan además una línea muy suave (`border-field`), porque blanco sobre un panel pálido, como el de un diálogo, no se ve. La casilla y el toggle llevan un borde suave (`border-3`). Las líneas marcadas quedan para el foco y el error.
- Ese relleno no llega a 3:1 frente al panel: el campo se reconoce por su etiqueta visible, así que no la quites. Si el sistema pide más contraste (`prefers-contrast: more`), todos recuperan un contorno de 3:1, `--misty-border-control` ([contraste](tokens.md#4-contraste-garantizado)).
- En los modos de alto contraste (`forced-colors`) usan los colores del sistema: se distinguen el foco, lo marcado y lo deshabilitado.
- Sin etiqueta visible, `aria-label` da nombre al control: `<misty-button aria-label="Cerrar">×</misty-button>`.
- `click()` actúa como en un control nativo.
- Un `<label>` externo (con `for` o alrededor del control) activa `misty-input`, `misty-select`, `misty-toggle` y `misty-checkbox` y les da nombre accesible. Si el control ya tiene `aria-label`, `label` o contenido propio, ese nombre manda.
- Todos exponen `form`, `validity`, `validationMessage`, `checkValidity()`, `reportValidity()` y `focus()`, como los controles nativos.
- Los eventos `input` y `change` atraviesan el Shadow DOM (`composed: true`).
- Qué hacer y qué evitar al diseñar con Misty: [design-principles.md](design-principles.md#qué-hacer-y-qué-evitar).
- Qué es estable y qué puede cambiar entre versiones: [api.md](api.md).
- El paquete incluye tipos de TypeScript y datos para el autocompletado en HTML ([cómo activarlo](../packages/web/README.md#autocompletado)).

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

El contenido se ordena **dentro** de la superficie, en un elemento propio. `display`, `gap` o `padding` puestos en `<misty-surface>` no le llegan, porque está dentro del cristal:

```html
<misty-surface class="recomendado">
  <div class="fila">
    <strong>Equipo</strong>
    <misty-badge tone="accent">Recomendado</misty-badge>
  </div>
</misty-surface>
```

```css
.fila { display: flex; align-items: center; gap: var(--misty-space-3); }
/* El contorno sigue el radio del cristal solo en su part */
.recomendado::part(surface) { outline: 2px solid var(--misty-accent-6); outline-offset: -2px; }
```

| Evitar | Hacer |
| :--- | :--- |
| ![Tres planes de precio con el contorno cuadrado y separado de la tarjeta](images/uso/superficie-evitar.png) | ![Los mismos planes, con el contorno pegado a la tarjeta y del mismo alto](images/uso/superficie-hacer.png) |
| `display`, `gap`, `padding` y `outline` en `<misty-surface>` | Un `<div>` dentro para ordenar y `::part(surface)` para el contorno |

Radio de esquinas: `--misty-radius-md`. CSS part: `surface`.

---

## Button: `<misty-button>`

| Atributo | Valores | Por defecto |
| :--- | :--- | :--- |
| `variant` | `primary` sólido (accent-6, texto blanco) · `tinted` cristal tintado (accent-light) · `glass` cristal neutro · `ghost` transparente | `primary` |
| `size` | `sm` (28 px) · `md` (36 px) · `lg` (44 px) | `md` |
| `type` | `button` · `submit` · `reset`. Actúa sobre el `<form>` padre. | `button` |
| `name`, `value` | Con `type="submit"`, se añaden a `FormData` | — |
| `href` | Genera un enlace (`<a>`) en lugar de un `<button>` | — |
| `target`, `rel`, `download` | Iguales que en un `<a>`. Solo con `href`. | — |
| `disabled` | booleano | — |
| `aria-pressed`, `aria-expanded`, `aria-haspopup`, `aria-current` | Iguales que en HTML. Llegan al botón interno, que es el que anuncian los lectores de pantalla. `aria-pressed` se ignora con `href` | — |

Al enviar, `event.submitter` es un botón nativo temporal con el mismo `name` y `value`, porque el navegador no admite un elemento propio en ese papel. Funciona con `new FormData(form, event.submitter)`, pero no es el `misty-button`: identifícalo por `name` o `value`.

Usa `href` cuando la acción lleva a otra página o sección, para que el navegador la trate como un enlace (abrir en otra pestaña, copiar la dirección). `type`, `name` y `value` se ignoran. Con `disabled`, el enlace pierde su destino y se anuncia como deshabilitado.

```html
<misty-button href="/docs" variant="glass">Documentación</misty-button>
```

| Hacer | Evitar |
| :--- | :--- |
| **Una** acción `primary` a la vez en pantalla, y `tinted` para las secundarias destacadas. | Sumar otra `primary` a la que ya está fija en una barra. |
| `glass` cuando la acción va sola, como «Cambiar» al final de una fila. | Un `ghost` suelto dentro de una tarjeta: parece texto. |
| `ghost` al lado de otro botón, como «Atrás» junto a «Continuar». | |
| 44 px de alto en el teléfono. | `size="sm"` al tacto. |

`size` no cambia con la pantalla. Para que todos los botones midan 44 px donde se usa el dedo:

```css
@media (pointer: coarse) {
  misty-button::part(button) { min-height: 44px; }
}
```

Onda *ripple* suave al pulsar. Radio de esquinas: `--misty-radius-lg` en todos los tamaños. CSS part: `button`.

---

## Input: `<misty-input>`

Atributos: `label`, `placeholder`, `value`, `helper`, `error`, `type`, `name`, `required`, `disabled`, `autocomplete`.

Además, con el mismo significado que en un `<input>` nativo:

| Atributo | Para qué |
| :--- | :--- |
| `readonly` | Se enfoca, se copia y se envía, pero no se edita ni se valida. Se ve plano, con el texto igual de legible |
| `minlength`, `maxlength` | Longitud del texto. Como en el nativo, solo cuenta lo que escribe el usuario |
| `pattern` | Expresión regular que debe cumplir el valor completo |
| `min`, `max`, `step` | Límites e intervalo en números y fechas |
| `inputmode` | Teclado que muestra el teléfono |

En JavaScript, las propiedades llevan el nombre nativo: `readOnly`, `minLength`, `maxLength`, `inputMode`.

| Hacer | Evitar |
| :--- | :--- |
| Decir cada error una vez, en su campo, con `error`. | Repetir todos los mensajes en una lista arriba del formulario. |
| Si el formulario es largo, añadir arriba una sola línea que lleve al primer error («Revisa 5 datos»). | |

- El `<label>` está vinculado al `<input>` interno. El `helper` o el `error` se exponen mediante `aria-describedby`.
- Con `error`, el campo queda en `aria-invalid="true"` y reporta `customError` en su `validity`. Sin `error`, o con `error=""`, hereda la validación del `<input>` interno (`required`, `type="email"`, `pattern`…).
- `Enter` envía el formulario como en un campo nativo: pulsa el primer botón `submit` y, si no hay ninguno, envía solo si es el único campo de texto. Para evitarlo, cancela `keydown`.
- `select()` selecciona el texto.
- Con el ratón encima o con foco, el cristal pasa de `surface-field` a `surface-field-focus` (más opaco) para priorizar la lectura.
- El texto mide `--misty-font-size-md` (14 px). En iOS mide al menos 16 px, porque Safari amplía la página al enfocar un campo con texto más pequeño; la altura no cambia. Si cambias el tamaño con `::part(input)`, no bajes de 16 px en iOS.
- Radio de esquinas: `--misty-radius-sm`.
- CSS parts: `field`, `input`.

---

## Select: `<misty-select>`
Campo para elegir una opción de una lista. Mide y se ve igual que `misty-input`, así que quedan alineados uno junto al otro.

```html
<misty-select label="Región" name="region" placeholder="Elige una región" required>
  <option value="eu">Europa</option>
  <option value="as">Asia</option>
  <option value="oc" disabled>Oceanía</option>
</misty-select>
```

Atributos: `label`, `placeholder`, `value`, `helper`, `error`, `name`, `required`, `disabled`.

- Las opciones son `<option>` hijos directos, con `value`, `selected` y `disabled` como en HTML. Si se añaden, cambian o se quitan después, el campo se actualiza.
- Sin `placeholder` ni `selected`, empieza en la primera opción habilitada. Con `placeholder` empieza vacío, y `required` obliga a elegir.
- `input` y `change` avisan solo cuando elige el usuario, no al asignar `value` por código.
- La lista es de cristal (`surface-popup`) e igual en todos los navegadores, también en el teléfono, donde cada opción mide 44 px. Se abre debajo o, si no cabe, encima, y nunca se recorta ni queda bajo el teclado.
- **Navegadores sin `popover`** (como Safari 16): el campo usa un `<select>` nativo, con el mismo aspecto y la lista del sistema.
- Teclado: `Espacio`, `Enter` o las flechas abren la lista; flechas, `Inicio`, `Fin`, `RePág` y `AvPág` se mueven; escribir busca, sin distinguir acentos; `Enter`, `Espacio` o `Tab` eligen; `Escape` cierra sin elegir.
- Para elegir por código, asigna `value`: cambiar `option.selected` como propiedad no se detecta. No admite `<optgroup>` ni selección múltiple.
- Radio de esquinas: campo `--misty-radius-sm`, lista `--misty-radius-md`.
- CSS parts: `field`, `list`, `option`.

---

## Toggle: `<misty-toggle>`
Interruptor (`role="switch"`). Atributos: `checked`, `label`, `name`, `value` (por defecto `on`), `required`, `missing-message`, `disabled`.
Teclado: `Space` y `Enter`. Pista translúcida (`fill-3`) que se vuelve sólida (`accent-6`) al activarse.

## Checkbox: `<misty-checkbox>`
Casilla (`role="checkbox"`). Mismos atributos que el toggle, más `indeterminate` (`aria-checked="mixed"`; al hacer clic se resuelve a `checked`).
Teclado: `Space`.

**Cuál usar:** el toggle, para lo que se aplica al momento, como un ajuste. La casilla, para lo que se envía con un formulario o para marcar varias opciones de una lista.

Ambos comparten la clase base `MistyCheckable`. La etiqueta puede ir en `label` o como contenido del elemento, y `toggle()` cambia el estado como si el usuario hubiera hecho clic (emite `input` y `change`).

Con `required` y sin marcar, reportan `valueMissing` en su `validity`. El mensaje es el nativo del navegador, en su idioma. Para usar otro texto, indícalo en `missing-message` (propiedad `missingMessage`; desde la `0.3.0`):

```html
<misty-checkbox label="Acepto los términos" required missing-message="Acepta los términos para continuar."></misty-checkbox>
```

Radio de esquinas: pista del toggle `--misty-radius-pill` con perilla circular (`50%`); casilla del checkbox, un tercio de `--misty-radius-md` (5 px), para que no parezca un botón de opción.

---

## Badge: `<misty-badge>`
Etiqueta compacta tipo píldora en cristal tintado: 20 px de alto, texto en mayúsculas de 11 px (`--misty-font-size-2xs`) en peso 700 (`--misty-font-weight-bold`) con espaciado de 0.06em. Su forma y tipografía la distinguen de un botón. Radio de esquinas: `--misty-radius-pill`.

**Los badges siempre van en mayúsculas.** Es una decisión de diseño, no una opción: así se leen como metadatos y nunca como una acción. Úsalos para estados y categorías cortas («LISTO», «EN VIVO»). Si la grafía importa, como en «Node.js» o en el nombre de una persona, no uses un badge: escríbelo como texto normal.

| Atributo | Valores |
| :--- | :--- |
| `tone` | `neutral` (por defecto) · `accent` · `info` · `success` · `warning` · `danger` |
| `variant` | `tinted` (por defecto): píldora con fondo y borde tintados · `plain`: solo el texto en color, sin fondo, borde ni relleno lateral |
| `dot` | booleano: muestra un punto de estado |

Receta de color: fondo `*-light-2`, borde `*-light-4` (en `neutral`, `fill-2` y `border-3`) de `--misty-badge-border-width` (2 px, más grueso y marcado que el de los botones, para que un badge no se confunda con una acción) y texto `*-text`. El punto usa `*-icon` (en `neutral`, `text-3`). El borde se controla con `--misty-badge-outline` (`1`/`0`). Al desactivarlo, el borde se vuelve transparente pero conserva su grosor, así que el badge no cambia de tamaño.

```html
<misty-badge tone="success" dot>Listo</misty-badge>
<!-- Solo texto en color -->
<misty-badge tone="danger" variant="plain">Error</misty-badge>
<!-- Texto en color con punto -->
<misty-badge tone="warning" variant="plain" dot>Calibrando</misty-badge>
```

> Hasta la `0.6.0`, `tone` se llamaba `variant` y `variant`, `appearance`.

| Hacer | Evitar |
| :--- | :--- |
| Una o dos palabras que distingan a unos elementos de otros. | Frases, o el mismo badge en la mayoría de las tarjetas. |
| `plain` dentro de tablas, listas o texto corrido. | Una píldora tintada en cada fila: recarga la vista. |
| Texto normal sobre `fill-2` para las etiquetas que escribe la gente. | Pasarlas a badge: las mayúsculas borran cómo se escribieron. |

El contraste del texto en color sobre cristal ya lo verifica `pnpm tokens:check`.

---

## Dialog: `<misty-dialog>`
Ventana modal de cristal sobre la página, con título, botón de cierre, cuerpo que se desplaza y pie de acciones. Por dentro es un `<dialog>` nativo: el navegador retiene el foco y deja inerte lo de detrás.

```html
<misty-dialog id="borrar" size="sm" heading="¿Eliminar el proyecto?" close-label="Cerrar">
  <p>No se puede deshacer.</p>
  <form method="dialog" slot="footer">
    <misty-button type="submit" variant="ghost" value="cancel">Conservar</misty-button>
    <misty-button type="submit" class="peligro" value="delete">Eliminar proyecto</misty-button>
  </form>
</misty-dialog>
```

```css
/* misty-button todavía no tiene una variante de peligro */
.peligro {
  /* primary */
  --misty-accent-6: var(--misty-danger-6);
  --misty-accent-7: var(--misty-danger-6);
  /* tinted */
  --misty-accent-text: var(--misty-danger-text);
  --misty-accent-light-2: var(--misty-danger-light-2);
  --misty-accent-light-3: var(--misty-danger-light-3);
  --misty-accent-light-4: var(--misty-danger-light-4);
}
.peligro:is([variant='glass'], [variant='ghost'])::part(button) { color: var(--misty-danger-text); }
```

```js
const dialog = document.querySelector('#borrar');
dialog.addEventListener('close', () => dialog.returnValue === 'delete' && borrar());
dialog.showModal();
```

| Atributo | Valores | Por defecto |
| :--- | :--- | :--- |
| `open` | booleano. Asignarlo abre o cierra | — |
| `heading` | Título visible, que también da nombre al diálogo. Sin él, usa `aria-label` | — |
| `size` | `sm` (400 px) · `md` (560 px) · `lg` (760 px), o menos si la ventana es más estrecha | `md` |
| `close-label` | Nombre accesible del botón de cierre. **Tradúcelo al idioma de la página** | `Close` |

| Hacer | Evitar |
| :--- | :--- |
| Decir en cada botón qué pasa: «Conservar» y «Eliminar proyecto». | Textos ambiguos, como «Cancelar» en un diálogo que pregunta si cancelar algo. |
| Dar color de peligro al botón que borra. | Usar el mismo color que en «Guardar». |

- **Abrir y cerrar.** `showModal()` y `close(valor)`. También lo cierra un `<form method="dialog">` en su contenido, que deja el `value` del botón en `returnValue`. A diferencia del nativo, `returnValue` se vacía en cada apertura, para que salir con `Escape` no repita la respuesta anterior.
- **Eventos.** `cancel`, cuando el usuario lo descarta (`Escape`, el botón de cierre o el gesto atrás), y `close`, al cerrarse por cualquier motivo. `preventDefault()` en `cancel` lo mantiene abierto, pero los navegadores lo cierran igual si se insiste con `Escape`: no sirve para un diálogo imposible de cerrar.
- **Pulsar fuera no lo cierra**, para no perder lo escrito en un formulario.
- **Foco.** Al abrir va al elemento con `autofocus` o, si no hay, al cuerpo. Al cerrar o quitar el diálogo, vuelve a quien lo abrió.
- **Formularios.** Pon los campos en el cuerpo y las acciones en el pie. El botón que envía lleva `form="id-del-formulario"`.
- **En el teléfono** se coloca abajo, cerca del pulgar, y las acciones se reparten el ancho. Con el teclado abierto sube para quedar encima y mantiene a la vista el campo en uso.
- Mientras está abierto, la página de detrás no se desplaza.
- Slots: por defecto (cuerpo) y `footer`. Radio de esquinas: `--misty-radius-md`.
- CSS parts: `dialog`, `heading`, `close`, `body`, `footer`.

---

## Backdrop: `<misty-backdrop>`
Fondo de página listo para usar, con versión de día y de noche. Va en un import aparte, para que quien tenga su propio fondo no cargue el código de los cielos pintados:

```js
import '@misty-ds/web/backdrop';
```

```html
<body>
  <misty-backdrop scene="milkyway"></misty-backdrop>
  …
</body>
```

| Atributo | Valores | Por defecto |
| :--- | :--- | :--- |
| `scene` | `milkyway` · `pixel` (8-bit) · `sky` · `meadow` · `grid` · `neutral` | `milkyway` |
| `contained` | booleano: llena su contenedor (que debe tener `position`) en lugar de la ventana | — |

| Hacer | Evitar |
| :--- | :--- |
| `neutral` detrás de tablas y pantallas con mucho dato. | Escenas con formas marcadas, como `grid`, detrás de una tabla: tiñen unas filas y otras no. |
| `sky` o `meadow` en páginas con más aire. | |

- Sigue el `data-theme` más cercano, como el resto de los componentes.
- Se coloca detrás de la página (`position: fixed`, `z-index: -1`): `<body>` no debe tener un fondo propio.
- **Barras del móvil.** El fondo es tan alto como la ventana con las barras del navegador ocultas. Además, da color a `<html>` y a `<meta name="theme-color">`: en iOS, Safari recorta el fondo detrás de sus barras y ahí solo se ve ese color. Cada barra toma el del borde que tiene al lado, así que en una escena con mucho detalle puede notarse una unión suave. Para usar otro color, define `background` en `:root`. En iOS, un elemento fijo escondido justo por encima de la página puede asomar bajo la barra de estado: ocúltalo también con `opacity: 0`. Con `contained` u oculto no toca la página.
- Si la página usa `viewport-fit=cover`, aparta lo que flota con `env(safe-area-inset-*)`.
- Es estático a propósito: animar algo detrás del cristal obligaría a recalcular todos los desenfoques en cada fotograma.
- CSS part: `scene`.

---

## Extender el sistema
> **Experimental.** `@misty-ds/web/base` puede cambiar en una versión *minor*, también después de la `1.0`.

Para crear un control nuevo, extiende `MistyFormControl` (o `MistyCheckable` si es binario) y reutiliza los estilos compartidos `reset`, `motion`, `glass` y `focusRing`:

```js
import { MistyCheckable, reset, motion, focusRing } from '@misty-ds/web/base';
import { html, css } from 'lit';

class MiEstrella extends MistyCheckable {
  static styles = [reset, motion, focusRing, css`
    .control { cursor: pointer; }
    .control:focus-visible { outline: var(--_focus-ring); outline-offset: var(--_focus-gap); }
  `];

  render() {
    return html`
      <span class="control" role="checkbox" tabindex=${this.isDisabled ? -1 : 0}
        aria-label=${this.accessibleName ?? this.label} aria-checked=${String(this.checked)}
        @keydown=${this.handleKeyDown}>${this.checked ? '★' : '☆'}</span>
    `;
  }
}
customElements.define('mi-estrella', MiEstrella);
```

Lo que aportan las clases base a una subclase:

| Miembro | Para qué |
| :--- | :--- |
| `internals` | El `ElementInternals` del control: valor en el formulario y validación |
| `isDisabled` | Si está deshabilitado, por sí mismo o por un `<fieldset>` |
| `accessibleName`, `linkLabels(control)`, `namesItself` | Nombre accesible desde `aria-label` o un `<label>` externo |
| `emit(type)` | Envía un evento como los nativos |
| `handleKeyDown`, `onUserToggle()`, `static toggleKeys` | Solo en `MistyCheckable`: teclado y aviso de que el usuario lo cambió. Pide un elemento con `class="control"` |
