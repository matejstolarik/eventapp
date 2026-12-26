// Task 109: security probes against OUR Supabase project only.
// Two test accounts from the admin API (audit109-*@example.com), no e-mail is sent,
// both are deleted at the end. Keys only from the environment, never printed:
//   SB_URL, SB_PUB (publishable), SB_SECRET (server key, in memory of the command).
// Prints observations (PROBE | result), it does not judge them.
const { SB_URL: URL_, SB_PUB: PUB, SB_SECRET: SECRET } = process.env
if (!URL_ || !PUB || !SECRET) { console.error('SB_URL, SB_PUB, SB_SECRET needed'); process.exit(2) }

const out = (name, r) => console.log(`${name} | ${typeof r === 'string' ? r : JSON.stringify(r)}`)
async function http(path, { method = 'GET', token, key = PUB, body, headers = {}, base = URL_ } = {}) {
  const r = await fetch(base + path, {
    method, redirect: 'manual',
    headers: { apikey: key, ...(token ? { Authorization: `Bearer ${token}` } : {}), 'Content-Type': 'application/json', ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const text = await r.text()
  let json = null
  try { json = JSON.parse(text) } catch { /* not JSON */ }
  return { s: r.status, json, text, h: r.headers }
}
const admin = (p, method = 'GET', body) => http(`/auth/v1/admin/${p}`, { method, key: SECRET, body })
const brief = r => `${r.s} ${r.json?.error_code ?? r.json?.code ?? (Array.isArray(r.json) ? `rows=${r.json.length}` : '')}`.trim()

const created = []
async function make(tag, extra = { email_confirm: true }) {
  const email = `audit109-${tag}-${Date.now()}@example.com`
  const u = await admin('users', 'POST', { email, ...extra })
  if (!u.json?.id) throw new Error(`create ${tag}: ${u.s}`)
  created.push(u.json.id)
  return { id: u.json.id, email }
}
async function codeOf(email) {
  const l = await admin('generate_link', 'POST', { type: 'magiclink', email })
  return { otp: l.json?.email_otp, type: l.json?.verification_type }
}
async function login(u) {
  const { otp } = await codeOf(u.email)
  const r = await http('/auth/v1/verify', { method: 'POST', body: { type: 'email', email: u.email, token: otp } })
  return { ...u, token: r.json?.access_token, refresh: r.json?.refresh_token, status: r.s }
}

const TABLES = ['favorite_venues', 'saved_events', 'user_settings', 'consents', 'push_subscriptions', 'notifications_sent']
const rest = (t, o = {}) => http(`/rest/v1/${t}`, o)
const ret = { Prefer: 'return=representation' }

async function rls(a, b) {
  const seed = {
    favorite_venues: { venue_id: 'roxy' },
    saved_events: { event_id: 'audit-109', event_date: '2027-01-15', venue_id: 'roxy', title: 'Audit' },
    user_settings: { language: 'sk' },
    consents: { kind: 'terms', version: '2026-12' },
    push_subscriptions: { platform: 'web', endpoint: 'https://push.invalid/109', p256dh: 'x', auth: 'y' },
  }
  for (const [t, row] of Object.entries(seed)) {
    out(`seed B ${t}`, brief(await rest(t, { method: 'POST', token: b.token, body: { user_id: b.id, ...row } })))
    out(`A inserts as B ${t}`, brief(await rest(t, { method: 'POST', token: a.token, body: { user_id: b.id, ...row, ...(t === 'favorite_venues' ? { venue_id: 'x' } : {}) } })))
    out(`A upserts over B ${t}`, brief(await rest(t, { method: 'POST', token: a.token, headers: { Prefer: 'resolution=merge-duplicates,return=representation' }, body: { user_id: b.id, ...row } })))
    out(`A deletes B ${t}`, brief(await rest(`${t}?user_id=eq.${b.id}`, { method: 'DELETE', token: a.token, headers: ret })))
    out(`A patches B ${t}`, brief(await rest(`${t}?user_id=eq.${b.id}`, { method: 'PATCH', token: a.token, headers: ret, body: { user_id: a.id } })))
  }
  for (const t of TABLES) {
    out(`A reads all ${t}`, brief(await rest(`${t}?select=*`, { token: a.token })))
    out(`B still has ${t}`, brief(await rest(`${t}?select=*`, { token: b.token })))
    out(`anon reads ${t}`, brief(await rest(`${t}?select=*`)))
    out(`anon inserts ${t}`, brief(await rest(t, { method: 'POST', body: { user_id: b.id } })))
  }
  await rest('saved_events', { method: 'POST', token: a.token, body: { user_id: a.id, ...seed.saved_events } })
  out('A moves own saved_event to B', brief(await rest(`saved_events?user_id=eq.${a.id}`, { method: 'PATCH', token: a.token, headers: ret, body: { user_id: b.id } })))
  out('A writes notifications_sent', brief(await rest('notifications_sent', { method: 'POST', token: a.token, body: { user_id: a.id, kind: 'x' } })))
  out('join to auth.users', brief(await rest('saved_events?select=*,users(*)', { token: a.token })))
  out('schema auth via header', brief(await rest('users?select=*', { token: a.token, headers: { 'Accept-Profile': 'auth' } })))
  out('A consent with future date and free version', brief(await rest('consents', { method: 'POST', token: a.token, body: { user_id: a.id, kind: 'privacy', version: 'nonsense', accepted_at: '2099-01-01T00:00:00Z' } })))
  out('A last_active_at in 2099', brief(await rest('user_settings', { method: 'POST', token: a.token, body: { user_id: a.id, last_active_at: '2099-01-01T00:00:00Z' } })))
  out('A 1 MB title', brief(await rest('saved_events', { method: 'POST', token: a.token, body: { user_id: a.id, ...seed.saved_events, event_id: 'big', title: 'x'.repeat(1_000_000) } })))
  out('A 3000 favourites in one request', brief(await rest('favorite_venues', { method: 'POST', token: a.token, body: Array.from({ length: 3000 }, (_, i) => ({ user_id: a.id, venue_id: `v${i}` })) })))
  out('rpc health_check anon / logged in', `${brief(await rest('rpc/health_check', { method: 'POST', body: {} }))} / ${brief(await rest('rpc/health_check', { method: 'POST', token: a.token, body: {} }))}`)
  for (const f of ['strip_identity_profile', 'strip_user_profile', 'set_updated_at']) out(`rpc ${f}`, brief(await rest(`rpc/${f}`, { method: 'POST', token: a.token, body: {} })))
  out('OpenAPI root anon', brief(await rest('')))
  const gql = await http('/graphql/v1', { method: 'POST', token: a.token, body: { query: '{__schema{queryType{name}}}' } })
  out('graphql', `${gql.s} ${gql.text.slice(0, 120)}`)
  out('storage buckets', brief(await http('/storage/v1/bucket', { token: a.token })))
}

async function auth(a) {
  const st = await http('/auth/v1/settings')
  out('settings', { external: Object.entries(st.json?.external ?? {}).filter(([, v]) => v).map(([k]) => k), disable_signup: st.json?.disable_signup, mailer_autoconfirm: st.json?.mailer_autoconfirm })
  for (const to of ['https://evil.example/', 'https://matejstolarik.github.io/other/', 'https://matejstolarik.github.io/eventapp/x?y=1',
    'https://matejstolarik.github.io/eventapp/../other/', 'https://matejstolarik.github.io.evil.example/eventapp/', 'http://localhost:5173/x', 'javascript:alert(1)']) {
    const r = await http(`/auth/v1/verify?token=bad&type=magiclink&redirect_to=${encodeURIComponent(to)}`)
    out(`redirect_to ${to}`, `${r.s} ${(r.h.get('location') ?? '').split(/[?#]/)[0]}`)
  }
  out('admin API with publishable key', brief(await http('/auth/v1/admin/users')))
  out('admin API with user token', brief(await http('/auth/v1/admin/users', { token: a.token })))
  out('anonymous sign-in', brief(await http('/auth/v1/signup', { method: 'POST', body: {} })))

  // A password although the app has none
  const pw = `Aud1t-${crypto.randomUUID()}`
  out('logged-in user sets a password', brief(await http('/auth/v1/user', { method: 'PUT', token: a.token, body: { password: pw } })))
  out('login with that password', brief(await http('/auth/v1/token?grant_type=password', { method: 'POST', body: { email: a.email, password: pw } })))

  // Account prepared by an attacker (unconfirmed, with a password), then the owner logs in with a code
  const v = await make('victim', { email_confirm: false, password: pw })
  out('prepared account: password before confirm', brief(await http('/auth/v1/token?grant_type=password', { method: 'POST', body: { email: v.email, password: pw } })))
  const code = await codeOf(v.email)
  const own = await http('/auth/v1/verify', { method: 'POST', body: { type: 'email', email: v.email, token: code.otp } })
  out('prepared account: owner logs in with code', `${own.s} (link type ${code.type})`)
  out('prepared account: attacker password after that', brief(await http('/auth/v1/token?grant_type=password', { method: 'POST', body: { email: v.email, password: pw } })))

  // Refresh token rotation
  const refresh = t => http('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: t } })
  const s = await login(a)
  const r1 = await refresh(s.refresh)
  const r2 = await refresh(r1.json?.refresh_token)
  await new Promise(res => setTimeout(res, 11000))
  out('refresh 1 / 2', `${r1.s} / ${r2.s}`)
  out('old refresh token after 11 s', brief(await refresh(s.refresh)))
  out('newest refresh token after the reuse', brief(await refresh(r2.json?.refresh_token)))

  // Code used twice; access token after a logout
  const s2c = await codeOf(a.email)
  const once = () => http('/auth/v1/verify', { method: 'POST', body: { type: 'email', email: a.email, token: s2c.otp } })
  const u1 = await once()
  out('same code twice', `${u1.s} / ${brief(await once())}`)
  out('logout', (await http('/auth/v1/logout?scope=local', { method: 'POST', token: u1.json?.access_token })).s)
  out('REST with the access token after logout', brief(await rest('favorite_venues?select=venue_id&limit=1', { token: u1.json?.access_token })))
  out('refresh token after logout', brief(await refresh(u1.json?.refresh_token)))
}

async function fn(b) {
  const p = '/functions/v1/delete-account'
  const o = await http(p, { method: 'OPTIONS', headers: { Origin: 'https://evil.example', 'Access-Control-Request-Method': 'POST' } })
  out('fn preflight from evil.example', `${o.s} allow-origin=${o.h.get('access-control-allow-origin')}`)
  out('fn GET', brief(await http(p, { token: b.token })))
  out('fn without login', brief(await http(p, { method: 'POST' })))
  out('fn publishable key as Bearer', brief(await http(p, { method: 'POST', token: PUB })))
  const [h, pl, sig] = b.token.split('.')
  const none = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url')
  out('fn alg=none', brief(await http(p, { method: 'POST', token: `${none}.${pl}.${sig}` })))
  const other = Buffer.from(JSON.stringify({ ...JSON.parse(Buffer.from(pl, 'base64url')), sub: created[0] })).toString('base64url')
  out('fn changed sub', brief(await http(p, { method: 'POST', token: `${h}.${other}.${sig}` })))
  out('token alg', JSON.parse(Buffer.from(h, 'base64url')).alg)
  const ten = []
  for (let i = 0; i < 10; i++) ten.push((await http(p, { method: 'POST' })).s)
  out('fn 10 requests without login', ten.join(','))
  out('fn valid call', brief(await http(p, { method: 'POST', token: b.token })))
  out('B exists after', (await admin(`users/${b.id}`)).s)
  out('REST with B token after delete', brief(await rest('saved_events?select=*', { token: b.token })))
  out('B token writes after delete', brief(await rest('favorite_venues', { method: 'POST', token: b.token, body: { user_id: b.id, venue_id: 'x' } })))
}

async function bruteForce(a) {
  const { otp } = await codeOf(a.email)
  const bad = otp === '000000' ? '111111' : '000000'
  const tryCode = (token, headers) => http('/auth/v1/verify', { method: 'POST', headers, body: { type: 'email', email: a.email, token } })
  let n = 0, r
  for (; n < 45; n++) { r = await tryCode(bad); if (r.s === 429) break }
  out('wrong codes until 429', r.s === 429 ? `429 after ${n} accepted attempts` : `no 429 in ${n}`)
  out('with a made-up X-Forwarded-For', brief(await tryCode(bad, { 'X-Forwarded-For': '203.0.113.7' })))
  out('right code while limited', brief(await tryCode(otp)))
}

try {
  const a = await login(await make('a')), b = await login(await make('b'))
  out('login A / B', `${a.status} / ${b.status}`)
  const only = process.argv[2] // rls | auth | fn | brute, default all
  const want = s => !only || only === s
  if (want('rls')) await rls(a, b)
  if (want('auth')) await auth(a)
  if (want('fn')) await fn(b)
  if (want('brute')) await bruteForce(a)
} catch (e) { console.error('ERROR', e.message); process.exitCode = 1 } finally {
  for (const id of created) await admin(`users/${id}`, 'DELETE')
  const left = await admin('users?per_page=200')
  out('audit109 accounts left', String((left.json?.users ?? []).filter(u => u.email?.startsWith('audit109-')).length))
}
