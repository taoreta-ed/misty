# Changelog

Cambios de `@misty-ds/web`. Mientras la versión sea `0.x`, un cambio *minor* puede romper la API o el aspecto. Actualiza `@misty-ds/tokens` a la misma versión.

## Sin publicar

### Cambiado
- **Cambia el aspecto de los controles.** `misty-input` y `misty-select` ya no tienen un borde marcado en reposo: se separan del panel por su relleno y, en claro, por una línea muy suave. La casilla es cuadrada, para no confundirla con un botón de opción, y su borde y el del toggle son más suaves. Con `prefers-contrast: more` vuelve el contorno marcado.
- Con el ratón encima, `primary`, la casilla y el toggle marcados se oscurecen en lugar de aclararse. Si cambiabas ese color con `--misty-accent-5`, ahora depende de `--misty-accent-6` y `--misty-accent-7`.

### Añadido
- `misty-button` pasa `aria-pressed`, `aria-expanded`, `aria-haspopup` y `aria-current` al botón interno. Antes se quedaban en el elemento y los lectores de pantalla no los anunciaban.

### Corregido
- El texto de `primary` bajaba a 3.2:1 con el ratón encima. Ahora supera siempre 4.5:1.
- En pantallas táctiles, los botones, los controles, las superficies `interactive` y el botón de cierre de `misty-dialog` se quedaban con el aspecto de «ratón encima» después de tocarlos.
- Con colores forzados, la casilla y el toggle marcados perdían su relleno al pasar el ratón.
- `error = ''` dejaba en rojo `misty-input` y `misty-select`, aunque ya fueran válidos.

### Rendimiento
- `misty-button` ya no recorre la página buscando etiquetas que no usa. Se nota al crear cientos de botones.
- La escena `pixel` de `misty-backdrop` se dibuja mucho más rápido, con la misma imagen.

## 0.7.0

La API pública queda definida y vigilada por una prueba: [qué es estable](https://github.com/taoreta-ed/misty/blob/main/docs/api.md).

### Cambiado
**Rompe la API.** Qué cambiar al actualizar:

| Antes | Ahora |
| :--- | :--- |
| `<misty-badge variant="danger">` | `<misty-badge tone="danger">` |
| `<misty-badge appearance="plain">` | `<misty-badge variant="plain">` |
| `import { MistyFormControl, MistyCheckable } from '@misty-ds/web'` | `… from '@misty-ds/web/base'` |
| `registerMistyComponents()` | Bórralo: importar `@misty-ds/web` ya registra los componentes |
| `control.isDisabled` | `control.matches(':disabled')` |

En una subclase, `_accessibleName`, `_linkLabels()` y `_namesItself` pierden el `_`.

### Añadido
- `@misty-ds/web/base`: clases base y estilos compartidos para crear controles propios. Es experimental.

### Quitado
- `required` en `misty-button`, que no hacía nada.
- Los miembros internos ya no aparecen en los tipos, en `custom-elements.json` ni en el autocompletado. `internals`, `isDisabled` y `emit()` son `protected`.

## 0.6.0

### Añadido
- `<misty-select>`: campo con una lista de cristal propia, igual en todos los navegadores. Sin soporte para `popover`, usa el `<select>` del sistema.
- `<misty-dialog>`: ventana modal con título, botón de cierre, pie de acciones y tres tamaños. En el teléfono se coloca abajo, por encima del teclado.
- `misty-input` acepta `readonly`, `minlength`, `maxlength`, `pattern`, `min`, `max`, `step` e `inputmode`, como un `<input>` nativo.
- Un `<label>` externo da nombre accesible a `misty-input`, `misty-toggle` y `misty-checkbox`; antes solo los activaba.

### Corregido
- En el evento `input` de `misty-input`, `FormData` y `validity` todavía tenían el valor anterior.
- Con `type="number"`, un texto que no es un número no invalidaba el campo.

## 0.5.0

### Añadido
- `aria-label` en `misty-input`, `misty-toggle`, `misty-checkbox` y `misty-button`: da nombre al control cuando no hay etiqueta visible.
- Compatibilidad con los modos de alto contraste (`forced-colors`).

### Cambiado
- **Cambia el aspecto del foco y de los bordes.** El foco pasa a ser un contorno separado del control, y el campo, la casilla y el toggle usan el nuevo `--misty-border-control`, más marcado. Con tokens anteriores a esta versión usan `--misty-border-4`.
- `Enter` en un `misty-input` envía el formulario, como en un campo nativo. Para evitarlo, cancela `keydown`.

### Corregido
- Un control deshabilitado no volvía a funcionar al asignar `disabled = false`.
- Al enviar con `misty-button`, `event.submitter` llegaba como `null`. Ahora es un botón nativo temporal con el mismo `name` y `value`.
- `click()` no hacía nada en `misty-button`, `misty-toggle` y `misty-checkbox`, ni un `<label>` externo en los dos últimos.
- `reset` devolvía `misty-toggle` y `misty-checkbox` a un estado equivocado si el elemento se había movido en la página.
- `misty-input` no se veía deshabilitado dentro de un `<fieldset disabled>`.
- Safari en iOS ampliaba la página al enfocar un `misty-input`. En iOS, su texto mide ahora al menos 16 px; en el resto sigue igual, y la altura no cambia.

## 0.4.0

### Añadido
- `<misty-backdrop>`, en `@misty-ds/web/backdrop`: seis fondos con versión de día y de noche. En el móvil también da color a las barras del navegador.
- `misty-button` acepta `href`, `target`, `rel` y `download`, y genera entonces un enlace con el mismo aspecto.
- Tipos de TypeScript, `custom-elements.json` y `html-custom-data.json` para el autocompletado del editor. Si declaraste por tu cuenta los tipos de las etiquetas (`HTMLElementTagNameMap`), bórralos: TypeScript no admite dos declaraciones distintas.

### Cambiado
- El punto de `misty-badge` usa los tokens `--misty-*-icon`: en oscuro se ve más claro. Si habías cambiado su color con `--misty-success-6` (o el paso 6 de otra variante), define en el mismo sitio `--misty-success-icon` (o el de esa variante). Solo sigue funcionando sin tocar nada si lo cambiaste en `:root` y con el tema claro.

## 0.3.0

### Añadido
- `missing-message` en `misty-toggle` y `misty-checkbox`.
- Los componentes siguen el modo oscuro de `@misty-ds/tokens`.

### Cambiado
- El mensaje de validación por defecto de `misty-toggle` y `misty-checkbox` pasa a ser el nativo del navegador.
- El asterisco de los campos obligatorios usa `danger-text` en lugar de `danger-6`.

## 0.2.0

- Primera versión publicada en npm.
