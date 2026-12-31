# API pública

Qué puedes usar de Misty sin que una actualización te lo rompa, y qué no. La lista completa, elemento por elemento, está en [tests/api.txt](../tests/api.txt); cómo se usa cada cosa, en [components.md](components.md) y [tokens.md](tokens.md).

## Qué promete cada versión

| Versión | Qué puede cambiar |
| :--- | :--- |
| Hoy, en `0.x` | Una *minor* (`0.7` → `0.8`) puede romper lo estable, siempre con aviso y tabla de migración en el changelog |
| Desde la `1.0.0` | Lo estable solo se rompe en una *major* (`2.0.0`). Una *minor* añade, y un *patch* corrige |

## Estable

- **Componentes**: etiquetas, atributos y sus valores, propiedades, métodos, eventos, slots y *CSS parts* que aparecen en `tests/api.txt`.
- **Atributos reflejados**: los que la lista marca así siguen a la propiedad, de modo que sirven como selector: `misty-checkbox[checked]`.
- **Entradas de los paquetes**: `@misty-ds/web`, `/backdrop` y `/components/*`; `@misty-ds/tokens/css`, `/json`, `/json/dark`, `/fonts`, `/theme` y `/palette`.
- **Funciones**: `initTheme()`, `themeScript()` y `generatePalette()`.
- **Nombres de los tokens**: las variables `--misty-*`, salvo `--misty-color-*`, y su clave en el JSON.
- **`updateComplete`**: la promesa con la que cada componente avisa de que terminó de actualizarse.

## Puede cambiar en una *minor*, con aviso

- **El aspecto**: valores de los tokens, colores de los fondos y medidas de los componentes.
- **`@misty-ds/web/base`**: las clases y los estilos para [crear componentes](components.md#extender-el-sistema). Es experimental.

## Interno

Puede cambiar en cualquier versión, sin aviso:

- Lo que empieza por `_`, y las variables CSS que empiezan por `--_`.
- La estructura del Shadow DOM: clases, `id` y elementos sin `part`.
- La paleta de base, `--misty-color-*`, y sus claves `Color*` en el JSON. Usa los tokens semánticos; para otro acento, [cambia `--misty-accent-1…10`](tokens.md#cambiar-el-acento).
- Los archivos que no son una entrada del paquete.

## Cómo se vigila

`pnpm test` compara lo que se publicaría con `tests/api.txt` y falla si algo cambió. Si es a propósito:

```bash
UPDATE_API=1 node --test tests/packages.test.mjs
```

Revisa el diff de `tests/api.txt` y anota el cambio en el changelog. Una línea nueva es una *minor*; una línea que cambia o desaparece rompe la API.

## Criterios para nombres nuevos

- **`variant`** es la forma y **`tone`**, el color con significado (`accent`, `success`, `warning`, `danger`, `info`).
- **`size`** usa `sm`, `md` y `lg`.
- Si HTML ya tiene un nombre para algo, se usa ese y se comporta igual: `readonly`, `required`, `showModal()`, `cancel`.
- `_` marca lo privado. Lo que necesita una subclase va sin `_` y con `@protected`.
