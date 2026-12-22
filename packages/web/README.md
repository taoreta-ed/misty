# @misty-ds/web

Web Components del sistema de diseño **Misty**, hechos con [Lit](https://lit.dev): `misty-surface`, `misty-button`, `misty-input`, `misty-toggle`, `misty-checkbox` y `misty-badge`. Son elementos estándar, así que funcionan en HTML plano, React, Vue, Svelte o Tauri. Los controles son *form-associated*.

![Botones de Misty: primary, tinted, glass y ghost](https://raw.githubusercontent.com/taoreta-ed/misty/main/docs/images/03-botones-light.png)

![Controles de entrada de Misty: campos, toggles y checkboxes](https://raw.githubusercontent.com/taoreta-ed/misty/main/docs/images/04-controles-de-entrada-light.png)

```bash
pnpm add @misty-ds/web @misty-ds/tokens
```

```js
import '@misty-ds/tokens/css';   // obligatorio: los componentes leen las variables --misty-*
import '@misty-ds/tokens/fonts'; // opcional
import '@misty-ds/web';          // registra todos los elementos
```

```html
<misty-surface elevation="2">
  <misty-input label="Nombre"></misty-input>
  <misty-button variant="primary">Guardar</misty-button>
</misty-surface>
```

Los componentes siguen el tema de los tokens: con `data-theme="dark"` en `<html>` (o en un contenedor) pasan a modo oscuro (requiere una versión posterior a la `0.2.0` de ambos paquetes).

Los mensajes de validación de los campos `required` son los nativos del navegador, en su idioma. En `misty-toggle` y `misty-checkbox` puedes cambiar el texto con `missing-message` (también posterior a la `0.2.0`):

```html
<misty-checkbox label="Acepto los términos" required missing-message="Acepta los términos para continuar."></misty-checkbox>
```

Para registrar solo algunos componentes, importa las clases y defínelas tú:

```js
import { MistyButton } from '@misty-ds/web/components/misty-button.js';
customElements.define('misty-button', MistyButton);
```

El paquete se publica como módulos ES sin compilar e importa `lit` por nombre, así que necesitas un bundler (Vite, webpack, esbuild…) o un import map.

Documentación completa: [github.com/taoreta-ed/misty](https://github.com/taoreta-ed/misty/blob/main/docs/components.md).
