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
| `@misty-ds/tokens/theme` | `initTheme()` y `themeScript()`: tema del sistema, elección guardada y carga sin parpadeo (desde la `0.4.0`) |
| `@misty-ds/tokens/fonts` | Tipografías alojadas en el paquete (requiere un bundler que resuelva `@import` de paquetes) |
| `@misty-ds/tokens/palette` | `generatePalette()`: genera una rampa de 10 pasos desde un color base |

## Cambiar el acento

Define `--misty-accent-1…10` en `:root, [data-theme]`, después de importar los tokens (desde la `0.7.0`). `generatePalette('#0F9D58')` devuelve los diez pasos ([receta](https://github.com/taoreta-ed/misty/blob/main/docs/tokens.md#cambiar-el-acento)).

## Modo oscuro

Disponible desde la `0.3.0`, igual que `@misty-ds/tokens/json/dark`.

```html
<html data-theme="dark">
```

También funciona en un contenedor concreto. El tema no cambia solo. Para seguir la preferencia del sistema y guardar la elección de quien visita la página (desde la `0.4.0`):

```js
import { initTheme } from '@misty-ds/tokens/theme';

const theme = initTheme();
if (theme.forced) button.remove(); // el navegador ya oscurece la página: el botón no haría nada
else button.addEventListener('click', theme.toggle);
```

Para que no se vea un instante el tema equivocado al cargar, inserta también `themeScript()` en el `<head>` ([detalles](https://github.com/taoreta-ed/misty/blob/main/docs/tokens.md#utilidad-para-el-tema)).

Los tokens no pintan el fondo de la página: usa uno oscuro detrás del cristal para conservar el contraste.

Cambios de cada versión: [CHANGELOG.md](https://github.com/taoreta-ed/misty/blob/main/packages/tokens/CHANGELOG.md). Qué es estable: [API pública](https://github.com/taoreta-ed/misty/blob/main/docs/api.md). Documentación completa: [github.com/taoreta-ed/misty](https://github.com/taoreta-ed/misty/blob/main/docs/tokens.md).
