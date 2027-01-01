# Changelog

Cambios de `@misty-ds/tokens`. Mientras la versión sea `0.x`, un cambio *minor* puede romper la API o el aspecto.

## Sin publicar

### Añadido
- `--misty-border-field`: línea de los campos y de los recuadros propios con `surface-field`. Muy suave en claro y transparente en oscuro.

### Cambiado
- En oscuro, `--misty-surface-field` y `--misty-surface-field-focus` son más claros que el panel y más densos. Afecta también a los recuadros propios que los usen.
- `--misty-border-control` ya no se ve en reposo: los componentes solo lo usan con `prefers-contrast: more`.

## 0.7.0

### Añadido
- El acento se cambia con `--misty-accent-1…10`: los textos de acento ahora también los siguen. Ver [la receta](https://github.com/taoreta-ed/misty/blob/main/docs/tokens.md#cambiar-el-acento). Los valores no cambian.

### Cambiado
- **La paleta de base, `--misty-color-*`, pasa a ser interna** y puede cambiar sin aviso. Sigue ahí, pero usa los tokens semánticos.

### Quitado
- **Rompe la API.** `@misty-ds/tokens/palette` solo exporta `generatePalette()`. Las utilidades de color y contraste (`hexToRgb`, `rgbToHex`, `relativeLuminance`, `contrastRatio` y `composite`) eran para el build.

## 0.6.0

Sin cambios. Acompaña a `@misty-ds/web` 0.6.0.

## 0.5.0

### Añadido
- `--misty-border-control`: borde de los controles de formulario, con contraste de 3:1 sobre cristal.

### Cambiado
- `--misty-focus-ring` es más intenso para alcanzar 3:1 (accent-8 al 80 % en claro y accent-4 al 90 % en oscuro). Si lo usas como sombra pegada al control, sepáralo un poco: `outline: 3px solid var(--misty-focus-ring); outline-offset: 2px`.

## 0.4.0

### Añadido
- `@misty-ds/tokens/theme`: `initTheme()` y `themeScript()` para seguir al sistema, guardar la elección y evitar el parpadeo al cargar. Si detecta que Chromium oscurece la página por su cuenta, usa el tema oscuro. El modo oscuro de Samsung Internet no se puede detectar.
- `--misty-accent-text-on-backdrop`: texto de acento directamente sobre el fondo, sin cristal detrás.
- `--misty-accent-icon`, `--misty-success-icon`, `--misty-warning-icon`, `--misty-danger-icon` y `--misty-info-icon`: íconos y puntos de estado. En oscuro son más claros que el paso 6.
- Tipos de TypeScript.

### Cambiado
- El tema claro declara `color-scheme: only light` en lugar de `light`, para pedir a los navegadores que no lo oscurezcan.

## 0.3.0

### Añadido
- Modo oscuro: bloque `[data-theme="dark"]` en `@misty-ds/tokens/css` y export `@misty-ds/tokens/json/dark`.

### Cambiado
- Cristal recalibrado; **cambia el aspecto de las aplicaciones existentes**: `glass.opacity` 0.5 → 0.55, `glass.nested` 0.5 → 0.9, `glass.saturate` 145 % → 160 % y `glass.outline` 1 → 0.

## 0.2.0

- Primera versión publicada en npm.
