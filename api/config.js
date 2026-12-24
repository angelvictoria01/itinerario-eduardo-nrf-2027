function isPublicKey(key) {
  if (key.startsWith('sb_publishable_')) return true;
  try {
    const segments = key.split('.');
    return segments.length === 3 &&
      JSON.parse(Buffer.from(segments[1], 'base64url').toString('utf8')).role === 'anon';
  } catch {
    return false;
  }
}

function json(body, status = 200) {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
}

export function GET() {
  const supabaseUrl = (process.env.SUPABASE_URL ?? '').trim();
  const supabaseAnonKey = (process.env.SUPABASE_ANON_KEY ?? '').trim();
  if (!supabaseUrl && !supabaseAnonKey) return json({ configured: false });

  try {
    const url = new URL(supabaseUrl);
    if (url.protocol !== 'https:' || url.href !== url.origin + '/' || !isPublicKey(supabaseAnonKey)) {
      return json({ error: 'Configuración de notas no válida.' }, 503);
    }
    return json({ configured: true, supabaseUrl: url.origin, supabaseAnonKey });
  } catch {
    return json({ error: 'Configuración de notas no válida.' }, 503);
  }
}
