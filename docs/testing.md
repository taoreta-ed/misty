# Pruebas

Qué se comprueba, cómo y cuándo. Las automáticas cubren el comportamiento; las de teléfono, lo que ningún navegador de escritorio reproduce.

| Cuándo | Qué ejecutar |
| :--- | :--- |
| Antes de integrar un cambio en `main` | `pnpm build && pnpm test` |
| En cada *pull request* y en `main` | Nada: [ci.yml](../.github/workflows/ci.yml) ejecuta el build y las pruebas |
| Si el cambio se ve | Además, `pnpm screenshots` y revisar `git diff` ([comparación visual](#2-comparación-visual)) |
| Si toca el fondo, el tema, la barra superior, un campo de texto, la lista del select o el diálogo | Además, la [lista de teléfonos](#3-en-teléfonos) |

---

## 1. Automáticas: `pnpm test`

Prueban el laboratorio ya compilado, así que ejecuta antes `pnpm build` (que también verifica el contraste). Usan Playwright con dos motores: Chromium (Chrome, Edge) y WebKit (Safari). La primera vez, instálalos con `pnpm exec playwright install chromium webkit`. Samsung Internet también usa Chromium, pero su modo oscuro es propio y no se puede simular.

| Archivo | Qué asegura |
| :--- | :--- |
| `tests/theme.test.mjs` | El tema sigue al sistema, guarda la elección, no parpadea al cargar y pasa a oscuro si Chromium oscurece la página por su cuenta |
| `tests/backdrop.test.mjs` | El fondo cubre la ventana, da color a la página y a las barras, y `contained` no afecta al resto |
| `tests/components.test.mjs` | `misty-button` como botón y como enlace (teclado, deshabilitado, formularios), que se pueda personalizar desde fuera como antes, estado ARIA, contraste con el ratón encima, badges siempre en mayúsculas, y que el acento se cambie con `--misty-accent-*` |
| `tests/controls.test.mjs` | Los controles de formulario se comportan como los nativos: envío con `Enter` y con el botón, `click()`, `<label>`, teclado, `reset`, validación, deshabilitar y volver a habilitar, `aria-label`, tamaño del texto del campo, `error` vacío, contorno de los campos en cada tema y con más contraste, y foco visible también en alto contraste |
| `tests/select.test.mjs` | `misty-select` se comporta como un `<select>` nativo: opciones, formulario, teclado, nombre y estados, colocación de la lista, y el `<select>` del sistema en navegadores sin `popover` |
| `tests/dialog.test.mjs` | `misty-dialog`: abrir y cerrar, `cancel` y `returnValue`, foco, `<form method="dialog">`, página de detrás inerte y quieta, contenido largo y teclado del teléfono (simulado) |
| `tests/packages.test.mjs` | Lo que se publicaría en npm: contenido de los paquetes, tipos en un proyecto TypeScript estricto y que la [API pública](api.md#cómo-se-vigila) no cambie sin querer |

Para ejecutar solo una parte: `node --test tests/theme.test.mjs`.

**Un fallo encontrado a mano se convierte en prueba.** Si algo se rompe en un navegador y se puede simular, añade el caso aquí junto con el arreglo.

## 2. Comparación visual

`pnpm screenshots` vuelve a generar las imágenes de `docs/images/`. Son deterministas: en la misma máquina, si nada cambió, `git status` no muestra ninguna. Si aparece una que no esperabas, el cambio afectó a algo más. Entre sistemas operativos pueden variar por el suavizado del texto.

## 3. En teléfonos

`pnpm --filter @misty-ds/lab exec vite preview --host` sirve el laboratorio compilado en la red local; abre en el teléfono la dirección *Network* que muestra. Si el teléfono no está en tu red, usa la demo desplegada.

| # | Paso | Qué debe verse |
| :--- | :--- | :--- |
| 1 | Abrir la página sin tocarla | Ninguna franja blanca o negra junto a las barras del navegador |
| 2 | Bajar hasta la mitad y hasta el final | La franja de arriba sigue el color del borde superior del fondo, y la de abajo el del inferior. En iOS puede notarse una unión suave |
| 3 | Repetir 1 y 2 en **8-bit** y **Geometric Grid** | Lo mismo; son las escenas donde más se nota |
| 4 | Repetir en el otro tema | Lo mismo, y todo el texto legible |
| 5 | Con el modo oscuro del teléfono activado, abrir en una pestaña privada | Tema nocturno completo; nunca texto claro sobre fondo claro. Excepción: [Samsung Internet](tokens.md#navegadores-que-oscurecen-la-página) |
| 6 | Girar el teléfono | Nada queda tapado por la cámara ni por las barras |
| 7 | En iOS, tocar un campo de texto y escribir | La página no se amplía: puede desplazarse para dejar sitio al teclado, pero todo conserva su tamaño |
| 8 | En **Diálogo**, abrir «Nuevo proyecto…» | El diálogo queda entero encima del teclado desde el primer momento, con el campo a la vista. Al ocultar el teclado, vuelve abajo |
| 9 | En ese diálogo, abrir la lista de regiones y elegir una | La lista se ve entera, y elegir no cierra el diálogo |

Si algo falla, añade `?diagnostico` a la dirección y haz una captura: muestra lo que informa el navegador (tema, tamaños, zona segura, versión) y qué colores repinta por su cuenta.

### Registro

| Fecha | Dispositivo | Resultado |
| :--- | :--- | :--- |
| 2026-12-22 | iPhone, Safari 27.3 | Sin franjas blancas. En 8-bit, los colores de las barras no correspondían a su borde; corregido en `6f31296` |
| 2026-12-22 | iPhone, Safari 27.3, con `6f31296` | Pasos 2 a 4 correctos en Milky Way, 8-bit y Geometric Grid, en ambos temas. En Milky Way se nota la unión con las barras. Sin capturas de los pasos 5 y 6 |
| 2026-12-22 | Samsung Internet 31, modo oscuro | Falla el paso 5: el navegador repinta la página y no se puede detectar. [Limitación conocida](tokens.md#navegadores-que-oscurecen-la-página) |
| 2026-12-22 | Samsung Internet, en claro | Se ve bien, según quien lo probó; sin capturas |
| 2026-12-22 | Android, Chrome en oscuro | Tema nocturno correcto y legible en la bienvenida. Sin capturas del resto |
| 2026-12-28 | iPhone, Safari, con la 0.5.0 | Falla el paso 7: la página se ampliaba al tocar un campo. Corregido en `cdc262e` y comprobado en el mismo teléfono. Sin notas del resto |
| 2026-12-30 | iPhone, Safari, con la 0.6.0 en desarrollo | Falla el paso 8: al abrir el diálogo, el teclado lo tapaba. Corregido en `32e06b0` y comprobado en el mismo teléfono, igual que el paso 9 |
