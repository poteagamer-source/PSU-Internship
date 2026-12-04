import { NextResponse } from 'next/server'
import { db, logAudit, YEAR } from '@/lib/store'
import { who, canSee, shape, deptInfo } from '@/lib/auth'
import { assign, transition, loadOf, tick, markReturned } from '@/lib/flow'
import type { Application, Group, Level, SystemSettings, StaffAccount } from '@/lib/types'
const err = (m: string, s = 400) => NextResponse.json({ error: m }, { status: s })
const needLogin = () => err('กรุณาเข้าสู่ระบบ', 401)
const forbid = () => err('ไม่มีสิทธิ์', 403)

const ROLES = ['mentor', 'head', 'admin', 'hr']
const valid = (b: Partial<StaffAccount>) => Boolean(b.name?.trim() && b.email?.trim() && b.department?.trim() && Array.isArray(b.roles) && b.roles.length && b.roles.every(r => ROLES.includes(r)) && Array.isArray(b.positions))
const admin = (req: Request) => who(req)?.role === 'admin'
export async function GET(req: Request) { if (!admin(req)) return forbid(); return NextResponse.json(db.staff) }
export async function POST(req: Request) {
  if (!admin(req)) return forbid()
  const b = await req.json() as Partial<StaffAccount>
  if (!valid(b)) return err('กรุณากรอกข้อมูลให้ครบ (เลือกอย่างน้อย 1 บทบาท)')
  if (db.staff.some(u => u.email.toLowerCase() === b.email!.trim().toLowerCase())) return err('อีเมลนี้มีในระบบแล้ว', 409)
  const acc: StaffAccount = { id: `staff-${db.staffSeq++}`, name: b.name!.trim(), email: b.email!.trim(), roles: b.roles!, department: b.department!.trim(), positions: b.positions!, active: b.active ?? true, capacity: b.capacity ?? 3 }
  db.staff.push(acc); logAudit(who(req)!.userId, 'เพิ่มบัญชีบุคลากร', acc.id)
  return NextResponse.json(acc, { status: 201 })
}
export async function PATCH(req: Request) {
  if (!admin(req)) return forbid()
  const b = await req.json() as Partial<StaffAccount>
  const t = db.staff.find(u => u.id === b.id)
  if (!b.id || !valid(b)) return err('ข้อมูลไม่ครบ'); if (!t) return err('ไม่พบบัญชีนี้', 404)
  if (db.staff.some(u => u.id !== b.id && u.email.toLowerCase() === b.email!.trim().toLowerCase())) return err('อีเมลนี้มีในระบบแล้ว', 409)
  if (t.roles.includes('admin') && (!b.roles!.includes('admin') || b.active === false) && db.staff.filter(u => u.roles.includes('admin') && u.active).length === 1) return err('ต้องเหลือผู้ดูแลระบบที่ใช้งานได้อย่างน้อยหนึ่งบัญชี', 409)
  Object.assign(t, { name: b.name!.trim(), email: b.email!.trim(), roles: b.roles!, department: b.department!.trim(), positions: b.positions!, active: b.active ?? true, capacity: b.capacity ?? t.capacity })
  logAudit(who(req)!.userId, 'แก้ไขบัญชีบุคลากร', t.id)
  return NextResponse.json(t)
}
export async function DELETE(req: Request) {
  if (!admin(req)) return forbid()
  const id = new URL(req.url).searchParams.get('id'); const i = db.staff.findIndex(u => u.id === id)
  if (i < 0) return err('ไม่พบบัญชีนี้', 404)
  if (db.staff[i].roles.includes('admin') && db.staff.filter(u => u.roles.includes('admin') && u.active).length === 1) return err('ต้องเหลือผู้ดูแลระบบที่ใช้งานได้อย่างน้อยหนึ่งบัญชี', 409)
  db.staff.splice(i, 1); logAudit(who(req)!.userId, 'ลบบัญชีบุคลากร', id ?? '')
  return NextResponse.json({ ok: true })
}
