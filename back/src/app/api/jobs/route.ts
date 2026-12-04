import { NextResponse } from 'next/server'
import { db, logAudit, YEAR } from '@/lib/store'
import { who, canSee, shape, deptInfo } from '@/lib/auth'
import { assign, transition, loadOf, tick, markReturned } from '@/lib/flow'
import type { Application, Group, Level, SystemSettings, StaffAccount } from '@/lib/types'
const err = (m: string, s = 400) => NextResponse.json({ error: m }, { status: s })
const needLogin = () => err('เธเธฃเธธเธ“เธฒเน€เธเนเธฒเธชเธนเนเธฃเธฐเธเธ', 401)
const forbid = () => err('เนเธกเนเธกเธตเธชเธดเธ—เธเธดเน', 403)

export async function POST(req: Request) {
  const a = who(req); if (!a || a.role !== 'admin') return forbid()
  const { job } = await req.json()
  if (job === 'tick') { const n = tick(); logAudit(a.userId, 'เธ•เธฃเธงเธเธฃเธญเธเนเธเนเธเน€เธ•เธทเธญเธ', `${n} เธฃเธฒเธขเธเธฒเธฃ`); return NextResponse.json({ n }) }
  if (job === 'purge') { // FR-44: เธฅเธเธเนเธญเธกเธนเธฅเธชเนเธงเธเธเธธเธเธเธฅเน€เธกเธทเนเธญเธเธฃเธเธฃเธฐเธขเธฐเน€เธงเธฅเธฒเน€เธเนเธ (เธฃเธฐเธขเธฐเน€เธงเธฅเธฒเธฃเธญเธขเธทเธเธขเธฑเธ OI-09)
    const limit = Date.now() - db.settings.retentionMonths * 30 * 864e5; let n = 0
    for (const x of db.apps) if (['RETURNED', 'NOT_ACCEPTED', 'DISQUALIFIED', 'CANCELLED', 'WITHDRAWN', 'NO_SHOW'].includes(x.status) && x.name !== 'ลบข้อมูลแล้ว' && Date.parse(x.history.at(-1)?.at ?? '') < limit) { Object.assign(x, { name: 'ลบข้อมูลแล้ว', ownerId: 'deleted', email: '', phone: '', coordinator: '', coordinatorEmail: '', faculty: '', major: '', year: '', intro: '', skills: '', portfolioUrl: '', attachments: {}, letter: undefined, consentAt: '', noticeVersion: undefined, noticeAcknowledgedAt: undefined, consentOutcome: undefined, consentRevokedAt: undefined, ranks: [], startDate: '', endDate: '', reason: undefined, rejects: [], conduct: [], groupId: undefined }); for (const group of db.groups) group.appIds = group.appIds.filter(id => id !== x.id); n++ }
    for (const [ownerId, draft] of Object.entries(db.drafts)) if (Date.parse(draft.savedAt) < limit) { delete db.drafts[ownerId]; n++ }
    for (const group of db.groups) for (const invite of group.invitees ?? []) if (Date.parse(invite.expiresAt) < Date.now()) { invite.name = 'ลบข้อมูลแล้ว'; invite.email = ''; invite.token = ''; invite.revokedAt = invite.revokedAt ?? new Date().toISOString() }
    const mailLimit = Date.now() - 30 * 864e5; db.outbox = db.outbox.filter(item => Date.parse(item.at) >= mailLimit)
    logAudit(a.userId, 'เธฅเธเธเนเธญเธกเธนเธฅเธชเนเธงเธเธเธธเธเธเธฅเธเธฃเธเธเธณเธซเธเธ”', `${n} เธฃเธฒเธขเธเธฒเธฃ`); return NextResponse.json({ n })
  }
  return err('เนเธกเนเธฃเธนเนเธเธฑเธเธเธฒเธ')
}



