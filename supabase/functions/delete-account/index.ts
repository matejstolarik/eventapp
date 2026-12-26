// Task 106 (docs/design.md 7d.7): deletes the account of the caller, and only that one.
// The user id comes from the verified login, never from the request. Rows in the account
// tables go with the user (on delete cascade, task 104).
// Deploy: npx supabase functions deploy delete-account --use-api
// The server key is given to functions by Supabase; it is not stored anywhere else.

// Only our app and the local dev server (task 112). Other sites get no Allow-Origin.
// Old address (github.io) stays until the clean-up in docs/status.md (task 114).
const ORIGINS = ['https://app.fuzzer.cz', 'https://matejstolarik.github.io', 'http://localhost:5173']
const COMMON = {
  'Vary': 'Origin',
  'Access-Control-Allow-Headers': 'authorization, apikey, x-client-info, content-type, x-retry-count',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get('Origin') ?? ''
  const cors = ORIGINS.includes(origin) ? { ...COMMON, 'Access-Control-Allow-Origin': origin } : COMMON
  const reply = (status: number, body: unknown) => Response.json(body, { status, headers: cors })
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors })
  if (req.method !== 'POST') return reply(405, { error: 'method_not_allowed' })
  try {
    const authorization = req.headers.get('Authorization') ?? ''
    // The platform check (verify_jwt) also lets API keys through, so the login is checked here
    if (!/^Bearer [\w-]+\.[\w-]+\.[\w-]+$/.test(authorization)) return reply(401, { error: 'not_logged_in' })

    const url = Deno.env.get('SUPABASE_URL')!
    const secret: string = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS')!).default

    // Auth verifies the signature and that the user still exists
    const me = await fetch(`${url}/auth/v1/user`, { headers: { apikey: secret, Authorization: authorization } })
    const user = await me.json().catch(() => null)
    if (!me.ok) {
      // A repeated request after a lost answer: the account is already gone
      if (user?.error_code === 'user_not_found' || user?.code === 'user_not_found') return reply(200, { deleted: true })
      return me.status >= 500 ? reply(502, { error: 'auth_unavailable' }) : reply(401, { error: 'not_logged_in' })
    }
    if (typeof user?.id !== 'string') return reply(502, { error: 'auth_unavailable' })

    const del = await fetch(`${url}/auth/v1/admin/users/${user.id}`, { method: 'DELETE', headers: { apikey: secret } })
    await del.body?.cancel()
    if (!del.ok && del.status !== 404) {
      console.error('delete failed', del.status)
      return reply(500, { error: 'delete_failed' })
    }
    return reply(200, { deleted: true })
  } catch (e) {
    console.error('unexpected', e instanceof Error ? e.message : 'error')
    return reply(500, { error: 'unexpected' })
  }
})
