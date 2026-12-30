# Modelo de datos — DulceCostos

Mantener un modelo pequeño. Los nombres de campos pueden adaptarse durante la implementación, pero debe conservarse el significado.

## Ingredient
- `id`: identificador único.
- `name`: nombre.
- `purchaseQuantity`: cantidad comprada en la unidad seleccionada.
- `purchaseUnit`: `kg` | `g` | `l` | `ml` | `unit`.
- `purchasePrice`: precio total pagado en Bs.
- `createdAt`: fecha de creación.
- `updatedAt`: fecha de modificación.

## Recipe
- `id`: identificador único.
- `name`: nombre de receta.
- `yieldQuantity`: número de unidades que produce la preparación.
- `salePricePerUnit`: precio de venta por unidad o null.
- `ingredients`: lista de RecipeIngredient.
- `additionalCosts`: lista de AdditionalCost.
- `createdAt`: fecha de creación.
- `updatedAt`: fecha de modificación.

## RecipeIngredient
- `id`: identificador de la línea dentro de la receta.
- `ingredientId`: referencia al ingrediente guardado o null si se conserva como ingrediente propio de la receta.
- `name`: nombre mostrado del ingrediente. Mantenerlo como respaldo para que la receta no se rompa si se elimina el ingrediente del catálogo.
- `usedQuantity`: cantidad utilizada.
- `usedUnit`: `kg` | `g` | `l` | `ml` | `unit`.
- `purchaseQuantitySnapshot`: cantidad comprada usada para el cálculo si la línea es independiente o necesita conservar una referencia.
- `purchaseUnitSnapshot`: unidad de compra.
- `purchasePriceSnapshot`: precio de compra.

Regla de referencia:
- Al seleccionar un ingrediente guardado, la receta debe usar los datos actuales del ingrediente para estimar el costo actual.
- Al crear un ingrediente desde una receta, guardarlo en el catálogo y enlazarlo.
- Si un ingrediente del catálogo se elimina, conservar en la receta el nombre y los últimos datos de compra como copia independiente para que no se pierda el cálculo. Avisar antes de eliminar que se desvinculará de recetas existentes.

## AdditionalCost
- `id`: identificador único dentro de la receta.
- `description`: descripción (ej. Envases).
- `amount`: importe total en Bs para toda la preparación.

## Persistencia
- **Modo nube (Supabase configurado):** cada usuario autenticado guarda sus datos en Supabase. Las tablas `ingredients`, `recipes`, `purchases` y `productions` tienen las columnas `user_id` (uuid), `id` (text), `sort_order` (integer), `data` (jsonb con el objeto completo) y `updated_at`. La clave primaria es `(user_id, id)` y RLS limita cada fila a `auth.uid() = user_id` y a que el correo de la sesión siga en la tabla `allowed_emails` (lista blanca administrada solo desde el dashboard). Un trigger sobre `auth.users` bloquea el registro de correos no autorizados. La app sincroniza solo los cambios (altas, ediciones, orden y bajas) y exige sesión; cada correo autorizado tiene datos independientes.
- **Modo local (sin variables de Supabase):** `localStorage` con la clave versionada `dulcecostos-data-v1`, como respaldo y para desarrollo sin nube.
- La interfaz de usuario, la validación y los cálculos usan siempre los mismos tipos (`Ingredient`, `Recipe`, `Purchase`, `ProductionRecord`), independientemente del modo.
- Al iniciar sesión por primera vez con la nube vacía, se ofrece subir los datos locales existentes. La clave local solo se elimina cuando la subida termina correctamente.

Al cargar:
- Validar y normalizar los datos.
- Manejar datos corruptos sin bloquear toda la aplicación.
- No sobrescribir datos existentes silenciosamente.

## Respaldo JSON
Exportar un objeto con:
- `app`: `DulceCostos`.
- `schemaVersion`: `1`.
- `exportedAt`: fecha ISO.
- `ingredients`: array.
- `recipes`: array.
- `purchases`: array (opcional en respaldos antiguos).
- `productions`: array (opcional en respaldos antiguos).

La importación debe comprobar `app`, `schemaVersion` y la estructura de arrays antes de reemplazar los datos. En modo nube, importar un respaldo reemplaza los datos de la cuenta y se sincroniza igualmente.
