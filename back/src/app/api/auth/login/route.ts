import { randomBytes } from 'node:crypto'
import { NextResponse } from 'next/server'

const providers = {
  psu: { issuer: process.env.PSU_OIDC_ISSUER, clientId: process.env.PSU_OIDC_CLIENT_ID },
  thaid: { issuer: process.env.THAIID_OIDC_ISSUER, clientId: process.env.THAIID_OIDC_CLIENT_ID },
} as const

export async function GET(req: Request) {
  const { searchParams, origin } = new URL(req.url)
  const name = searchParams.get('provider') as keyof typeof providers
  const provider = providers[name]
  if (!provider?.issuer || !provider.clientId) return NextResponse.json({ error: 'ผู้ให้บริการยังไม่ได้ตั้งค่า กรุณาติดต่อผู้ดูแลระบบ' }, { status: 503 })
  const discovery = await fetch(`${provider.issuer.replace(/\/$/, '')}/.well-known/openid-configuration`, { cache: 'no-store' }).then(r => r.ok ? r.json() : null).catch(() => null)
  if (!discovery?.authorization_endpoint) return NextResponse.json({ error: 'ไม่สามารถเชื่อมต่อผู้ให้บริการยืนยันตัวตนได้' }, { status: 502 })
  const state = randomBytes(32).toString('base64url'), nonce = randomBytes(32).toString('base64url')
  const consentAt = searchParams.get('consentAt')
  if (consentAt && (Number.isNaN(Date.parse(consentAt)) || Date.now() - Date.parse(consentAt) > 5 * 60_000 || Date.parse(consentAt) > Date.now())) return NextResponse.json({ error: 'การยืนยันประกาศความเป็นส่วนตัวหมดอายุ กรุณาลองใหม่' }, { status: 400 })
  const redirectUri = `${origin}/api/auth/callback?provider=${name}`
  const target = new URL(discovery.authorization_endpoint)
  target.search = new URLSearchParams({ client_id: provider.clientId, response_type: 'code', scope: 'openid profile email', redirect_uri: redirectUri, state, nonce }).toString()
  const response = NextResponse.redirect(target)
  response.cookies.set('intern_oidc_state', `${name}.${state}.${nonce}.${consentAt}`, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 600 })
  return response
}
