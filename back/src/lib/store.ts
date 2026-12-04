import type { Application, AuditEntry, Dept, Group, Mail, StaffAccount, SystemSettings } from './types'
import { INSTITUTIONS } from '@/data/catalog'
// ที่เก็บข้อมูลในหน่วยความจำ (ยังไม่ต่อฐานข้อมูล) — เมื่อมี DB ให้แก้เฉพาะไฟล์นี้
export const YEAR = 2570
interface DB { apps: Application[]; drafts: Record<string, { savedAt: string; data: unknown }>; seq: number; inst: Record<string, Record<number, number>>; staff: StaffAccount[]; staffSeq: number; settings: SystemSettings; audits: AuditEntry[]; auditSeq: number; depts: Dept[]; institutions: string[]; groups: Group[]; groupSeq: number; outbox: Mail[]; mailSeq: number }
const g = globalThis as unknown as { __db2?: DB }
const S = (id: number, name: string, roles: StaffAccount['roles'], department: string, capacity = 3): StaffAccount => ({ id: `staff-${id}`, name, email: `staff${id}@example.com`, roles, department, positions: [], active: true, capacity })
export const db: DB = (g.__db2 ??= {
  apps: [], drafts: {}, seq: 1, staffSeq: 7, auditSeq: 1, groups: [], groupSeq: 1, outbox: [], mailSeq: 1,
  settings: { reviewDays: 3, replyRemindDays: 3, letterDays: 7, startRemindDays: 7, endRemindDays: 7, maxRanks: 4, fileMaxMB: 5, retentionMonths: 24, applicationOpens: '2026-12-01', applicationCloses: '2027-01-31', round1Opens: '2026-12-01', round1Closes: '2027-01-31', round2Opens: '2027-02-01', round2Closes: '2027-03-31', earliestStart: '2027-01-01', latestEnd: '2027-12-31' },
  audits: [],
  depts: [
    { name: 'ฝ่ายพัฒนาระบบ', floor: 1, needAccess: false, headReviews: false },
    { name: 'ฝ่ายนวัตกรรม', floor: 2, needAccess: true, headReviews: true },
    { name: 'ฝ่ายข้อมูล', floor: 2, needAccess: true, headReviews: true },
    { name: 'ฝ่ายโครงสร้างพื้นฐาน', floor: 3, needAccess: true, headReviews: true },
  ],
  institutions: [...INSTITUTIONS],
  staff: [
    S(1, 'พี่เลี้ยงฝ่ายพัฒนาระบบ', ['mentor'], 'ฝ่ายพัฒนาระบบ'),
    S(2, 'เจ้าหน้าที่ผู้ประสานงาน', ['admin', 'mentor'], 'ฝ่ายโครงสร้างพื้นฐาน'),
    S(3, 'หัวหน้าฝ่ายพัฒนาระบบ', ['head'], 'ฝ่ายพัฒนาระบบ'),
    S(4, 'หัวหน้าฝ่ายนวัตกรรม', ['head', 'mentor'], 'ฝ่ายนวัตกรรม'),
    S(5, 'พี่เลี้ยงฝ่ายข้อมูล', ['mentor'], 'ฝ่ายข้อมูล'),
    S(6, 'เจ้าหน้าที่ HR', ['hr'], 'HR'),
  ],
  inst: {
    'มหาวิทยาลัยสงขลานครินทร์': { 2568: 18, 2569: 24 },
    'มหาวิทยาลัยทักษิณ': { 2568: 6, 2569: 9 },
    'วิทยาลัยเทคนิคหาดใหญ่': { 2568: 4, 2569: 7 },
  },
})
// NFR-04: Audit log ไม่เก็บข้อมูลส่วนบุคคล (ใช้เลขที่ใบสมัครแทนชื่อ)
export const logAudit = (actor: string, action: string, detail: string) => db.audits.unshift({ id: `audit-${db.auditSeq++}`, at: new Date().toISOString(), actor, action, detail })
// จำลองการส่งอีเมล (EI-02): เก็บใน outbox — เนื้อหาไม่ใส่ข้อมูลส่วนบุคคล/ไม่ใส่ข้อมูลใน URL
export const mail = (to: string[], subject: string, body: string) => { if (to.length) db.outbox.unshift({ id: `mail-${db.mailSeq++}`, at: new Date().toISOString(), to, subject, body }); db.outbox.length = Math.min(db.outbox.length, 200) }
