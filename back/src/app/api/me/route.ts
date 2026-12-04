import { NextResponse } from 'next/server'
import { db, logAudit, YEAR } from '@/lib/store'
import { who, canSee, shape, deptInfo } from '@/lib/auth'
import { assign, transition, loadOf, tick, markReturned } from '@/lib/flow'
import type { Application, Group, Level, SystemSettings, StaffAccount } from '@/lib/types'
const err = (m: string, s = 400) => NextResponse.json({ error: m }, { status: s })
const needLogin = () => err('กรุณาเข้าสู่ระบบ', 401)
const forbid = () => err('ไม่มีสิทธิ์', 403)

export async function GET(req: Request) {
  const a = who(req); if (!a?.staff) return forbid()
  return NextResponse.json({ ...a.staff, load: loadOf(a.staff.id) })
}
// FR-37: พี่เลี้ยงตั้งจำนวนที่รับได้พร้อมกัน
export async function PATCH(req: Request) {
  const a = who(req); if (!a?.staff) return forbid()
  const { capacity } = await req.json()
  if (!Number.isInteger(capacity) || capacity < 0 || capacity > 50) return err('จำนวนต้องเป็นจำนวนเต็ม 0-50')
  a.staff.capacity = capacity; logAudit(a.userId, 'ตั้งจำนวนที่รับได้', String(capacity))
  return NextResponse.json({ ...a.staff, load: loadOf(a.staff.id) })
}
