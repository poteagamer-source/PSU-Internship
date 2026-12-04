import { createHash, createPublicKey, verify } from 'node:crypto'
import { NextResponse } from 'next/server'
import { db } from '@/lib/store'
import { issueSession } from '@/lib/auth'
import type { Role } from '@/lib/types'

const cfg = (name: string) => name === 'psu'
  ? { issuer: process.env.PSU_OIDC_ISSUER, clientId: process.env.PSU_OIDC_CLIENT_ID, clientSecret: process.env.PSU_OIDC_CLIENT_SECRET }
  : name === 'thaid' ? { issuer: process.env.THAIID_OIDC_ISSUER, clientId: process.env.THAIID_OIDC_CLIENT_ID, clientSecret: process.env.THAIID_OIDC_CLIENT_SECRET } : null
const fail = (message: string, status = 401) => NextResponse.json({ error: message }, { status })

export async function GET(req: Request) {
  const url = new URL(req.url), providerName = url.searchParams.get('provider') ?? ''
  const provider = cfg(providerName)
  const raw = req.headers.get('cookie')?.split(';').map(x => x.trim()).find(x => x.startsWith('intern_oidc_state='))?.slice('intern_oidc_state='.length)
  const [savedProvider, state, nonce, consentAt] = decodeURIComponent(raw ?? '').split('.')
  if (!provider?.issuer || !provider.clientId || !provider.clientSecret || !raw || savedProvider !== providerName || !state || url.searchParams.get('state') !== state) return fail('การยืนยันตัวตนไม่สำเร็จ กรุณาลองใหม่')
  const code = url.searchParams.get('code')
  if (!code) return fail('ผู้ให้บริการไม่ส่งรหัสยืนยันกลับมา')
  const issuer = provider.issuer.replace(/\/$/, '')
  const discovery = await fetch(`${issuer}/.well-known/openid-configuration`, { cache: 'no-store' }).then(r => r.ok ? r.json() : null).catch(() => null)
  if (!discovery?.token_endpoint || !discovery?.jwks_uri) return fail('ตั้งค่าผู้ให้บริการยืนยันตัวตนไม่ถูกต้อง', 502)
  const redirectUri = `${url.origin}/api/auth/callback?provider=${providerName}`
  const tokenResponse = await fetch(discovery.token_endpoint, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'authorization_code', code, client_id: provider.clientId, client_secret: provider.clientSecret, redirect_uri: redirectUri }) }).catch(() => null)
  const tokens = tokenResponse?.ok ? await tokenResponse.json() : null
  if (!tokens?.id_token) return fail('ผู้ให้บริการปฏิเสธการเข้าสู่ระบบ')
  const parts = String(tokens.id_token).split('.')
  if (parts.length !== 3) return fail('ID token ไม่ถูกต้อง')
  let header: Record<string, unknown>, claims: Record<string, unknown>
  try { header = JSON.parse(Buffer.from(parts[0], 'base64url').toString()); claims = JSON.parse(Buffer.from(parts[1], 'base64url').toString()) } catch { return fail('ID token ไม่ถูกต้อง') }
  if (header.alg !== 'RS256' || typeof header.kid !== 'string') return fail('ไม่รองรับลายเซ็นจากผู้ให้บริการนี้')
  const keys = await fetch(discovery.jwks_uri, { cache: 'no-store' }).then(r => r.ok ? r.json() : null).catch(() => null)
  const jwk = keys?.keys?.find((k: Record<string, unknown>) => k.kid === header.kid && k.kty === 'RSA')
  if (!jwk) return fail('ตรวจสอบกุญแจผู้ให้บริการไม่สำเร็จ', 502)
  let valid = false
  try { valid = verify('RSA-SHA256', Buffer.from(`${parts[0]}.${parts[1]}`), createPublicKey({ key: jwk, format: 'jwk' }), Buffer.from(parts[2], 'base64url')) } catch { valid = false }
  const audiences = Array.isArray(claims.aud) ? claims.aud : [claims.aud]
  if (!valid || claims.iss !== issuer || !audiences.includes(provider.clientId) || typeof claims.exp !== 'number' || claims.exp * 1000 <= Date.now() || claims.nonce !== nonce || typeof claims.sub !== 'string') return fail('ตรวจสอบตัวตนไม่สำเร็จ')
  const email = typeof claims.email === 'string' ? claims.email.toLowerCase() : ''
  let role: Role, userId: string
  if (providerName === 'thaid') { role = 'student'; userId = `thaid:${claims.sub}` }
  else {
    const verifiedEmail = claims.email_verified === true
    const staff = verifiedEmail ? db.staff.find(s => s.active && s.email.toLowerCase() === email) : undefined
    const coordinatorEmails = (process.env.PSU_COORDINATOR_EMAILS ?? '').split(',').map(x => x.trim().toLowerCase()).filter(Boolean)
    if (staff) { role = staff.roles.find(r => ['admin','hr','head','mentor'].includes(r)) as Role; userId = staff.id }
    else if (verifiedEmail && email && coordinatorEmails.includes(email)) { role = 'coord'; userId = `coord:${createHash('sha256').update(email).digest('hex')}` }
    else { role = 'student'; userId = `psu:${claims.sub}` }
  }
  if (role !== 'admin' && role !== 'hr' && role !== 'head' && role !== 'mentor' && !consentAt) return fail('กรุณากลับไปยอมรับประกาศความเป็นส่วนตัวก่อนเข้าสู่ระบบ')
  let token: string
  try { token = issueSession({ role, userId, provider: providerName as 'psu' | 'thaid', consentAt }) } catch { return fail('ระบบยืนยันตัวตนยังตั้งค่าไม่ครบ', 503) }
  const response = NextResponse.redirect(new URL('/', url.origin))
  const cookie = { secure: process.env.NODE_ENV === 'production', sameSite: 'lax' as const, path: '/', maxAge: 8 * 60 * 60 }
  response.cookies.set('intern_session', token, { ...cookie, httpOnly: true })
  response.cookies.set('intern_identity', JSON.stringify({ role, userId, name: typeof claims.name === 'string' ? claims.name : email, consentAt }), { ...cookie, httpOnly: false })
  response.cookies.set('intern_oidc_state', '', { ...cookie, httpOnly: true, maxAge: 0 })
  return response
}
