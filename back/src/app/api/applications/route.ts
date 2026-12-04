import { NextResponse } from 'next/server'
import { db, logAudit, mail, YEAR } from '@/lib/store'
import { who, canSee, shape } from '@/lib/auth'
import { assign } from '@/lib/flow'
import type { Application } from '@/lib/types'
const err = (message: string, status = 400) => NextResponse.json({ error: message }, { status })
const terminal = ['RETURNED', 'NOT_ACCEPTED', 'CANCELLED', 'WITHDRAWN', 'NO_SHOW']
const blank = { rejects: [], transfers: [], conduct: [], history: [] }
export async function GET(req: Request) {
  const actor = who(req); if (!actor) return err('กรุณาเข้าสู่ระบบ', 401)
  return NextResponse.json(db.apps.filter(app => canSee(app, actor) || (actor.role === 'hr' && !!app.sentToHR)).map(app => shape(app, actor)))
}
export async function POST(req: Request) {
  const actor = who(req); if (!actor || actor.role !== 'student') return err('ไม่มีสิทธิ์', 403)
  let body: any
  try { body = await req.json() } catch { return err('ข้อมูลใบสมัครไม่ถูกต้อง') }
  const settings = db.settings, today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Bangkok', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())
  const round1Open = settings.round1Opens ?? settings.applicationOpens, round1Close = settings.round1Closes ?? settings.applicationCloses
  const applicationRound: 1 | 2 | null = round1Open && round1Close && today >= round1Open && today <= round1Close ? 1 : settings.round2Opens && settings.round2Closes && today >= settings.round2Opens && today <= settings.round2Closes ? 2 : null
  if (!applicationRound) return err('ขณะนี้ไม่อยู่ในช่วงเปิดรับสมัครของรอบใด', 403)
  if (db.apps.some(app => app.ownerId === actor.userId && app.applicationRound === applicationRound)) return err('คุณส่งใบสมัครในรอบนี้แล้ว ไม่สามารถสมัครซ้ำได้', 409)
  if (!body.consentAt || !body.noticeAcknowledgedAt || body.noticeVersion !== 'R6-2026-12') return err('กรุณารับทราบ Privacy Notice ฉบับปัจจุบันก่อนส่งใบสมัคร')
  const required = ['name', 'institution', 'faculty', 'major', 'year', 'email', 'phone', 'coordinator', 'coordinatorEmail', 'startDate', 'endDate']
  if (required.some(key => typeof body[key] !== 'string' || !body[key].trim()) || !Array.isArray(body.ranks) || !body.ranks[0]) return err('กรุณากรอกข้อมูลผู้สมัครและผู้ประสานงานให้ครบ')
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.coordinatorEmail)) return err('รูปแบบอีเมลไม่ถูกต้อง')
  if (body.ranks.length > settings.maxRanks) return err(`เลือกตำแหน่งได้ไม่เกิน ${settings.maxRanks} อันดับ`)
  if (!body.startDate || !body.endDate || body.endDate < body.startDate) return err('ช่วงวันฝึกไม่ถูกต้อง')
  if (settings.earliestStart && body.startDate < settings.earliestStart || settings.latestEnd && body.endDate > settings.latestEnd) return err('ช่วงวันฝึกอยู่นอกช่วงวันที่ตำแหน่งเปิดรับ')
  if (new Set(body.ranks).size !== body.ranks.length) return err('ห้ามเลือกตำแหน่งซ้ำ')
  const { POSITIONS } = await import('@/data/catalog')
  if (body.ranks.some((name: string) => !POSITIONS.some(p => p.name === name && p.levels.includes(body.level)))) return err('ตำแหน่งที่เลือกไม่รองรับระดับการศึกษานี้')
  if (body.portfolioUrl && !/^https?:\/\//i.test(body.portfolioUrl)) return err('ลิงก์ Portfolio ต้องขึ้นต้นด้วย http:// หรือ https://')
  if (body.consentOutcome !== true && body.consentOutcome !== false) return err('กรุณาระบุผลความยินยอมเพิ่มเติม')
  const requiredDocs = body.type?.includes('สหกิจ') ? ['resume', 'institutionLetter', 'transcript', 'activityHours'] : ['resume', 'institutionLetter']
  const docs = body.attachments && typeof body.attachments === 'object' ? body.attachments : {}
  const allowedMime = new Set(['application/pdf', 'image/jpeg', 'image/png'])
  for (const key of requiredDocs) if (!docs[key]?.name || !docs[key]?.data) return err('กรุณาแนบเอกสารประกอบการสมัครให้ครบ')
  for (const [key, file] of Object.entries(docs) as [string, { name?: string; size?: number; type?: string; data?: string }][]) {
    if (!['resume', 'institutionLetter', 'transcript', 'activityHours'].includes(key)) return err('พบชนิดเอกสารที่ไม่รองรับ')
    if (!file.name || !allowedMime.has(file.type ?? '') || !Number.isInteger(file.size) || (file.size ?? 0) < 1 || (file.size ?? 0) > settings.fileMaxMB * 1048576 || !file.data || !/^[A-Za-z0-9+/]*={0,2}$/.test(file.data)) return err(`ไฟล์ต้องเป็น PDF, JPG หรือ PNG และมีขนาดไม่เกิน ${settings.fileMaxMB} MB`)
    const decodedLength = Math.floor(file.data.length * 3 / 4) - (file.data.endsWith('==') ? 2 : file.data.endsWith('=') ? 1 : 0)
    if (decodedLength !== file.size) return err('ข้อมูลไฟล์ไม่ถูกต้อง')
    const signatureOk = file.type === 'application/pdf' ? file.data.startsWith('JVBERi0') : file.type === 'image/png' ? file.data.startsWith('iVBORw0KGgo') : file.data.startsWith('/9j/')
    if (!signatureOk) return err('เนื้อหาไฟล์ไม่ตรงกับชนิดไฟล์ที่เลือก')
  }
  const { groupInviteToken, ...applicationData } = body
  const invite = groupInviteToken ? db.groups.flatMap(g => (g.invitees ?? []).map(i => ({ g, i }))).find(x => x.i.token === groupInviteToken && !x.i.claimed && !x.i.revokedAt && Date.parse(x.i.expiresAt) > Date.now()) : undefined
  if (groupInviteToken && (!invite || invite.i.email.toLowerCase() !== body.email.toLowerCase() || invite.g.institution !== body.institution)) return err('คำเชิญกลุ่มไม่ถูกต้องหรืออีเมล/สถาบันไม่ตรงกัน', 403)
  const n = db.seq++
  const app = { ...blank, history: [{ at: new Date().toISOString(), text: 'ส่งใบสมัคร' }], ...applicationData, id: String(n), no: `INT-${YEAR}-${String(n).padStart(4, '0')}`, ownerId: actor.userId, groupId: invite?.g.id, applicationRound, rankIdx: 0, status: 'PENDING', dept: '', round: 1 } as Application
  db.apps.push(app); assign(app, 0)
  if (invite) { invite.i.claimed = true; invite.g.appIds.push(app.id) }
  db.inst[body.institution] ??= {}; db.inst[body.institution][YEAR] = (db.inst[body.institution][YEAR] ?? 0) + 1
  logAudit(actor.userId, 'ส่งใบสมัคร', app.no)
  mail([app.email, app.coordinatorEmail], `ยืนยันการรับใบสมัคร ${app.no}`, `ระบบได้รับใบสมัคร ${app.no} แล้ว โปรดเข้าสู่ระบบเพื่อติดตามสถานะใบสมัคร`)
  return NextResponse.json(app, { status: 201 })
}

