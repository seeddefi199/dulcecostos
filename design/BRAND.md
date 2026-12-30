# Guía de marca — Sweet Factory / DulceCostos

Referencias usadas:
- `design/capturas/ejemplo colores para la app.jpg`: paleta crema, durazno, caramelo, rosa y chocolate de una repostería.
- `design/capturas/ejemplo calculadora.jpg`: estructura de calculadora (formulario claro a la izquierda, tarjeta oscura de resultados a la derecha, campos crema redondeados, píldoras de ganancia y margen).
- `design/logos/logo negocio.jpg`: logo circular durazno con monograma y batidor en color vino, texto "sweet factory / Repostería".

## Paleta de colores

| Rol | Color (HEX) | Uso |
| --- | --- | --- |
| Fondo principal | `#FBF6F2` | Fondo general de la app |
| Fondo cálido | `#FBEBDE` / `#FCE7D6` | Secciones destacadas, estados vacíos, cabecera |
| Superficie | `#FFFFFF` | Tarjetas y formularios |
| Campo de entrada | `#FBF6F2` / `#FFFEFB` | Inputs con borde suave |
| Acento principal | `#BA6C3C` | Botones primarios, enlaces, foco |
| Acento suave | `#EDAF86` / `#F4B78A` | Precios, chips, detalles decorativos |
| Chocolate profundo | `#44210E` | Tarjeta de resultados, textos de marca |
| Chocolate secundario | `#5D402E` | Hover de botones oscuros, textos suaves |
| Durazno logo | `#FFCDB6` | Fondo del logo, badges |
| Vino logo | `#7C3C3C` / `#743434` | Detalles del logo, acentos de marca |
| Rosa macaron | `#FCA594` | Acento ocasional (evitar exceso) |
| Texto principal | `#3B2214` | Texto general |
| Texto secundario | `#7A5B49` | Ayudas y etiquetas |
| Éxito | `#2F6B4F` | Ganancias, estados positivos |
| Advertencia | `#B45309` | Datos faltantes, pérdidas leves |
| Peligro | `#B3261E` | Errores, pérdida, eliminar |

## Tipografía

- Títulos y marca: serif con carácter editorial (`Georgia`, `"Times New Roman"`, serif). Evoca el logo y la referencia de repostería.
- Cuerpo, formularios y números: sans-serif del sistema (`system-ui`, `"Segoe UI"`, `Roboto`, sans-serif).
- Sin fuentes externas ni CDN: la app debe funcionar sin conexión y ser ligera.
- Números de resultados: tabulares y en negrita; el precio sugerido se muestra grande como en la calculadora de referencia.

## Logo e icono

- Logo: `design/logos/logo negocio.jpg`, convertido a PNG circular transparente en `public/logo.png`.
- Iconos PWA: generados a partir del logo en `public/icons/`.
- Nombre de instalación: `DulceCostos`; subtítulo de marca: "por Sweet Factory".

## Tono visual

- Cálido, limpio y editorial: fondos crema/durazno, tarjetas blancas redondeadas, acentos caramelo.
- La pantalla de receta sigue la inspiración de la calculadora: formulario claro a la izquierda y tarjeta de resultados chocolate con jerarquía clara (costo por unidad, precio de venta sugerido, ganancia y margen en píldoras).
- Sin gráficos decorativos pesados; se permiten detalles suaves (bordes redondeados, degradados cálidos, etiquetas tipo píldora).
- Mobile-first: en móvil el resumen de resultados se muestra como tarjeta destacada y siempre accesible.
