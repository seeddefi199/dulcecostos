# Plan de implementación con OpenCode

Trabajar en etapas pequeñas. No intentar generar toda la aplicación en una sola operación.

## Etapa 1 — Base
- Inspeccionar el directorio.
- Crear React + TypeScript + Vite si está vacío.
- Configurar Tailwind CSS y una solución PWA ligera.
- Crear navegación y pantallas vacías.
- Verificar que inicia y se adapta a móvil.

## Etapa 2 — Ingredientes
- Crear modelo y formularios.
- Implementar validaciones.
- Implementar conversiones de unidades.
- Guardar localmente.
- Probar alta, edición y eliminación.

## Etapa 3 — Recetas
- Crear y editar recetas.
- Seleccionar ingredientes guardados.
- Crear ingredientes directamente desde la receta.
- Añadir y quitar ingredientes.
- Implementar persistencia y referencias seguras.

## Etapa 4 — Cálculos
- Crear funciones puras para conversiones y costos.
- Calcular costo por ingrediente, total de ingredientes, adicionales y costo por unidad.
- Añadir pruebas unitarias antes de conectar los cálculos a la interfaz.

## Etapa 5 — Rentabilidad
- Añadir precio de venta.
- Calcular ganancia, margen y precio sugerido por margen objetivo.
- Mostrar advertencia cuando haya pérdida.

## Etapa 6 — Respaldo y PWA
- Exportar e importar JSON con validación.
- Configurar instalación PWA y caché de recursos.
- Mostrar aviso sobre almacenamiento local y ausencia de sincronización.

## Etapa 7 — Revisión
- Ejecutar pruebas, lint y comprobación de tipos.
- Corregir problemas de uso móvil.
- Verificar todos los criterios de aceptación del PRD.
- Entregar instrucciones simples para ejecutar y compilar el proyecto.

## Instrucción inicial sugerida para OpenCode
“Lee primero AGENTS.md y todos los documentos de requisitos. Inspecciona el proyecto y explícame brevemente el plan técnico que seguirás. No empieces implementando todas las funciones a la vez. Comienza únicamente con la Etapa 1 de IMPLEMENTATION_PLAN.md. Respeta el alcance del PRD y no agregues funcionalidades no solicitadas.”
