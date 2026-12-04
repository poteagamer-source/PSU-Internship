import { NextResponse } from 'next/server'
import { db, logAudit, YEAR } from '@/lib/store'
import { who, canSee, shape, deptInfo } from '@/lib/auth'
import { assign, transition, loadOf, tick, markReturned } from '@/lib/flow'
import type { Application, Group, Level, SystemSettings, StaffAccount } from '@/lib/types'
const err = (m: string, s = 400) => NextResponse.json({ error: m }, { status: s })
const needLogin = () => err('กรุณาเข้าสู่ระบบ', 401)
const forbid = () => err('ไม่มีสิทธิ์', 403)

// FR-23–FR-27
export async function GET(req: Request) {
  const a = who(req); if (!a || !['admin', 'hr', 'head'].includes(a.role)) return forbid()
  const apps = db.apps.filter(x => canSee(x, a) || (a.role === 'hr' && x.sentToHR))
  const historyApps = a.role === 'admin' || a.role === 'hr' ? db.apps.filter(x => ['TRAINING', 'RETURNED'].includes(x.status)) : []
  const count = (f: (x: Application) => string) => apps.reduce<Record<string, number>>((m, x) => { const k = f(x); m[k] = (m[k] ?? 0) + 1; return m }, {})
  const soon = Date.now() + db.settings.endRemindDays * 864e5
  return NextResponse.json({
    byStatus: count(x => x.status),
    nearEnd: a.role === 'hr' || a.role === 'admin' ? apps.filter(x => x.status === 'TRAINING' && Date.parse(x.endDate) <= soon).map(x => ({ no: x.no, name: x.name, endDate: x.endDate })) : [],
    byInstitution: a.role === 'admin' ? count(x => `${x.institution} · ${x.level}`) : {},
    byMentor: a.role === 'admin' ? db.staff.filter(s => s.roles.includes('mentor')).reduce<Record<string, number>>((m, s) => { m[s.id] = loadOf(s.id); return m }, {}) : {},
    mentorNames: a.role === 'admin' ? Object.fromEntries(db.staff.filter(s => s.roles.includes('mentor')).map(s => [s.id, s.name])) : {},
    educationHistory: Object.fromEntries([...new Set([...historyApps.map(x => x.level), 'ปวช.', 'ปวส.', 'ป.ตรี'])].map(level => [level, historyApps.filter(x => x.level === level).length])),
    typeHistory: Object.fromEntries([...new Set(historyApps.map(x => x.type))].map(type => [type, historyApps.filter(x => x.type === type).length])),
    totalHistory: historyApps.length,
  })
}
