import { createHmac, timingSafeEqual } from 'node:crypto'
import { db } from './store'
import type { Application, Role, StaffAccount, StaffRole } from './types'
export interface Actor { role: Role; userId: string; staff?: StaffAccount }
// ต้นแบบ: อ่านบทบาท/ผู้ใช้จาก header — ของจริงต้องมาจาก session ของ PSU Passport (OIDC)
const secret = () => process.env.SESSION_SECRET ?? (process.env.NODE_ENV !== 'production' ? 'intern-system-local-demo-session-secret-rotate-for-production' : undefined)
const sign = (value: string) => createHmac('sha256', secret() ?? '').update(value).digest('base64url')
export function issueSession(payload: { role: Role; userId: string; provider: 'psu' | 'thaid'; consentAt?: string; demo?: boolean }) {
  if (!secret() || secret()!.length < 32) throw new Error('SESSION_SECRET must contain at least 32 characters')
  const body = Buffer.from(JSON.stringify({ ...payload, exp: Date.now() + 8 * 60 * 60_000 })).toString('base64url')
  return `${body}.${sign(body)}`
}
export function auth(req: Request) {
  const raw = req.headers.get('cookie')?.split(';').map(x => x.trim()).find(x => x.startsWith('intern_session='))?.slice('intern_session='.length)
  if (!raw || !secret() || secret()!.length < 32) return { role: null, userId: null }
  const [body, signature] = raw.split('.')
  if (!body || !signature) return { role: null, userId: null }
  const expected = Buffer.from(sign(body)), actual = Buffer.from(signature)
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return { role: null, userId: null }
  try {
    const data = JSON.parse(Buffer.from(body, 'base64url').toString()) as { role: Role; userId: string; exp: number; consentAt?: string; provider?: string; demo?: boolean }
    if (data.exp < Date.now() || !data.userId || !['student','coord','mentor','head','admin','hr'].includes(data.role)) return { role: null, userId: null }
    return { role: data.role, userId: data.userId, consentAt: data.consentAt ?? '', provider: data.provider ?? '', demo: data.demo === true }
  } catch { return { role: null, userId: null } }
}
// ตรวจว่าบัญชีบุคลากรมีบทบาทนั้นจริง (FR-43)
export function who(req: Request): Actor | null {
  const { role, userId } = auth(req)
  if (!role || !userId) return null
  if (['mentor', 'head', 'admin', 'hr'].includes(role)) {
    const staff = db.staff.find(s => s.id === userId && s.active)
    const session = auth(req)
    const demoRole = process.env.NODE_ENV !== 'production' && session.demo === true && ['mentor', 'head', 'admin', 'hr'].includes(role)
    if (!staff || (!staff.roles.includes(role as StaffRole) && !demoRole)) return null
    return { role, userId, staff: demoRole ? { ...staff, roles: ['mentor', 'head', 'admin', 'hr'] } : staff }
  }
  if (role === 'coord' && !userId.startsWith('coord:')) return null
  if (role === 'student' && !userId.startsWith('thaid:') && !userId.startsWith('psu:')) return null
  return { role, userId }
}
export const deptInfo = (name: string) => db.depts.find(d => d.name === name)
// Record-level authorization (SRS 1.1)
export function canSee(app: Application, a: Actor) {
  switch (a.role) {
    case 'student': case 'coord': return app.ownerId === a.userId
    case 'admin': return true
    case 'mentor': case 'head': return !!a.staff && app.dept === a.staff.department && (a.role !== 'mentor' || !app.assignedMentorId || app.assignedMentorId === a.userId)
    case 'hr': return !!app.sentToHR && (app.status === 'CONFIRMED' || app.status === 'TRAINING')
  }
}
const maskEmail = (e: string) => e.replace(/^(.).*(@.*)$/, '$1***$2')
const maskPhone = (p: string) => p.replace(/\d(?=\d{4})/g, '*')
export function shape(app: Application, a: Actor, full = false) {
  if (a.role === 'hr') { const d = deptInfo(app.dept); return { id: app.id, no: app.no, name: app.name, level: app.level, institution: app.institution, faculty: app.faculty, major: app.major, year: app.year, coordinator: app.coordinator, startDate: app.startDate, endDate: app.endDate, dept: app.dept, floor: d?.floor ?? 0, status: app.status, sentToHR: app.sentToHR } }
  if ((a.role === 'mentor' || a.role === 'head') && !full) return { ...app, email: maskEmail(app.email), phone: maskPhone(app.phone) }
  return app
}
