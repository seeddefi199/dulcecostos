# Plan de pruebas — DulceCostos

## 1. Pruebas de cálculo
Implementar pruebas unitarias para funciones de conversión y costos.

### Caso A: azúcar
- Compra: 1 kg.
- Precio: Bs 10.
- Uso: 200 g.
- Esperado: Bs 2,00.

### Caso B: chocolate
- Compra: 500 g.
- Precio: Bs 35.
- Uso: 200 g.
- Esperado: Bs 14,00.

### Caso C: litros a mililitros
- Compra: 2 L.
- Precio: Bs 20.
- Uso: 250 ml.
- Esperado: Bs 2,50.

### Caso D: unidades
- Compra: 30 unidades.
- Precio: Bs 15.
- Uso: 4 unidades.
- Esperado: Bs 2,00.

### Caso E: unidades incompatibles
- Ingrediente comprado en kg.
- Intento de uso en ml.
- Esperado: error de validación; no calcular.

### Caso F: costo total y costo unitario
- Total ingredientes: Bs 26,80.
- Costos adicionales: Bs 6.
- Producción: 12 unidades.
- Esperado costo total: Bs 32,80.
- Esperado costo por unidad: Bs 2,733333... (mostrar Bs 2,73).

### Caso G: ganancia y margen
- Costo total: Bs 32,80.
- Producción: 12.
- Precio venta por unidad: Bs 5.
- Esperado ganancia por producción: Bs 27,20.
- Esperado ganancia por unidad: Bs 2,266666...
- Esperado margen: 45,3333...% (mostrar 45,33%).

### Caso H: precio sugerido
- Costo por unidad: Bs 5.
- Margen objetivo: 40%.
- Esperado precio: Bs 8,333333... (mostrar Bs 8,33).

## 2. Validaciones
Comprobar:
- Cantidad comprada cero o negativa rechazada.
- Cantidad utilizada cero o negativa rechazada.
- Unidades producidas cero o negativas rechazadas.
- Precio de compra y costos adicionales negativos rechazados.
- Margen objetivo de 100% o más rechazado.
- Campos obligatorios vacíos identificados.
- No mostrar rentabilidad cuando no hay precio de venta.
- Advertencia si el precio de venta es inferior al costo por unidad.

## 3. Pruebas de interacción
- Crear, editar y eliminar ingrediente.
- Crear receta con ingrediente guardado.
- Crear ingrediente desde una receta.
- Añadir y quitar ingredientes de receta.
- Añadir y quitar costos adicionales.
- Cambiar precio de ingrediente y comprobar recálculo de recetas vinculadas.
- Eliminar ingrediente del catálogo y comprobar que las recetas conservan sus datos/costos mediante copia independiente.
- Guardar y recargar la página; comprobar persistencia.
- Exportar respaldo e importarlo.
- Rechazar archivo JSON inválido sin borrar datos actuales.

## 4. Pruebas visuales
Comprobar en tamaños móviles y escritorio:
- No hay desplazamiento horizontal accidental.
- Los campos y botones se pueden usar cómodamente.
- Los resultados se leen claramente.
- Los errores se entienden.
- Los formularios no quedan cortados por el teclado móvil.
