# Principios de diseño

Misty busca una interfaz luminosa, serena y legible: superficies translúcidas con carácter de cristal ligero, ordenadas por elevación y coloreadas con **capas translúcidas** al estilo de Arco Design.

---

## Pilares visuales

1. **Cristal ligero y esmerilado (*Crisp Light Frost*)**
   Las superficies dejan respirar el fondo (`glass.opacity` 0.55, blur 4 px y saturación 160 %), con esquinas generosas (radio 15 px en superficies y 30 px, tipo píldora, en botones) y sin canto blanco (`glass.edge: 0`). El contorno de los paneles (`glass.outline`) está desactivado por defecto; se puede activar desde el calibrador. Hay cuatro densidades (`surface-1/2/3/popup`) que suben en escalones fijos desde la opacidad base, así que un solo parámetro recalibra todo el sistema.

2. **Color en capas translúcidas (*Layered Translucent Color*)**
   Inspirado en Arco: cada color nace de una **paleta de 10 pasos** y se aplica en niveles semánticos (`fill-1…4`, `border-1…4`, `accent-light-1…4`). En Misty esos niveles **son alfa, no grises opacos**: un hover o un botón tintado se ven como una veladura sobre el cristal, nunca como un parche sólido.

3. **Jerarquía física sutil (*Quiet Elevation*)**
   Tres elevaciones se distinguen por la densidad del cristal (`surface-1/2/3`). Las sombras de dos capas existen como tokens, pero la calibración actual las desactiva (`glass.shadow-strength: 0`) para un look plano: la profundidad la da solo la opacidad. La interacción **no desplaza** elementos: una superficie interactiva sube de nivel (más densa y con más sombra) en lugar de saltar.

4. **Acentos limpios (*Clean Accents*)**
   El acento (Iris `#5B5CE6`) aparece sólido solo en la acción principal y en los estados activados (toggle o checkbox marcados). Todo lo demás usa sus tintes translúcidos. Sin biseles 3D, reflejos plásticos ni halos neón.

5. **Legibilidad verificada**
   El contraste se **mide**, no se supone: `pnpm tokens:check` garantiza WCAG AA para el texto sobre cada superficie, compuesta sobre los fondos más saturados del laboratorio. Al enfocar un campo, su cristal se vuelve más opaco.

6. **Tipografía con personalidad**
   **Figtree**: geométrica y amable, aporta calidez frente a la neutralidad de Inter sin perder legibilidad sobre cristal. Se combina con **JetBrains Mono** para código y datos.

7. **Movimiento suave**
   Transiciones cortas (120 y 220 ms), *ripple* de baja opacidad y respeto a `prefers-reduced-motion`.

8. **Noche, no negativo (*Smoky Glass*)**
   El modo oscuro no invierte los colores: el cristal pasa a ser ahumado, con la misma opacidad que en claro, y los rellenos y bordes son veladuras blancas. La regla de elevación se mantiene: cuanto más densa es una capa, más se separa del fondo. Los fondos nocturnos son profundos y sin zonas claras grandes, para que el texto siempre se lea.

---

## Qué hacer y qué evitar

Reglas generales, por tema. Las de cada componente están en su ficha de [components.md](components.md).

### Fondo y cristal

| Hacer | Evitar |
| :--- | :--- |
| `elevation="1"` para agrupar y `3` para lo que flota (cabeceras fijas, paneles). | Apilar más de dos niveles de cristal sin cambiar de elevación. |
| Sin cristal detrás, usar solo `text-1`, `text-2` y `accent-text-on-backdrop`. | Poner `text-3` directamente sobre el fondo: puede bajar de 4.5:1. |
| Usar un fondo oscuro detrás del cristal con `data-theme="dark"`. | Poner el tema oscuro sobre fondos claros o con grandes zonas brillantes. |

### Jerarquía

| Hacer | Evitar |
| :--- | :--- |
| Una sola acción `primary` a la vez en pantalla, contando lo que está fijo; `tinted`, `glass` o `ghost` para el resto. Un diálogo abierto cuenta aparte. | Varias acciones sólidas compitiendo entre sí, como una de la página y otra de una barra fija. |

### Color y estados

| Hacer | Evitar |
| :--- | :--- |
| Usar `fill-*` y `accent-light-*` para hover, selección y fondos de color. | Usar colores hex fijos o grises opacos dentro de componentes. |
| Usar badges para estados y categorías cortas; siempre van en mayúsculas. | Poner en un badge nombres cuya grafía importa («Node.js») o etiquetas que escribe la gente: van como texto normal, sobre `fill-2`. |
| Quitar relieve a lo que no está disponible (`fill-1` de fondo, `text-2` en el texto) y decir el motivo. | Bajar la opacidad de toda la tarjeta: el precio y el motivo dejan de leerse. |

### Formularios

| Hacer | Evitar |
| :--- | :--- |
| Reunir los campos de un mismo formulario en una sola superficie. | Repartirlos en varias tarjetas, como si fueran formularios distintos. |
| Separar por relleno los recuadros propios, como un área de texto o una tarjeta de opción: `surface-field` con `border-field`, una línea que en claro apenas se ve y en oscuro desaparece. | Rodear cada uno con un contorno gris. La línea de color queda para la selección, el foco y el error. |

### Teléfono

| Hacer | Evitar |
| :--- | :--- |
| Poner las acciones de un diálogo abajo, cerca del pulgar. | Obligar a estirar el dedo hasta el centro o arriba de la pantalla. |
| Dar 44 px de alto a los botones que se tocan ([cómo](components.md#button-misty-button)). | Usar `size="sm"` (28 px) en el teléfono. |

### Iconos

Misty no incluye iconos. Los que mejor encajan con el cristal son de línea, finos y redondeados:

![Iconos de línea en un menú y en los controles de un reproductor](images/uso/iconos.png)

```html
<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor"
  stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1Z" />
</svg>
```

| Hacer | Evitar |
| :--- | :--- |
| Dibujarlos en una rejilla de 24, con trazo de 1.8 y puntas redondas, a 20 px y en el color del texto. | Mezclar grosores o estilos, o usar emojis. |
| Reservar el relleno para reproducir y pausar, y para lo que está activo, como un favorito marcado. | Rellenar iconos sin motivo. |

### Al modificar Misty

| Hacer | Evitar |
| :--- | :--- |
| Cambiar el color base en `build-palettes.mjs` y regenerar. | Editar pasos sueltos de una paleta a mano. |
| Ejecutar `pnpm tokens:check` tras tocar opacidades o colores de texto. | Bajar `glass.opacity` sin verificar el contraste. |
