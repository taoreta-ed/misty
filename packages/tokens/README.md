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
| `@misty-ds/tokens/css` | Todas las variables CSS (`:root, [data-theme="light"]`) |
| `@misty-ds/tokens/json` | Los mismos tokens en JSON plano |
| `@misty-ds/tokens/fonts` | Tipografías alojadas en el paquete (requiere un bundler que resuelva `@import` de paquetes) |
| `@misty-ds/tokens/palette` | `generatePalette()`: genera una rampa de 10 pasos desde un color base |

Documentación completa: [github.com/taoreta-ed/misty](https://github.com/taoreta-ed/misty/blob/main/docs/tokens.md).
