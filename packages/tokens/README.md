# @misty-ds/tokens

Design tokens del sistema de diseño **Misty**: cristal esmerilado, paletas de 10 pasos y capas semánticas translúcidas, en forma de variables CSS (`--misty-*`) y JSON.

```bash
pnpm add @misty-ds/tokens
```

```js
import '@misty-ds/tokens/css';   // variables --misty-* en :root
import '@misty-ds/tokens/fonts'; // Figtree + JetBrains Mono (opcional)
```

| Export | Contenido |
| :--- | :--- |
| `@misty-ds/tokens/css` | Todas las variables CSS: tema claro (`:root, [data-theme="light"]`) y oscuro (`[data-theme="dark"]`) |
| `@misty-ds/tokens/json` | Los tokens del tema claro en JSON plano |
| `@misty-ds/tokens/json/dark` | Los tokens del tema oscuro en JSON plano |
| `@misty-ds/tokens/fonts` | Tipografías alojadas en el paquete (requiere un bundler que resuelva `@import` de paquetes) |
| `@misty-ds/tokens/palette` | `generatePalette()`: genera una rampa de 10 pasos desde un color base |

## Modo oscuro

Requiere una versión posterior a la `0.2.0`, igual que `@misty-ds/tokens/json/dark`.

```html
<html data-theme="dark">
```

También funciona en un contenedor concreto. El tema no cambia solo; para seguir la preferencia del sistema:

```js
const dark = matchMedia('(prefers-color-scheme: dark)');
const apply = () => (document.documentElement.dataset.theme = dark.matches ? 'dark' : 'light');
dark.addEventListener('change', apply);
apply();
```

Los tokens no pintan el fondo de la página: usa uno oscuro detrás del cristal para conservar el contraste.

Documentación completa: [github.com/taoreta-ed/misty](https://github.com/taoreta-ed/misty/blob/main/docs/tokens.md).
