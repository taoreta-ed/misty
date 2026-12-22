# Changelog

Cambios de `@misty-ds/web`. Mientras la versión sea `0.x`, un cambio *minor* puede romper la API o el aspecto. Actualiza `@misty-ds/tokens` a la misma versión.

## Sin publicar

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
