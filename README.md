# DulceCostos — por Sweet Factory

Aplicación web mobile-first (PWA) para calcular costos y rentabilidad de recetas de repostería. Interfaz en español, moneda Bs, respaldo JSON y sincronización opcional con Supabase (autenticación por correo y datos por usuario).

## Cómo ejecutar

Requisitos: Node.js 20+ y pnpm (o npm).

```bash
pnpm install       # instalar dependencias
pnpm dev           # servidor de desarrollo
pnpm build         # comprobar tipos y compilar a dist/
pnpm preview       # servir la compilación de producción
pnpm test          # pruebas unitarias y de interacción (Vitest)
pnpm lint          # revisión de ESLint
```

También funciona con `npm run <script>`.

## Conexión con Supabase

La app usa Supabase cuando existen las variables `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` (archivo `.env.local` en desarrollo; `.env.production` se incluye para las compilaciones). Sin ellas funciona en modo local con `localStorage`.

1. Ejecuta en el SQL Editor de Supabase, en orden, las migraciones de `supabase/migrations/`:
   - `20261229000000_dulcecostos.sql`: tablas `ingredients`, `recipes`, `purchases` y `productions` con RLS (cada usuario solo accede a sus propias filas).
   - `20261230000000_allowed_emails.sql`: lista blanca de correos (`allowed_emails`), bloqueo de registro para correos no autorizados y RLS que exige que el correo siga autorizado.
2. En Supabase → Authentication → URL Configuration, define el **Site URL** y añade a **Redirect URLs** las direcciones desde donde se abre la app (por ejemplo `https://dulcecostos.vercel.app/` y `http://localhost:5173/`). Así funcionan los correos de confirmación.
3. Autoriza tu correo en **Table Editor → allowed_emails** (la migración ya incluye `seeddefi199@gmail.com`). Luego crea tu cuenta desde la pantalla de inicio de la app o desde Authentication → Users → Add user (marcando *Auto Confirm User*).
4. Al iniciar sesión por primera vez, la app ofrece subir los datos que ya tuvieras guardados en ese navegador.

La publishable/anon key es pública por diseño; la seguridad depende de las políticas RLS. Nunca configures la `service_role` en el front.

### Lista blanca de correos (control de acceso)

Solo los correos presentes en `allowed_emails` pueden usar la app. Cada correo autorizado tiene su propio catálogo independiente (no ve los datos de los demás).

- **Dar acceso:** Supabase → **Table Editor → allowed_emails → Insert row**. Escribe el correo (se guarda en minúsculas) y una nota opcional. La persona entra a la app, pulsa **Crea tu cuenta** con ese correo, confirma el enlace del correo y ya puede entrar.
- **Quitar acceso:** borra la fila del correo en `allowed_emails`. La persona pierde acceso de inmediato, aunque tenga la sesión abierta (verá el aviso «Tu correo no está autorizado»). Sus datos quedan guardados por si se vuelve a autorizar.
- **Administrar la lista:** solo se puede hacer desde el dashboard de Supabase o con `service_role`; la tabla no es accesible desde la app ni con la anon key.
- **Crear cuentas desde el dashboard:** el correo debe estar primero en `allowed_emails`; el trigger también bloquea altas hechas con la API de administración si el correo no está autorizado.
- **Antes de ejecutar la migración:** si ya existen cuentas de otras personas, quedarán bloqueadas hasta que agregues su correo a la lista.

## Publicación

- **Vercel:** https://dulcecostos.vercel.app/ (conectado al repositorio; las variables de Supabase están en `.env.production`).
- **GitHub Pages (versión anterior sin nube):** https://seeddefi199.github.io/dulcecostos/
- **Código:** https://github.com/seeddefi199/dulcecostos (rama `main`).

## Estructura del código

- `src/lib/`: unidades, cálculos puros, existencias (compras y consumos), formato, validación, respaldo y almacenamiento. `supabase.ts`, `cloud.ts` y `authErrors.ts` concentran la conexión con la nube.
- `src/state/`: estado global. `AppStore.tsx` persiste en `localStorage` (modo local) o sincroniza cambios con Supabase (modo nube); `CloudRoot.tsx` gestiona sesión, carga inicial y migración de datos locales.
- `src/pages/`: Inicio, Ingredientes, Recetas, editor de receta, Compras y existencias, Respaldo y sesión (`LoginPage`).
- `src/components/`: layout, modales, formularios reutilizables y panel de resultados.
- `public/`: logo e iconos PWA generados desde `design/logos/logo negocio.jpg`.
- `design/`: referencias visuales y guía de marca (`design/BRAND.md`).

## Documentación

Esta carpeta contiene los requisitos y las instrucciones para desarrollar DulceCostos.

## Archivos
- `AGENTS.md`: instrucciones permanentes para el agente.
- `PRD.md`: requisitos del producto y alcance.
- `CALCULATIONS.md`: fórmulas y conversiones.
- `DATA_MODEL.md`: estructura de datos.
- `DESIGN.md`: experiencia e interfaz.
- `TESTING.md`: casos de prueba.
- `IMPLEMENTATION_PLAN.md`: etapas de desarrollo.

## Cómo empezar
1. Copia todos estos archivos en la raíz del proyecto.
2. Abre esa carpeta con OpenCode.
3. Envía la instrucción inicial incluida al final de `IMPLEMENTATION_PLAN.md`.
4. Revisa la primera etapa antes de pedir que continúe.

## Alcance técnico
React + TypeScript + Vite + Tailwind CSS y PWA. Funciona en modo local (localStorage) y, cuando hay variables de Supabase, con cuentas y sincronización en la nube por usuario.

## Nota importante
La aplicación calcula costos estimados a partir de los datos que introduce la usuaria. No reemplaza un sistema contable ni incluye impuestos, mermas o costos no registrados. La precisión de los resultados depende de que los precios, cantidades y unidades estén correctamente introducidos.
