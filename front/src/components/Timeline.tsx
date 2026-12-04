import type { Application } from '../types'
import { STATUS } from '../ui'
export const STEPS = ['ส่งใบสมัคร', 'รอพิจารณา', 'รอหนังสือส่งตัว', 'ยืนยันสิทธิ์แล้ว', 'กำลังฝึกงาน', 'ส่งตัวกลับแล้ว']
const IDX: Record<Application['status'], number> = { PENDING: 1, AWAIT_LETTER: 2, CONFIRMED: 3, TRAINING: 4, RETURNED: 5, NOT_ACCEPTED: -1, CANCELLED: -1, DISQUALIFIED: -1, WITHDRAWN: -1, NO_SHOW: -1 }
export default function Timeline({ app }: { app: Application | null }) {
  if (!app) return <div className="step cur"><div className="dot">!</div><div>ยังไม่มีใบสมัคร</div></div>
  const cur = IDX[app.status]
  if (cur < 0) return <div className="step cur"><div className="dot">!</div><div>{STATUS[app.status]}{app.reason && <><br /><small>เหตุผล: {app.reason}</small></>}</div></div>
  return <>{STEPS.map((t, i) => <div key={t} className={'step ' + (i < cur || cur === 5 ? 'done' : i === cur ? 'cur' : '')}><div className="dot">{i < cur ? '✓' : i + 1}</div><div>{t}<br /><small>{i === cur ? 'สถานะปัจจุบัน' : ''}</small></div></div>)}</>
}
