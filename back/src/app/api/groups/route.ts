import { NextResponse } from 'next/server'
import { randomUUID } from 'node:crypto'
import { db, logAudit, mail } from '@/lib/store'
import { who } from '@/lib/auth'
import type { Group } from '@/lib/types'
const err = (message: string, status = 400) => NextResponse.json({ error: message }, { status })
export async function GET(req: Request) {
  const actor = who(req); if (!actor) return err('กรุณาเข้าสู่ระบบ', 401)
  if (actor.role === 'admin') return NextResponse.json(db.groups)
  if (actor.role === 'coord') return NextResponse.json(db.groups.filter(group => group.createdBy === actor.userId))
  return err('ไม่มีสิทธิ์', 403)
}
export async function POST(req: Request) {
  const actor = who(req); if (!actor || !['admin', 'coord'].includes(actor.role)) return err('ไม่มีสิทธิ์', 403)
  const b = await req.json() as Group & { students: (string | { name: string; email: string })[]; ranks?: string[] }
  const invitees = (b.students ?? []).map(item => typeof item === 'string' ? (() => { const [name, email] = item.split(',').map(s => s.trim()); return { name, email } })() : { name: item.name.trim(), email: item.email.trim() }).filter(x => x.name && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x.email))
  if (!b.institution || !b.letterNo || !b.letterDate || !b.startDate || !b.endDate || !b.replyDue || !invitees.length) return err('กรอกข้อมูลสถาบัน หนังสือ ช่วงฝึก กำหนดตอบกลับ และสมาชิกพร้อมอีเมลให้ครบ')
  if (b.endDate < b.startDate) return err('ช่วงวันฝึกไม่ถูกต้อง')
  const expiresAt = new Date(Date.now() + 14 * 864e5).toISOString()
  const g: Group = { id: `grp-${db.groupSeq++}`, institution: b.institution, letterNo: b.letterNo, letterDate: b.letterDate, startDate: b.startDate, endDate: b.endDate, level: b.level, type: b.type || 'ฝึกงาน', dept: b.dept, replyDue: b.replyDue, fileName: b.fileName || '', appIds: [], createdBy: actor.userId, invitees: invitees.map(x => ({ ...x, token: randomUUID(), expiresAt })) }
  db.groups.push(g)
  const origin = process.env.NEXT_PUBLIC_APP_URL || new URL(req.url).origin
  for (const invitee of g.invitees ?? []) mail([invitee.email], `คำเชิญสมัครฝึกงานแบบกลุ่ม ${g.letterNo}`, `สวัสดี ${invitee.name} กรุณาเข้าสู่ระบบและกรอกใบสมัครของตนเองตามคำเชิญกลุ่มจาก ${g.institution}: ${origin}/?groupInvite=${encodeURIComponent(invitee.token)}`)
  logAudit(actor.userId, 'ส่งคำเชิญสมัครแบบกลุ่ม', `${g.letterNo} (${invitees.length} คน)`)
  return NextResponse.json(g, { status: 201 })
}
export async function PATCH(req: Request) {
  const actor = who(req); if (!actor || !['admin', 'coord'].includes(actor.role)) return err('ไม่มีสิทธิ์', 403)
  const actorId = actor.userId
  const { id, action, no, date, token } = await req.json()
  const group = db.groups.find(x => x.id === id); if (!group) return err('ไม่พบคำขอกลุ่ม', 404)
  if (actor.role !== 'admin' && !(actor.role === 'coord' && group.createdBy === actorId)) return err('ไม่มีสิทธิ์', 403)
  if (action === 'resend' || action === 'revoke-invite') {
    const invite = (group.invitees ?? []).find(item => item.token === token)
    if (!invite || invite.claimed || !invite.email) return err('ไม่พบคำเชิญที่ยังใช้งานได้', 404)
    if (action === 'revoke-invite') { invite.revokedAt = new Date().toISOString(); logAudit(actorId, 'ยกเลิกคำเชิญกลุ่ม', `${group.id}: invite revoked`); return NextResponse.json(group) }
    invite.token = randomUUID(); invite.expiresAt = new Date(Date.now() + 14 * 864e5).toISOString(); invite.revokedAt = undefined
    const origin = process.env.NEXT_PUBLIC_APP_URL || new URL(req.url).origin
    mail([invite.email], `คำเชิญสมัครฝึกงานแบบกลุ่ม ${group.letterNo}`, `กรุณาเข้าสู่ระบบและกรอกใบสมัครของตนเองตามคำเชิญจาก ${group.institution}: ${origin}/?groupInvite=${encodeURIComponent(invite.token)}`)
    logAudit(actorId, 'ส่งคำเชิญกลุ่มซ้ำ', `${group.id}: invite resent`); return NextResponse.json(group)
  }
  if (action === 'replied') { if (actor.role !== 'admin') return err('ไม่มีสิทธิ์', 403); group.replied = true; logAudit(actor.userId, 'ตอบกลับสถานศึกษา', group.letterNo); return NextResponse.json(group) }
  if (action === 'return') {
    if (actor.role !== 'admin') return err('ไม่มีสิทธิ์', 403)
    if (!no || !date) return err('กรอกเลขที่และวันที่หนังสือ')
    const list = db.apps.filter(x => group.appIds.includes(x.id) && x.status === 'TRAINING')
    if (!list.length) return err('ยังไม่มีนักศึกษากลุ่มนี้ที่กำลังฝึกงาน')
    const { markReturned } = await import('@/lib/flow')
    try { list.forEach(x => markReturned(x, no, date)) } catch (e) { return err((e as Error).message) }
    group.returnLetter = { no, date }; logAudit(actor.userId, 'ออกหนังสือส่งตัวกลับ', `${group.letterNo} -> ${no}`); return NextResponse.json(group)
  }
  return err('ไม่รู้จักคำสั่ง')
}


