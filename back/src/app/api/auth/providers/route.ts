import { NextResponse } from 'next/server'

const ready = (prefix: 'PSU' | 'THAIID') => Boolean(
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 32 &&
  process.env[`${prefix}_OIDC_ISSUER`] &&
  process.env[`${prefix}_OIDC_CLIENT_ID`] &&
  process.env[`${prefix}_OIDC_CLIENT_SECRET`],
)

export async function GET() {
  return NextResponse.json({ psu: ready('PSU'), thaiid: ready('THAIID'), demo: process.env.NODE_ENV !== 'production' })
}
