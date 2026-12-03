import { createClient } from 'npm:@supabase/supabase-js@2.120.0';
import { corsHeaders } from 'npm:@supabase/supabase-js@2.120.0/cors';

const headers = { ...corsHeaders, 'Access-Control-Allow-Methods': 'POST, OPTIONS' };

Deno.serve(async (request: Request) => {
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers });
  }
  if (request.method !== 'POST') {
    return Response.json({ error: 'Method not allowed' }, { status: 405, headers });
  }

  const authorization = request.headers.get('Authorization');
  const match = authorization?.match(/^Bearer\s+(\S+)$/i);
  if (!match) {
    return Response.json({ error: 'Unauthorized' }, { status: 401, headers });
  }

  try {
    const url = Deno.env.get('SUPABASE_URL');
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!url || !serviceKey) throw new Error('Missing server configuration');

    const admin = createClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    // Kontrollime kasutajat Auth serveris; kliendilt ei võeta kustutatava konto ID-d.
    const {
      data: { user },
      error: authError,
    } = await admin.auth.getUser(match[1]);
    if (authError || !user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401, headers });
    }

    // Storage'i fail tuleb eemaldada enne Auth kontot, muidu takistab omandisuhe kustutamist.
    const { error: storageError } = await admin.storage
      .from('avatars')
      .remove([`${user.id}/avatar.jpg`]);
    if (storageError) throw storageError;

    // Profiilirea kustutab andmebaasi ON DELETE CASCADE.
    const { error } = await admin.auth.admin.deleteUser(user.id, false);
    if (error) throw error;
    return Response.json({ deleted: true }, { headers });
  } catch {
    return Response.json({ error: 'Account deletion failed' }, { status: 500, headers });
  }
});
