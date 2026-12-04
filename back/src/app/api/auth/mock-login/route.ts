import { NextResponse } from 'next/server'
import { issueSession } from '@/lib/auth'
import { db } from '@/lib/store'
import type { Role } from '@/lib/types'

export async function POST(req: Request) {
  if (process.env.NODE_ENV === 'production') return NextResponse.json({ error: 'โหมดจำลองปิดใช้งานในระบบจริง' }, { status: 404 })
  const { provider, audience } = await req.json() as { provider?: 'psu' | 'thaid'; audience?: 'student' | 'staff' | 'coord' }
  if (provider === 'thaid' && audience !== 'student' || !['psu', 'thaid'].includes(provider ?? '') || !['student', 'staff', 'coord'].includes(audience ?? '')) return NextResponse.json({ error: 'ตัวเลือกเข้าสู่ระบบไม่ถูกต้อง' }, { status: 400 })
  let role: Role, userId: string
  if (audience === 'student') { role = 'student'; userId = `${provider === 'thaid' ? 'thaid' : 'psu'}:demo-student` }
  else if (audience === 'coord') { role = 'coord'; userId = 'coord:demo-coordinator' }
  else {
    const staff = db.staff.find(x => x.active && x.roles.includes('admin'))
    if (!staff) return NextResponse.json({ error: 'ไม่พบบัญชีบุคลากรสำหรับสาธิต' }, { status: 503 })
    role = 'admin'; userId = staff.id
  }
  const token = issueSession({ role, userId, provider: provider ?? 'psu', consentAt: audience === 'staff' ? undefined : new Date().toISOString(), demo: audience === 'staff' })
  const response = NextResponse.json({ ok: true })
  response.cookies.set('intern_session', token, { httpOnly: true, secure: false, sameSite: 'lax', path: '/', maxAge: 8 * 60 * 60 })
  response.cookies.set('intern_identity', JSON.stringify({ role, userId, name: audience === 'staff' ? 'ผู้ดูแลระบบ (สาธิต)' : audience === 'coord' ? 'ผู้ประสานงาน (สาธิต)' : 'นักศึกษา (สาธิต)', consentAt: audience === 'staff' ? '' : new Date().toISOString() }), { httpOnly: false, secure: false, sameSite: 'lax', path: '/', maxAge: 8 * 60 * 60 })
  return response
}
