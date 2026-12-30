# Reglas de cálculo — DulceCostos

## 1. Unidades compatibles
Usar unidades base internas:
- Masa: gramo (g).
- Volumen: mililitro (ml).
- Conteo: unidad (u).

Conversiones:
- 1 kg = 1.000 g.
- 1 g = 1 g.
- 1 L = 1.000 ml.
- 1 ml = 1 ml.
- 1 u = 1 u.

No convertir masa a volumen ni viceversa. No asumir densidades de ingredientes.

## 2. Costo del ingrediente utilizado
Primero convertir la cantidad comprada y la cantidad utilizada a la unidad base correspondiente.

Fórmula:
`costo_utilizado = (precio_compra / cantidad_comprada_base) * cantidad_utilizada_base`

Ejemplo:
- Compra: 1 kg de azúcar.
- Precio de compra: Bs 10.
- Uso en receta: 200 g.
- Cantidad comprada base: 1.000 g.
- Costo utilizado: (10 / 1.000) × 200 = Bs 2.

Otro ejemplo:
- Compra: 500 g de chocolate por Bs 35.
- Uso: 200 g.
- Costo utilizado: (35 / 500) × 200 = Bs 14.

## 3. Costo de ingredientes
`total_ingredientes = suma(costo_utilizado de cada ingrediente de la receta)`

## 4. Costos adicionales
Cada costo adicional representa el importe total que corresponde a toda la preparación.
`total_adicionales = suma(importes adicionales)`

## 5. Costo total de producción
`costo_total_produccion = total_ingredientes + total_adicionales`

## 6. Costo por unidad
`costo_por_unidad = costo_total_produccion / unidades_producidas`

Las unidades producidas deben ser un número mayor que cero.

## 7. Ganancia por unidad
Cuando existe precio de venta:
`ganancia_por_unidad = precio_venta_unidad - costo_por_unidad`

## 8. Ganancia por producción
`ganancia_produccion = (precio_venta_unidad * unidades_producidas) - costo_total_produccion`

## 9. Margen
Cuando el precio de venta es mayor que cero:
`margen_porcentaje = (ganancia_por_unidad / precio_venta_unidad) * 100`

Si el precio de venta es cero o no está definido, no calcular margen; mostrarlo como no disponible.

## 10. Precio sugerido por margen objetivo
`precio_sugerido = costo_por_unidad / (1 - margen_objetivo_decimal)`

Ejemplo:
- Costo por unidad: Bs 5.
- Margen objetivo: 40% = 0,40.
- Precio sugerido: 5 / (1 − 0,40) = Bs 8,3333...; mostrar Bs 8,33.

El margen objetivo debe estar entre 0% inclusive y menos de 100%.

## 11. Redondeo y precisión
- Mantener precisión completa en cálculos internos.
- Redondear a 2 decimales solo al mostrar importes en Bs.
- Mostrar porcentajes con hasta 2 decimales.
- Evitar sumar importes ya redondeados visualmente.

## 12. Validaciones
- Cantidad comprada > 0.
- Precio de compra >= 0.
- Cantidad utilizada > 0.
- Unidades producidas > 0.
- Costos adicionales >= 0.
- Precio de venta >= 0.
- Una cantidad utilizada debe ser compatible con la dimensión del ingrediente.
- Si falta un precio o cantidad válida, marcar el costo de ese ingrediente como incompleto y no mostrar un total engañoso.
- No aceptar valores `NaN`, infinitos o negativos donde no correspondan.

## 13. Ejemplo integral de prueba
Ingredientes:
- Azúcar: compra 1.000 g por Bs 10; uso 200 g → Bs 2.
- Harina: compra 1.000 g por Bs 12; uso 150 g → Bs 1,80.
- Chocolate: compra 500 g por Bs 35; uso 200 g → Bs 14.
- Mantequilla: compra 200 g por Bs 18; uso 100 g → Bs 9.

Total ingredientes = Bs 26,80.
Costo adicional de envases para toda la preparación = Bs 6.
Costo total producción = Bs 32,80.
Unidades producidas = 12.
Costo por unidad = Bs 32,80 / 12 = Bs 2,733333...
Precio de venta por unidad = Bs 5.
Ganancia por unidad = Bs 2,266666...
Ganancia por producción = Bs 27,20.
Margen = (2,266666... / 5) × 100 = 45,3333...%.

Los importes se muestran a 2 decimales: costo por unidad Bs 2,73; ganancia por unidad Bs 2,27; margen 45,33%.
