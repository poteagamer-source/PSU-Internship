import { NextResponse } from 'next/server'
export async function POST() {
  const response = NextResponse.json({ ok: true })
  for (const name of ['intern_session','intern_oidc_state','intern_identity']) response.cookies.set(name, '', { httpOnly: name !== 'intern_identity', secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 0 })
  return response
}
