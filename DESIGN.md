# Diseño y experiencia — DulceCostos

## Dirección visual
Una herramienta cálida, limpia y moderna, personalizada para **Sweet Factory** (repostería), sin parecer un juego ni una plantilla recargada. La paleta y la tipografía se detallan en `design/BRAND.md`.

- Mobile-first.
- Fondo crema cálido (`#FBF6F2`) con secciones durazno (`#FBEBDE`, `#FCE7D6`) y superficies blancas.
- Acento caramelo (`#BA6C3C`) para acciones principales; chocolate profundo (`#44210E`) para la tarjeta de resultados.
- Títulos con serif editorial y cuerpo con sans-serif del sistema (sin fuentes externas).
- Logo circular de Sweet Factory (`public/logo.png`) en la cabecera y nombre DulceCostos.
- Inspiración de calculadora (imagen `ejemplo calculadora`): formulario claro a la izquierda y tarjeta oscura de resultados a la derecha en escritorio; en móvil, tarjeta de resultados destacada con precio sugerido grande, ganancia y margen en píldoras.
- Campos de entrada crema redondeados, etiquetas visibles y píldoras redondeadas para categorías.
- Tarjetas sencillas para resultados.
- Evitar gráficos decorativos, animaciones innecesarias y exceso de colores.
- No usar imágenes obligatorias: la aplicación debe ser ligera y funcionar sin conexión.

## Navegación
Navegación principal simple:
- Inicio.
- Recetas.
- Ingredientes.

La gestión de respaldo puede estar en Ajustes o en un menú sencillo.

## Pantallas

### Inicio
- Título DulceCostos.
- Botón “Nueva receta”.
- Accesos a “Mis recetas” y “Mis ingredientes”.
- Lista de recetas recientes o guardadas.
- Estado vacío con una explicación breve y botón para crear la primera receta.

### Ingredientes
- Lista con nombre y precio de compra/presentación.
- Búsqueda.
- Botón “Añadir ingrediente”.
- Formulario con nombre, cantidad comprada, unidad y precio.
- Editar y eliminar con confirmación.

### Crear/editar receta
- Campo de nombre.
- Sección “Ingredientes”.
- Botón “Añadir ingrediente”.
- Al tocarlo, ofrecer “Elegir guardado” o “Crear nuevo”.
- Cada fila muestra ingrediente, cantidad utilizada, unidad y costo calculado.
- Sección “Otros costos (opcional)” con descripción e importe.
- Campo “¿Cuántas unidades salen de esta receta?”.
- Campo de precio de venta por unidad opcional.
- Resumen de costos y rentabilidad actualizado automáticamente.
- Guardar receta.

### Resultados
Presentar en orden:
1. Costo total de ingredientes.
2. Costos adicionales.
3. Costo total de producción.
4. Unidades producidas.
5. Costo por unidad.
6. Precio de venta.
7. Ganancia por unidad y producción.
8. Margen.

Usar Bs y dos decimales. Si faltan datos, explicar qué falta en vez de mostrar cero como si fuera un resultado válido.

## Accesibilidad y usabilidad
- Etiquetas visibles para todos los campos.
- No depender solo del color para comunicar pérdidas/errores.
- Botones con texto claro.
- Objetivos táctiles cómodos.
- Teclado numérico para campos de cantidades y precios cuando corresponda.
- Mensajes de validación junto al campo.
- Confirmación para eliminar.
- Evitar formularios largos en una sola pantalla; agrupar campos por pasos o secciones simples.

## PWA
- Nombre de instalación: DulceCostos.
- Icono sencillo.
- Diseño adaptable.
- Caché de recursos estáticos esenciales para apertura offline después de la instalación/carga inicial.
- Indicar que los datos se guardan en el dispositivo actual.
