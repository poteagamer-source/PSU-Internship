import { NextResponse } from 'next/server'
import { db, logAudit, YEAR } from '@/lib/store'
import { who, canSee, shape, deptInfo } from '@/lib/auth'
import { assign, transition, loadOf, tick, markReturned } from '@/lib/flow'
import type { Application, Group, Level, SystemSettings, StaffAccount } from '@/lib/types'
const err = (m: string, s = 400) => NextResponse.json({ error: m }, { status: s })
const needLogin = () => err('กรุณาเข้าสู่ระบบ', 401)
const forbid = () => err('ไม่มีสิทธิ์', 403)

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const a = who(req); const { id } = await params
  const { action, ...p } = await req.json()
  if (!a) return needLogin()
  const app = db.apps.find(x => x.id === id)
  if (!app) return err('ไม่พบใบสมัคร', 404)
  if (a.role !== 'admin' && !canSee(app, a)) return forbid()
  if (action === 'reinstate-incomplete') {
    const reason = String(p.reason ?? '').trim()
    if (a.role !== 'admin' || app.status !== 'DISQUALIFIED') return forbid()
    if (reason.length < 5) return err('กรุณาระบุเหตุผลการคืนสิทธิ์อย่างน้อย 5 ตัวอักษร')
    app.status = 'AWAIT_LETTER'; app.reason = undefined; app.letterDue = new Date(Date.now() + db.settings.letterDays * 864e5).toISOString()
    app.history.push({ at: new Date().toISOString(), text: `ผู้ดูแลคืนสิทธิ์: ${reason}` })
    logAudit(a.userId, 'คืนสิทธิ์ใบสมัครที่ถูกตัดสิทธิ์', `${app.no}: ${reason}`)
    return NextResponse.json(app)
  }
  try { const r = transition(app, a, action, p); logAudit(a.userId, `ใบสมัคร: ${action}`, app.no); return NextResponse.json(r) }
  catch (e) { return err((e as Error).message) }
}
