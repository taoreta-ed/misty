# Especificación de Componentes (Fase 1)

Esta especificación describe el contrato visual y funcional de cada componente de forma **agnóstica a la tecnología**, junto con su implementación actual en Web Components (`@misty/web`).

---

## 1. Surface (`<misty-surface>`)
Contenedor base de cristal esmerilado con jerarquía física.

- **Atributos / Props:**
  - `elevation`: `"1" | "2" | "3"` (por defecto `"2"`). Nivel 1 es el ancla ligera para agrupar contenido; Nivel 3 se reserva para paneles flotantes.
  - `padding`: `"none" | "sm" | "md" | "lg"` (por defecto `"md"`).
  - `interactive`: booleano opcional que habilita respuesta suave al cursor.
- **Radio de esquinas:** `--misty-radius-md`.

```html
<misty-surface elevation="1" padding="md">
  Contenido agrupado en cristal ligero
</misty-surface>
```

---

## 2. Button (`<misty-button>`)
Acción interactiva con superficie plana (tintada o cristal) y onda *ripple* suave al hacer clic.

- **Atributos / Props:**
  - `variant`: `"primary" | "glass" | "ghost"` (por defecto `"primary"`).
    - `primary`: cristal tintado plano con `--misty-accent-rgb` y texto blanco de alto contraste.
    - `glass`: cristal neutro equivalente a Elevation 1.
    - `ghost`: transparente en reposo, revela cristal ligero en `:hover`.
  - `size`: `"sm" | "md" | "lg"` (por defecto `"md"`).
  - `disabled`: booleano.
  - `type`: `"button" | "submit" | "reset"`.
- **Radio de esquinas:** `--misty-radius-lg` en todos los tamaños.

```html
<misty-button variant="primary" size="md">Guardar</misty-button>
<misty-button variant="glass">Cancelar</misty-button>
```

---

## 3. Input (`<misty-input>`)
Campo de texto ligeramente rehundido en cristal esmerilado; aumenta su opacidad al recibir foco para maximizar legibilidad.

- **Atributos / Props:** `label`, `placeholder`, `value`, `helper`, `error`, `disabled`, `type`.
- **Eventos:** `input`, `change` (con `composed: true`).
- **Radio de esquinas:** `--misty-radius-sm`.

```html
<misty-input
  label="Nombre del proyecto"
  placeholder="ej. Misty Shell"
  helper="Texto de ayuda opcional"
></misty-input>
```

---

## 4. Toggle (`<misty-toggle>`)
Interruptor binario accesible (`role="switch"`) con pista de cristal y perilla plana elevada.

- **Atributos / Props:** `checked`, `label`, `disabled`.
- **Teclado:** `Space` o `Enter` alternan el estado.
- **Eventos:** `change`.
- **Radio de esquinas:** pista `--misty-radius-pill`; perilla circular (`50%`).

---

## 5. Checkbox (`<misty-checkbox>`)
Casilla de verificación accesible (`role="checkbox"`) con relleno plano tintado al activarse.

- **Atributos / Props:** `checked`, `label`, `disabled`.
- **Teclado:** `Space` alterna el estado.
- **Eventos:** `change`.
- **Radio de esquinas:** `5px` fijo en la casilla (no usa token).

---

## 6. Badge (`<misty-badge>`)
Etiqueta tipo píldora en cristal tintado plano con borde fino y alto contraste.

- **Variantes:** `"neutral" | "accent" | "success" | "warning" | "danger"`.
- **Radio de esquinas:** `--misty-radius-pill`.

```html
<misty-badge variant="accent">En vivo</misty-badge>
```
