import { NextResponse } from 'next/server'
import { db, logAudit, YEAR } from '@/lib/store'
import { who, canSee, shape, deptInfo } from '@/lib/auth'
import { assign, transition, loadOf, tick, markReturned } from '@/lib/flow'
import type { Application, Group, Level, SystemSettings, StaffAccount } from '@/lib/types'
const err = (m: string, s = 400) => NextResponse.json({ error: m }, { status: s })
const needLogin = () => err('กรุณาเข้าสู่ระบบ', 401)
const forbid = () => err('ไม่มีสิทธิ์', 403)

const keys: (keyof SystemSettings)[] = ['reviewDays', 'replyRemindDays', 'letterDays', 'startRemindDays', 'endRemindDays', 'maxRanks', 'fileMaxMB', 'retentionMonths']
export async function GET(req: Request) {
  const a = who(req); if (a?.role !== 'admin') return forbid()
  return NextResponse.json({ settings: db.settings, audits: db.audits, outbox: db.outbox, depts: db.depts, institutions: db.institutions })
}
export async function PATCH(req: Request) {
  const a = who(req); if (a?.role !== 'admin') return forbid()
  const body = await req.json() as { settings?: Partial<SystemSettings>; depts?: typeof db.depts; institutions?: string[] }
  if (body.settings) {
    for (const k of ['applicationOpens','applicationCloses','round1Opens','round1Closes','round2Opens','round2Closes','earliestStart','latestEnd'] as const) if (k in body.settings && body.settings[k] && !/^\d{4}-\d{2}-\d{2}$/.test(body.settings[k]!)) return err('รูปแบบวันที่ตั้งค่าไม่ถูกต้อง')
    const dates = { ...db.settings, ...body.settings }
    if (dates.round1Opens && dates.round1Closes && dates.round1Closes < dates.round1Opens || dates.round2Opens && dates.round2Closes && dates.round2Closes < dates.round2Opens || dates.round1Closes && dates.round2Opens && dates.round2Opens <= dates.round1Closes || dates.earliestStart && dates.latestEnd && dates.latestEnd < dates.earliestStart) return err('ช่วงวันที่ตั้งค่าไม่ถูกต้อง')
    for (const k of keys) if (k in body.settings && (!Number.isInteger(body.settings[k]) || Number(body.settings[k]) < 1 || Number(body.settings[k]) > 365)) return err('ค่าการตั้งค่าต้องเป็นจำนวนเต็มระหว่าง 1 ถึง 365')
    if ((body.settings.startRemindDays ?? db.settings.startRemindDays) < 7) return err('การเตือนก่อนเริ่มฝึกต้องไม่น้อยกว่า 7 วัน (BR-09)')
    Object.assign(db.settings, body.settings)
  }
  if (body.depts) {
    if (body.depts.some(d => !d.name.trim() || !Number.isInteger(d.floor) || d.floor < 1)) return err('ข้อมูลฝ่ายไม่ถูกต้อง')
    db.depts = body.depts.map(d => ({ name: d.name.trim(), floor: d.floor, needAccess: d.floor > 1 ? d.needAccess : false, headReviews: d.headReviews }))
  }
  if (body.institutions) db.institutions = [...new Set(body.institutions.map(s => s.trim()).filter(Boolean))]
  logAudit(a.userId, 'แก้ไขการตั้งค่าระบบ', Object.keys(body).join(','))
  return NextResponse.json({ settings: db.settings, depts: db.depts, institutions: db.institutions })
}
