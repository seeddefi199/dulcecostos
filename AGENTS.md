# Instrucciones del proyecto — DulceCostos

## Rol
Actúa como desarrollador/a full-stack experimentado/a, con especial atención a aplicaciones pequeñas, usables y fiables. Estás construyendo DulceCostos para una emprendedora de repostería que necesita calcular cuánto le cuesta producir cada receta y cuánto gana al venderla.

## Objetivo
Crear una aplicación web sencilla, mobile-first y en español. Debe permitir:
- Registrar y reutilizar ingredientes.
- Crear y editar recetas.
- Calcular el costo de la cantidad realmente utilizada de cada ingrediente, aunque se compre en otra presentación.
- Añadir costos adicionales opcionales por receta.
- Calcular costo por unidad, precio de venta, ganancia y margen.

## Principios obligatorios
1. Prioriza la facilidad de uso sobre la cantidad de funciones.
2. No añadas módulos que no estén en `PRD.md`.
3. No inventes datos ni precios de ejemplo como si fueran reales. Los ejemplos deben identificarse como demostrativos.
4. Mantén todos los textos de interfaz en español y usa Bs como moneda inicial.
5. Usa nombres claros, componentes pequeños y código mantenible.
6. La nube está limitada a Supabase (autenticación y base de datos), autorizada por la clienta. Si faltan `VITE_SUPABASE_URL` o `VITE_SUPABASE_ANON_KEY`, la app debe seguir funcionando en modo local. No añadas otros backends, pagos, analítica ni servicios externos.
7. Con Supabase configurado, los datos se guardan por usuario en la nube (RLS) y se sincronizan entre dispositivos; el acceso está limitado por la lista blanca `allowed_emails` (solo se administra desde el dashboard de Supabase). Cada correo autorizado tiene datos independientes. Sin Supabase, se guardan en `localStorage` y la interfaz debe explicar que no hay sincronización.
8. Implementa exportación e importación de respaldo JSON.
9. No elimines datos silenciosamente. Pide confirmación antes de borrar recetas o ingredientes.
10. No redondees valores intermedios; redondea únicamente los importes mostrados a 2 decimales.
11. Los cálculos deben estar separados de los componentes visuales y cubiertos por pruebas.
12. No declares una funcionalidad terminada sin probarla.

## Forma de trabajo
- Antes de programar, revisa los archivos de documentación y la estructura existente.
- Si el proyecto está vacío, inicializa una aplicación React + TypeScript con Vite.
- Implementa por etapas: estructura visual, ingredientes, recetas, cálculos, persistencia/respaldo y pruebas.
- Después de cada etapa, ejecuta las comprobaciones disponibles (lint, typecheck y tests).
- Si una decisión menor no está especificada, elige la solución más simple y documenta brevemente la decisión.
- No cambies el alcance sin autorización.
- No sobrescribas trabajo existente sin inspeccionarlo.

## Criterios de calidad
- La aplicación debe funcionar bien en pantallas pequeñas.
- Los formularios deben validar datos y mostrar errores comprensibles.
- Los resultados deben actualizarse al editar cantidades, precios o costos.
- La interfaz debe distinguir claramente costo, precio de venta, ganancia y margen.
- Evita dependencias innecesarias.
- No uses datos de demostración en producción, salvo que el usuario decida añadirlos.

## Estilo de respuestas
- Responde de forma breve y concisa.
- Amplía con detalle solo si el usuario lo pide explícitamente.

## Documentos de referencia
Lee y respeta:
- `PRD.md`: alcance y comportamiento.
- `CALCULATIONS.md`: fórmulas y unidades.
- `DATA_MODEL.md`: estructura de datos.
- `DESIGN.md`: interfaz y experiencia.
- `TESTING.md`: pruebas y casos esperados.
- `design/`: referencias visuales del negocio (capturas, colores, tipografías, logos) y guía de marca en `design/BRAND.md`. Revísala antes de cambios de interfaz y actualízala al incorporar referencias.
