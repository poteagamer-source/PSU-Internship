import { NextResponse } from 'next/server'
import { auth, issueSession } from '@/lib/auth'
import { db } from '@/lib/store'
import type { Role, StaffRole } from '@/lib/types'
export async function POST(req: Request) {
  const current = auth(req)
  if (!current.role || !current.userId) return NextResponse.json({ error: 'กรุณาเข้าสู่ระบบ' }, { status: 401 })
  const { role } = await req.json() as { role?: Role }
  const staff = db.staff.find(s => s.id === current.userId && s.active)
  const session = current as typeof current & { provider?: 'psu' | 'thaid'; consentAt?: string; demo?: boolean }
  const demoRole = process.env.NODE_ENV !== 'production' && session.demo === true && ['mentor', 'head', 'admin', 'hr'].includes(role ?? '')
  if (!staff || !role || (!staff.roles.includes(role as StaffRole) && !demoRole)) return NextResponse.json({ error: 'ไม่มีสิทธิ์ใช้บทบาทนี้' }, { status: 403 })
  const token = issueSession({ role, userId: staff.id, provider: session.provider === 'thaid' ? 'thaid' : 'psu', consentAt: session.consentAt, demo: session.demo })
  const response = NextResponse.json({ ok: true })
  response.cookies.set('intern_session', token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 8 * 60 * 60 })
  return response
}
