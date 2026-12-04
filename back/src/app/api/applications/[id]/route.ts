import { NextResponse } from 'next/server'
import { db, logAudit, YEAR } from '@/lib/store'
import { who, canSee, shape, deptInfo } from '@/lib/auth'
import { assign, transition, loadOf, tick, markReturned } from '@/lib/flow'
import type { Application, Group, Level, SystemSettings, StaffAccount } from '@/lib/types'
const err = (m: string, s = 400) => NextResponse.json({ error: m }, { status: s })
const needLogin = () => err('กรุณาเข้าสู่ระบบ', 401)
const forbid = () => err('ไม่มีสิทธิ์', 403)

type Ctx = { params: Promise<{ id: string }> }
export async function GET(req: Request, { params }: Ctx) {
  const a = who(req); const { id } = await params
  if (!a) return needLogin()
  const app = db.apps.find(x => x.id === id)
  if (!app) return err('ไม่พบใบสมัคร', 404)
  if (a.role === 'hr') return app.sentToHR ? NextResponse.json(shape(app, a, true)) : forbid()
  if (!canSee(app, a)) return forbid()
  if (a.role === 'mentor' || a.role === 'head') logAudit(a.userId, 'เปิดดูข้อมูลผู้สมัคร', app.no) // NFR-04
  // FR-31: ข้อมูลประกอบการพิจารณา (ระบบไม่คัดกรองแทน — BR-01)
  const live = ['AWAIT_LETTER', 'CONFIRMED', 'TRAINING']
  const overlap = (x: Application) => x.startDate <= app.endDate && x.endDate >= app.startDate
  const same = db.apps.filter(x => x.id !== app.id && x.dept === app.dept && x.institution === app.institution && live.includes(x.status) && overlap(x)).length
  const past = Object.values(db.inst[app.institution] ?? {}).reduce((s, n) => s + n, 0)
  const ctx = { sameInstitutionNow: same, instHistoryTotal: past, priorRejects: app.rejects.length, floor: deptInfo(app.dept)?.floor, headReviews: deptInfo(app.dept)?.headReviews }
  return NextResponse.json({ ...shape(app, a, true), ctx })
}
const CONTACT = ['email', 'phone', 'intro']
const CORE = ['name', 'institution', 'level', 'type', 'faculty', 'major', 'year', 'skills', 'portfolioUrl', 'startDate', 'endDate', 'ranks', 'coordinator', 'coordinatorEmail']
// FR-04: นักศึกษาแก้ไขข้อมูลส่วนตัวของตนเอง
export async function PATCH(req: Request, { params }: Ctx) {
  const a = who(req); const { id } = await params
  const app = db.apps.find(x => x.id === id)
  if (!a || a.role !== 'student') return forbid()
  if (!app) return err('ไม่พบใบสมัคร', 404)
  if (app.ownerId !== a.userId) return forbid()
  if (['NOT_ACCEPTED', 'WITHDRAWN', 'CANCELLED', 'DISQUALIFIED', 'RETURNED', 'NO_SHOW'].includes(app.status)) return err('ใบสมัครสิ้นสุดแล้ว แก้ไขไม่ได้')
  const body = await req.json() as Record<string, unknown>
  const rec = app as unknown as Record<string, unknown>
  if (body.action === 'revoke-consent') {
    if (app.consentOutcome !== true) return err('אין הסכמהเพิ่มเติมที่ยังมีผลให้ถอน')
    app.consentOutcome = false; app.consentRevokedAt = new Date().toISOString()
    app.history.push({ at: app.consentRevokedAt, text: 'ผู้สมัครถอนความยินยอมเพิ่มเติม' }); logAudit(a.userId, 'ถอนความยินยอมเพิ่มเติม', app.no)
    return NextResponse.json(app)
  }
  for (const k of CONTACT) if (k in body) rec[k] = body[k]
  if (app.status === 'PENDING' && app.rankIdx === 0) for (const k of CORE) if (k in body) rec[k] = body[k]
  app.history.push({ at: new Date().toISOString(), text: 'นักศึกษาแก้ไขข้อมูล' }); logAudit(a.userId, 'แก้ไขข้อมูลผู้สมัคร', app.no)
  return NextResponse.json(app)
}
