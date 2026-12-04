import { NextResponse } from 'next/server'
import { who } from '@/lib/auth'
import { db } from '@/lib/store'
export async function GET(req: Request) {
  const actor = who(req)
  if (!actor) return NextResponse.json({ authenticated: false }, { status: 401 })
  const staff = actor.staff ?? db.staff.find(s => s.id === actor.userId)
  const raw = req.headers.get('cookie')?.split(';').map(x => x.trim()).find(x => x.startsWith('intern_identity='))?.slice('intern_identity='.length)
  let name = staff?.name ?? (actor.role === 'coord' ? 'ผู้ประสานงาน' : 'นักศึกษา')
  try { const identity = JSON.parse(decodeURIComponent(raw ?? '')); if (identity.userId === actor.userId && typeof identity.name === 'string') name = identity.name } catch { /* use directory name */ }
  const signed = (await import('@/lib/auth')).auth(req)
  const roles = signed.demo && process.env.NODE_ENV !== 'production' ? ['mentor', 'head', 'admin', 'hr'] : staff?.roles ?? [actor.role]
  return NextResponse.json({ authenticated: true, id: actor.userId, role: actor.role, roles, name, consentAt: signed.consentAt })
}
