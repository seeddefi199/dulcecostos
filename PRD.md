# PRD — DulceCostos

## 1. Resumen
DulceCostos es una calculadora de costos y rentabilidad para pequeños emprendimientos de repostería. Ayuda a calcular cuánto cuesta una receta a partir del precio y la presentación en que se compran los ingredientes.

Ejemplo: la emprendedora compra 1 kg de azúcar por Bs 10, pero utiliza 200 g. La aplicación calcula que el azúcar utilizado en esa receta cuesta Bs 2.

## 2. Usuario principal
Una emprendedora que prepara brownies, brigadeiros, galletas, tartas y otros postres. Usa principalmente su celular y no necesariamente tiene conocimientos técnicos o contables.

## 3. Objetivo principal
Que pueda crear o editar una receta y conocer en pocos minutos:
- Cuánto cuesta cada ingrediente utilizado.
- Cuánto cuesta producir toda la receta.
- Cuánto cuesta cada unidad producida.
- Cuánto gana al venderla a determinado precio.
- Qué precio necesita para alcanzar un margen deseado.

## 4. Alcance de la primera versión

### 4.1 Inicio
Mostrar accesos claros a:
- Mis recetas.
- Mis ingredientes.
- Respaldo de datos.

Mostrar una lista simple de recetas guardadas y un botón visible para crear receta.

### 4.2 Ingredientes
Cada ingrediente contiene:
- Nombre.
- Cantidad comprada.
- Unidad de compra.
- Precio total pagado en Bs.

Unidades admitidas:
- Masa: kg y g.
- Volumen: L y ml.
- Conteo: unidad (u).

La aplicación calcula el costo por unidad base:
- kg se convierte a g.
- L se convierte a ml.
- u se mantiene como u.

Acciones:
- Crear, editar, buscar y eliminar ingredientes.
- Seleccionar ingredientes guardados desde una receta.
- Crear un ingrediente nuevo directamente desde el formulario de receta y guardarlo en el listado general.

No se necesita stock ni seguimiento de existencias.

### 4.3 Recetas
Cada receta contiene:
- Nombre (obligatorio).
- Lista de ingredientes.
- Cantidad utilizada por ingrediente.
- Cantidad de unidades finales que produce la receta (obligatorio y mayor que cero).
- Costos adicionales opcionales.
- Precio de venta por unidad (opcional hasta que la usuaria quiera calcular rentabilidad).

Para cada ingrediente de receta:
- Seleccionar un ingrediente guardado o crear uno nuevo.
- Introducir la cantidad utilizada y su unidad compatible.
- Ver el costo calculado de esa cantidad.
- Editar o quitar el ingrediente de esa receta.

Un ingrediente puede usarse en varias recetas. Quitar un ingrediente de una receta no lo elimina del catálogo.

### 4.4 Costos adicionales por receta
La usuaria puede añadir cero o más costos adicionales específicos de esa receta, por ejemplo:
- Envases.
- Bolsas o etiquetas.
- Decoración.
- Gas o electricidad.
- Mano de obra.
- Otros.

Cada costo adicional tendrá:
- Descripción.
- Importe total en Bs correspondiente a toda la preparación.

Los costos adicionales son opcionales. Se suman al costo de ingredientes para obtener el costo total de producción. No crear un catálogo global de gastos ni prorrateos complejos en esta versión.

### 4.5 Resultados y rentabilidad
Mostrar:
- Costo de cada ingrediente.
- Total de ingredientes.
- Total de costos adicionales.
- Costo total de producción.
- Unidades producidas.
- Costo por unidad.
- Precio de venta por unidad (editable).
- Ganancia estimada por unidad.
- Ganancia estimada por toda la producción.
- Margen de ganancia porcentual.
- Precio sugerido según margen objetivo.

El margen objetivo debe poder introducirse como porcentaje. Validar que sea mayor o igual a 0% y menor que 100%.

Distinguir claramente:
- **Ganancia por unidad** = precio de venta por unidad − costo por unidad.
- **Margen** = ganancia por unidad / precio de venta por unidad × 100.
- **Markup/recargo** no es lo mismo que margen. No es necesario incluir un selector de markup en la primera versión.

Si no se introduce precio de venta, mostrar costos y dejar los indicadores de ganancia como pendientes, sin inventar un precio.

Si el precio de venta es menor que el costo por unidad, mostrar una advertencia de pérdida.

## 5. Experiencia y comportamiento
- Interfaz en español.
- Diseño mobile-first y usable desde celular.
- Formularios cortos y botones cómodos para tocar.
- Resultados visibles sin navegar por pantallas innecesarias.
- Actualización automática de cálculos al cambiar valores.
- Confirmación antes de eliminar.
- Mensajes claros ante campos vacíos, valores inválidos o unidades incompatibles.
- Guardado local automático.

## 6. Persistencia y respaldo
- Guardar datos localmente en el navegador/dispositivo.
- Los datos deben seguir disponibles al cerrar y volver a abrir la aplicación en el mismo navegador.
- Incluir exportación de todos los ingredientes y recetas a un archivo JSON.
- Incluir importación desde un archivo JSON válido, con confirmación antes de reemplazar datos existentes.
- Validar la estructura del respaldo antes de importarlo.
- Informar que los datos locales no se sincronizan entre dispositivos y que borrar datos del navegador puede eliminarlos.
- La PWA debe poder abrirse tras instalarse y disponer de sus recursos esenciales sin conexión, una vez cargada/instalada.

## 7. Fuera de alcance
No implementar:
- Registro de ventas o clientes.
- Control de inventario/stock.
- Facturación o impuestos.
- Gestión de proveedores.
- Cuentas, inicio de sesión o sincronización en la nube.
- Multiusuario.
- IA dentro de la aplicación.
- Gráficos o reportes avanzados.
- Contabilidad completa.

## 8. Criterios de aceptación
La primera versión se considera funcional cuando:
1. Se puede crear, editar y borrar un ingrediente.
2. Se puede crear una receta con ingredientes guardados y nuevos.
3. Se calcula correctamente el costo proporcional de compra frente a cantidad usada.
4. Se pueden añadir y quitar ingredientes sin afectar el catálogo global.
5. Se pueden añadir costos adicionales opcionales por receta.
6. Se calcula el costo total y el costo por unidad.
7. Se calcula ganancia y margen cuando hay precio de venta.
8. Los cambios recalculan los resultados correctamente.
9. Los datos persisten al cerrar y abrir la aplicación.
10. Se puede exportar e importar un respaldo.
11. La aplicación es usable en un celular.
