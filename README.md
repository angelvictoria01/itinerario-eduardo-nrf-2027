# Itinerario Eduardo Morales Franco · NRF 2027

Página estática (HTML/CSS/JS, sin build) con el itinerario de Eduardo al NRF 2027
en New York, marca VSAFE/Venteks, y notas/pendientes guardados en Supabase.
Se publica en Vercel con dominio propio. Sin costos ni precios en la página.

## Estructura

- `index.html`, `styles.css`, `app.js` — la página
- `assets.js` — imágenes embebidas en base64 (fotos, logos, QR de registro)
- `api/config.js` — función serverless de Vercel que entrega al navegador
  `SUPABASE_URL` y `SUPABASE_ANON_KEY` desde las variables de entorno
- `supabase/schema.sql` — tabla `notes` con Row Level Security
- `vercel.json` — configuración de Vercel

Sin variables de entorno, la página funciona igual y guarda las notas en el
dispositivo (localStorage). Con Supabase configurado, las guarda en línea.

## Publicar: 3 pasos

### 1. Supabase (base de datos de notas)

1. Entra a supabase.com → **New project** (o usa un proyecto existente).
2. En el proyecto: **SQL Editor → New query**, pega todo el contenido de
   `supabase/schema.sql` y da **Run**. Crea la tabla `notes` con RLS.
3. Ve a **Project Settings → API** y copia:
   - **Project URL** (ej. `https://xxxx.supabase.co`)
   - **anon public** key (la pública; nunca la `service_role`)

### 2. Vercel (publicar la página)

1. Entra a vercel.com → **Add New → Project** → importa este repositorio de GitHub.
2. Framework Preset: **Other**. Sin build command ni output directory (es estático).
3. Antes de dar Deploy, en **Environment Variables** agrega:
   - `SUPABASE_URL` = la Project URL de Supabase
   - `SUPABASE_ANON_KEY` = la anon public key
4. **Deploy**. Vercel te da una URL tipo `itinerario-eduardo-nrf-2027.vercel.app`.
   Cada cambio que se suba al repo se publica solo.

### 3. Dominio propio (opcional)

En Vercel: proyecto → **Settings → Domains → Add**, escribe el dominio o
subdominio que quieras (ej. `itinerario.venteks.com`) y crea en tu DNS el
registro que Vercel te indique (CNAME a `cname.vercel-dns.com`). Al validar,
esa es la liga que le mandas a Eduardo por correo o WhatsApp.

## Notas de seguridad

- La anon key es pública por diseño; el acceso lo limita RLS a la tabla `notes`.
- Nunca subas al repo la `service_role` key ni valores reales en `.env`
  (ver `.env.example`).
- Quien tenga la liga puede ver el itinerario y agregar notas: compártela
  solo con Eduardo.
