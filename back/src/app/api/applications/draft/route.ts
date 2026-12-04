import { NextResponse } from 'next/server'
import { db } from '@/lib/store'
import { who } from '@/lib/auth'
const forbidden = () => NextResponse.json({ error: 'ไม่มีสิทธิ์' }, { status: 403 })
export async function GET(req: Request) {
  const actor = who(req); if (!actor || actor.role !== 'student') return forbidden()
  return NextResponse.json({ draft: db.drafts[actor.userId]?.data ?? null })
}
export async function PUT(req: Request) {
  const actor = who(req); if (!actor || actor.role !== 'student') return forbidden()
  let draft: unknown
  try { draft = await req.json() } catch { return NextResponse.json({ error: 'ข้อมูลร่างไม่ถูกต้อง' }, { status: 400 }) }
  db.drafts[actor.userId] = { savedAt: new Date().toISOString(), data: draft }
  return NextResponse.json({ saved: true })
}
export async function DELETE(req: Request) {
  const actor = who(req); if (!actor || actor.role !== 'student') return forbidden()
  delete db.drafts[actor.userId]
  return NextResponse.json({ deleted: true })
}
