// Entrega al navegador la configuración pública de Supabase desde las
// variables de entorno de Vercel. La anon key es pública por diseño:
// el acceso real lo controla Row Level Security en Supabase (ver supabase/schema.sql).
// Nunca pongas aquí la service_role key.
module.exports = function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json({
    supabaseUrl: process.env.SUPABASE_URL || '',
    supabaseAnonKey: process.env.SUPABASE_ANON_KEY || ''
  });
};
