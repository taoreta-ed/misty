# Principios de Diseño

Misty busca una interfaz luminosa, serena y legible: superficies translúcidas con carácter de cristal ligero, ordenadas físicamente mediante sombras suaves y acentos limpios sin artificios 3D.

---

## Pilares Visuales

1. **Cristal Ligero y Esmerilado (*Crisp Light Frost*)**
   - Las superficies dejan respirar el fondo con una opacidad base calibrada (`0.50`), blur contenido (`4px`) y un realce de saturación (`145%`) que mantiene vivos los tonos detrás del cristal.
   - Borde especular desactivado por defecto (`0` de opacidad en el bisel superior) y radios nítidos (`4px`) en contenedores con botones tipo píldora que evitan una apariencia pesada o "burbujeante".

2. **Jerarquía Física Sutil (*Quiet Elevation*)**
   - Las capas se distinguen por 3 niveles de elevación con sombras suaves (`strength: 0.4`) y densidad progresiva, tomando como ancla visual la ligereza del contenedor **Elevation 1**.

3. **Acentos Planos Tintados (*Flat Tinted Accents*)**
   - El color de acento (`#5B5CE6` Iris por defecto) se aplica como cristal tintado plano o semitransparente (como en los `<misty-badge>`), sin biseles 3D, reflejos plásticos ni brillos neón.

4. **Interacción Suave (*Gentle Tactile Motion*)**
   - El feedback al hacer clic debe acompañar sin distraer: ondas *ripple* de baja opacidad y curvas suaves, evitando rebotes bruscos o encogimientos agresivos.

5. **Alta Legibilidad**
   - En Modo Claro, el texto principal (`#0F172A`) y secundario (`#334155`) mantienen alto contraste sobre cualquier fondo (*Misty Sky*, *Frosted Meadow*, etc.). Al enfocar un campo de entrada, el cristal aumenta su opacidad automáticamente para priorizar la lectura.

---

## Guía Rápida: Qué Hacer y Qué Evitar

| Hacer (Do) | Evitar (Don't) |
| :--- | :--- |
| Usar superficies planas tintadas para el color de acento. | Agregar gradientes 3D brillantes (*glossy bevels*) sobre botones `primary`, toggles o checkboxes. |
| Mantener sombras suaves (`strength: 0.4`) y radios contenidos (`4px`). | Usar sombras negras densas o halos de color neón alrededor de controles. |
| Usar `elevation="1"` como base para agrupar contenido sobre fondos ricos. | Apilar más de 2 niveles de cristal uno encima de otro sin contraste claro. |
| Aplicar ondas de clic sutiles y transiciones calmadas. | Animaciones de rebote exagerado o saltos verticales bruscos en `:hover`. |
