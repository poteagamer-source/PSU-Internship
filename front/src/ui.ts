import type { Status } from './types'
export const STATUS: Record<Status, string> = { PENDING: 'รอพิจารณา', AWAIT_LETTER: 'รอหนังสือส่งตัว', CONFIRMED: 'ยืนยันสิทธิ์แล้ว', TRAINING: 'กำลังฝึกงาน', RETURNED: 'ส่งตัวกลับแล้ว', NOT_ACCEPTED: 'ไม่รับ', CANCELLED: 'ยกเลิก: ไม่ยืนยันสิทธิ์', DISQUALIFIED: 'ตัดสิทธิ์: เอกสารไม่ครบตามกำหนด', WITHDRAWN: 'สละสิทธิ์', NO_SHOW: 'ไม่มารายงานตัว' }
export const ROLE_NAME: Record<string, string> = {
  student: 'นักศึกษา',
  coord: 'ผู้ประสานงานคณะ/สถาบัน',
  mentor: 'พี่เลี้ยง',
  head: 'หัวหน้าฝ่าย',
  admin: 'เจ้าหน้าที่ผู้ประสานงาน',
  hr: 'HR',
}
export const dt = (s?: string) => s ? new Date(s).toLocaleDateString('th-TH', { dateStyle: 'medium' }) : '-'
export const dtt = (s: string) => new Date(s).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' })
export const csv = (name: string, rows: (string | number)[][]) => {
  const body = '\ufeff' + rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n')
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([body], { type: 'text/csv;charset=utf-8' })); a.download = name; a.click()
}
export const ROLE_PAGE: Record<string, string> = { student: 'status', coord: 'coord', mentor: 'mentor', head: 'head', admin: 'staff', hr: 'hr' }

