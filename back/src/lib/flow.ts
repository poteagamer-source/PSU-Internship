import type { Application, StaffRole } from './types'
import { POSITIONS } from '@/data/catalog'
import { db, mail } from './store'
import { deptInfo, type Actor } from './auth'
const DAY = 864e5
const now = () => new Date().toISOString()
const addDays = (d: number) => new Date(Date.now() + d * DAY).toISOString()
const addBusinessDays = (days: number) => { const d = new Date(); let count = 0; while (count < days) { d.setDate(d.getDate() + 1); if (d.getDay() !== 0 && d.getDay() !== 6) count++ } return d.toISOString() }
export const log = (a: Application, text: string) => a.history.push({ at: now(), text })
const emailsOf = (dept: string, roles: StaffRole[]) => db.staff.filter(s => s.active && s.roles.some(r => roles.includes(r)) && (s.department === dept || roles.includes('hr') || roles.includes('admin'))).map(s => s.email)
const adminMail = () => db.staff.filter(s => s.active && s.roles.includes('admin')).map(s => s.email)
const hrMail = () => db.staff.filter(s => s.active && s.roles.includes('hr')).map(s => s.email)
const needAccess = (d: string) => !!deptInfo(d)?.needAccess
export const loadOf = (id: string) => db.apps.filter(a => (a.assignedMentorId === id || (!a.assignedMentorId && a.decidedById === id)) && ['PENDING', 'AWAIT_LETTER', 'CONFIRMED', 'TRAINING'].includes(a.status)).length

function canReview(app: Application, actor: Actor) {
  const s = actor.staff; if (!s || s.department !== app.dept) return false
  if (actor.role === 'mentor') return s.roles.includes('mentor') && (app.assignedMentorId ? app.assignedMentorId === s.id : (!s.positions.length || s.positions.includes(app.ranks[app.rankIdx])))
  if (actor.role === 'head') return s.roles.includes('head') && s.department === app.dept
  return false
}
// FR-06/FR-09: เธชเนเธเนเธเธชเธกเธฑเธเธฃเน€เธเนเธฒเธเนเธฒเธขเธ•เธฒเธกเธเธงเธฒเธกเธ–เธเธฑเธ”เธฅเธณเธ”เธฑเธ idx (เธเธฑเธเน€เธเนเธเธฃเธญเธเธ—เธตเน 1) + เนเธเนเธเธเธนเนเธเธดเธเธฒเธฃเธ“เธฒ
export function assign(app: Application, idx: number) {
  const pos = app.ranks[idx]; app.rankIdx = idx; app.dept = POSITIONS.find(p => p.name === pos)?.dept ?? ''
  app.decidedBy = undefined; app.decidedById = undefined; app.decidedByRole = undefined; app.assignedMentorId = undefined; app.cardConfirmedBy = undefined; app.cardConfirmedById = undefined; app.sentToHR = undefined; app.letter = undefined; app.letterDue = undefined
  const eligible = db.staff.filter(s => s.active && s.roles.includes('mentor') && s.department === app.dept && (!s.positions.length || s.positions.includes(pos)) && loadOf(s.id) < s.capacity).sort((a, b) => loadOf(a.id) - loadOf(b.id) || a.id.localeCompare(b.id))
  if (!eligible.length) { app.status = 'PENDING'; app.assignedMentorId = undefined; app.round = 1; app.dueAt = undefined; log(app, `เธขเธฑเธเนเธกเนเธกเธตเธเธตเนเน€เธฅเธตเนเธขเธเธงเนเธฒเธเนเธ ${app.dept}`); mail(adminMail(), `เธเธฑเธ”เธชเธฃเธฃเธเธตเนเน€เธฅเธตเนเธขเธเนเธกเนเนเธ”เน ${app.no}`, `เธ•เธณเนเธซเธเนเธ ${pos} เธขเธฑเธเนเธกเนเธกเธตเธเธตเนเน€เธฅเธตเนเธขเธเธงเนเธฒเธ เธเธฃเธธเธ“เธฒเธเธฑเธ”เธเธฒเธฃเนเธเธชเธกเธฑเธเธฃ`); return }
  app.assignedMentorId = eligible[0].id
  app.status = 'PENDING'; app.round = 1; app.dueAt = addDays(db.settings.reviewDays)
  log(app, `เธชเนเธเนเธเธชเธกเธฑเธเธฃเนเธ ${app.dept} (เธเธงเธฒเธกเธ–เธเธฑเธ”เธญเธฑเธเธ”เธฑเธ ${idx + 1}: ${pos}) เธฃเธญเธเธดเธเธฒเธฃเธ“เธฒ`)
  mail(emailsOf(app.dept, deptInfo(app.dept)?.headReviews ? ['mentor', 'head'] : ['mentor']), `เนเธเธชเธกเธฑเธเธฃ ${app.no} เธฃเธญเธเธดเธเธฒเธฃเธ“เธฒ`, `เธกเธตเนเธเธชเธกเธฑเธเธฃเธฃเธญเธเธดเธเธฒเธฃเธ“เธฒ (เธฃเธญเธเธ—เธตเน 1) เธเธฃเธธเธ“เธฒเน€เธเนเธฒเธชเธนเนเธฃเธฐเธเธ`)
}
// FR-09: เธเนเธฒเธขเธเธเธดเน€เธชเธ โ’ เธเนเธฒเธขเธเธงเธฒเธกเธ–เธเธฑเธ”เธ–เธฑเธ”เนเธ / เธ—เธธเธเธเนเธฒเธขเนเธกเนเธฃเธฑเธ โ’ "เนเธกเนเธฃเธฑเธ" (เน€เธเธทเนเธญเธเนเธเธชเนเธเธ•เนเธญเธฃเธญเธขเธทเธเธขเธฑเธ OI-05)
function reject(app: Application, reason: string, by: string) {
  app.rejects.push({ rank: app.ranks[app.rankIdx], reason, by, at: now() })
  log(app, `${app.dept} เนเธกเนเธฃเธฑเธ (${reason})`)
  if (app.rankIdx + 1 < app.ranks.length) assign(app, app.rankIdx + 1)
  else { app.status = 'NOT_ACCEPTED'; app.reason = reason; app.dueAt = undefined; log(app, 'เธ—เธธเธเธเนเธฒเธขเธ—เธตเนเน€เธฅเธทเธญเธเนเธกเนเธฃเธฑเธ เธขเธเน€เธฅเธดเธเธเธฒเธฃเธชเธกเธฑเธเธฃ'); mail([app.email], `เธเธฅเธเธฒเธฃเธชเธกเธฑเธเธฃ ${app.no}`, `เธเธญเธญเธ เธฑเธข เนเธเธชเธกเธฑเธเธฃเนเธกเนเนเธ”เนเธฃเธฑเธเธเธฒเธฃเธเธฑเธ”เน€เธฅเธทเธญเธ เน€เธซเธ•เธธเธเธฅ: ${reason}`) }
}
export function markReturned(app: Application, no: string, date: string) {
  if (app.status !== 'TRAINING') throw new Error('เธ”เธณเน€เธเธดเธเธเธฒเธฃเนเธกเนเนเธ”เนเนเธเธชเธ–เธฒเธเธฐเธเธฑเธเธเธธเธเธฑเธ')
  if (needAccess(app.dept) && !app.cardReturned) throw new Error('เธ•เนเธญเธเธเธฑเธเธ—เธถเธเธเธฒเธฃเธเธทเธเธเธฑเธ•เธฃเธเนเธญเธ')
  app.returnLetter = { no, date }; app.status = 'RETURNED'; log(app, `เธชเนเธเธ•เธฑเธงเธเธฅเธฑเธเนเธฅเนเธง เธซเธเธฑเธเธชเธทเธญเน€เธฅเธเธ—เธตเน ${no} เธฅเธเธงเธฑเธเธ—เธตเน ${date}`)
}
const FILE_OK = /\.(pdf|jpe?g|png)$/i
// State machine เธ•เธฒเธก SRS 3.3.2 โ€” เธเธทเธเธเนเธฒ application เธซเธฃเธทเธญ throw error เธ เธฒเธฉเธฒเนเธ—เธข
export function transition(app: Application, actor: Actor, action: string, p: Record<string, string | number> = {}): Application {
  function bad(m = 'เธ”เธณเน€เธเธดเธเธเธฒเธฃเนเธกเนเนเธ”เนเนเธเธชเธ–เธฒเธเธฐเธเธฑเธเธเธธเธเธฑเธ'): never { throw new Error(m) }
  const { role } = actor, st = app.status, by = actor.staff?.name ?? role
  const owner = role === 'student' || role === 'coord'
  if (owner && app.ownerId !== actor.userId) bad('เนเธกเนเธกเธตเธชเธดเธ—เธเธดเน')
  const str = (k: string) => String(p[k] ?? '').trim()
  switch (action) {
    case 'withdraw': // OI-19: เธเนเธญเธชเธกเธกเธ•เธด โ€” เธชเธฅเธฐเธชเธดเธ—เธเธดเนเนเธ”เนเธเนเธญเธเน€เธฃเธดเนเธกเธเธถเธ
      if (!owner || !['PENDING', 'AWAIT_LETTER', 'CONFIRMED'].includes(st)) bad()
      app.status = 'WITHDRAWN'; log(app, 'เธเธฑเธเธจเธถเธเธฉเธฒเนเธเนเธเธชเธฅเธฐเธชเธดเธ—เธเธดเน'); break
    case 'upload-letter': { // FR-12 (เธเธเธดเธ”/เธเธเธฒเธ”เนเธเธฅเน OI-07 เนเธเนเธเนเธฒเธ•เธฑเนเธเธ•เนเธ)
      if (!owner || st !== 'AWAIT_LETTER') bad()
      if (!FILE_OK.test(str('name'))) bad('เธฃเธญเธเธฃเธฑเธเน€เธเธเธฒเธฐเนเธเธฅเน PDF, JPG, PNG')
      if (Number(p.size) > db.settings.fileMaxMB * 1048576) bad(`เนเธเธฅเนเธ•เนเธญเธเธกเธตเธเธเธฒเธ”เนเธกเนเน€เธเธดเธ ${db.settings.fileMaxMB} MB`)
      const data = str('data'), type = str('type'), allowed: Record<string, string> = { 'application/pdf': 'JVBERi0', 'image/jpeg': '/9j/', 'image/png': 'iVBORw0KGgo' }
      const decodedLength = Math.floor(data.length * 3 / 4) - (data.endsWith('==') ? 2 : data.endsWith('=') ? 1 : 0)
      if (!allowed[type] || !data.startsWith(allowed[type]) || decodedLength !== Number(p.size)) bad('ข้อมูลไฟล์ไม่ถูกต้องหรือไม่ใช่ PDF, JPG, PNG')
      app.letter = { name: str('name'), at: now(), size: Number(p.size), type, data }; app.status = 'CONFIRMED'; app.letterDue = undefined; log(app, 'เธชเนเธเธซเธเธฑเธเธชเธทเธญเธชเนเธเธ•เธฑเธงเนเธฅเนเธง เธขเธทเธเธขเธฑเธเธชเธดเธ—เธเธดเน'); break }
    case 'accept':
      if (!['mentor', 'head'].includes(role) || st !== 'PENDING') bad('เนเธเธชเธกเธฑเธเธฃเธเธตเนเธ–เธนเธเธเธดเธเธฒเธฃเธ“เธฒเนเธฅเนเธงเธซเธฃเธทเธญเนเธกเนเธญเธขเธนเนเนเธเธชเธ–เธฒเธเธฐเธฃเธญเธเธดเธเธฒเธฃเธ“เธฒ') // FR-11
      if (!canReview(app, actor)) bad('เนเธกเนเธกเธตเธชเธดเธ—เธเธดเนเธเธดเธเธฒเธฃเธ“เธฒเนเธเธชเธกเธฑเธเธฃเธเธตเน')
      app.status = 'AWAIT_LETTER'; app.decidedBy = by; app.decidedById = actor.userId; app.decidedByRole = role as StaffRole; app.dueAt = undefined; app.letterDue = addDays(db.settings.letterDays)
      mail([app.email], `เธเธฅเธเธฒเธฃเธชเธกเธฑเธเธฃ ${app.no}`, `เนเธเธชเธกเธฑเธเธฃเนเธ”เนเธฃเธฑเธเธเธฒเธฃเธ•เธญเธเธฃเธฑเธเนเธ”เธข${by} เธเธฃเธธเธ“เธฒเธชเนเธเธซเธเธฑเธเธชเธทเธญเธชเนเธเธ•เธฑเธงเธเนเธฒเธเธฃเธฐเธเธเธ เธฒเธขเนเธ ${db.settings.letterDays} เธงเธฑเธ`)
      log(app, `${by} เธ•เธญเธเธฃเธฑเธ เธฃเธญเธซเธเธฑเธเธชเธทเธญเธชเนเธเธ•เธฑเธง`); mail(app.email ? [app.email] : [], `เธเธฅเธเธฒเธฃเธชเธกเธฑเธเธฃ ${app.no}`, `เนเธ”เนเธฃเธฑเธเธเธฒเธฃเธ•เธญเธเธฃเธฑเธ เธเธฃเธธเธ“เธฒเธชเนเธเธซเธเธฑเธเธชเธทเธญเธชเนเธเธ•เธฑเธงเธเนเธฒเธเธฃเธฐเธเธเธ เธฒเธขเนเธ ${db.settings.letterDays} เธงเธฑเธ`); break
    case 'reject':
      if (!['mentor', 'head'].includes(role) || st !== 'PENDING') bad('เนเธเธชเธกเธฑเธเธฃเธเธตเนเธ–เธนเธเธเธดเธเธฒเธฃเธ“เธฒเนเธฅเนเธงเธซเธฃเธทเธญเนเธกเนเธญเธขเธนเนเนเธเธชเธ–เธฒเธเธฐเธฃเธญเธเธดเธเธฒเธฃเธ“เธฒ')
      if (!canReview(app, actor)) bad('เนเธกเนเธกเธตเธชเธดเธ—เธเธดเนเธเธดเธเธฒเธฃเธ“เธฒเนเธเธชเธกเธฑเธเธฃเธเธตเน')
      if (!str('reason')) bad('เธเธฃเธธเธ“เธฒเธฃเธฐเธเธธเน€เธซเธ•เธธเธเธฅเธ—เธตเนเธเธเธดเน€เธชเธ') // BR-03 / AC-02
      reject(app, str('reason'), by); break
    case 'confirm-card': { // FR-18: เธซเธฑเธงเธซเธเนเธฒเธเนเธฒเธขเธขเธทเธเธขเธฑเธเธฃเธฒเธขเธเธทเนเธญเธ—เธณเธเธฑเธ•เธฃ
      const ok = role === 'head' && actor.staff?.department === app.dept
      if (!ok || st !== 'CONFIRMED') bad(); if (!needAccess(app.dept)) bad('เธเนเธฒเธขเธเธตเนเนเธกเนเธ•เนเธญเธเธเธญเธชเธดเธ—เธเธดเนเน€เธเนเธฒเธญเธญเธ')
      if (role !== 'head') bad('เธซเธฑเธงเธซเธเนเธฒเธเนเธฒเธขเน€เธ—เนเธฒเธเธฑเนเธเธ—เธตเนเธขเธทเธเธขเธฑเธเธฃเธฒเธขเธเธทเนเธญเธ—เธณเธเธฑเธ•เธฃเนเธ”เน')
      app.cardConfirmedBy = by; app.cardConfirmedById = actor.userId; log(app, `${by} เธขเธทเธเธขเธฑเธเธฃเธฒเธขเธเธทเนเธญเธ—เธณเธเธฑเธ•เธฃ`); break }
    case 'send-hr': // FR-18/BR-08: เน€เธเธเธฒเธฐเธเธฑเนเธเธ—เธตเนเธ•เนเธญเธเธเธญเธชเธดเธ—เธเธดเน เนเธฅเธฐเธขเธทเธเธขเธฑเธเธชเธดเธ—เธเธดเนเนเธฅเนเธง
      if (role !== 'admin' || st !== 'CONFIRMED') bad(); if (!needAccess(app.dept)) bad('เธเนเธฒเธขเธเธตเนเนเธกเนเธ•เนเธญเธเธเธญเธชเธดเธ—เธเธดเนเน€เธเนเธฒเธญเธญเธ (เธเธฑเนเธ 1)'); if (!app.cardConfirmedBy) bad('เธซเธฑเธงเธซเธเนเธฒเธเนเธฒเธขเธขเธฑเธเนเธกเนเธขเธทเธเธขเธฑเธเธฃเธฒเธขเธเธทเนเธญ')
      app.sentToHR = now(); log(app, 'เธชเนเธเธเนเธญเธกเธนเธฅเธ—เธณเธเธฑเธ•เธฃเนเธซเน HR'); mail(hrMail(), `เธเธญเธ—เธณเธเธฑเธ•เธฃ ${app.no}`, `เธกเธตเธฃเธฒเธขเธเธทเนเธญเนเธซเธกเนเธชเธณเธซเธฃเธฑเธเธ—เธณเธเธฑเธ•เธฃ เน€เธเนเธฒเธชเธนเนเธฃเธฐเธเธเน€เธเธทเนเธญเธ”เธฒเธงเธเนเนเธซเธฅเธ” (เน€เธงเธฅเธฒเน€เธเนเธฒเธญเธญเธ 08.30-17.00 เธ.)`); break
    case 'start': if (role !== 'admin' || st !== 'CONFIRMED') bad(); app.status = 'TRAINING'; log(app, 'เธกเธฒเธฃเธฒเธขเธเธฒเธเธ•เธฑเธง เน€เธฃเธดเนเธกเธเธถเธเธเธฒเธ'); break
    case 'no-show': // FR-19
      if (role !== 'admin' || st !== 'CONFIRMED') bad(); app.status = 'NO_SHOW'; log(app, 'เนเธกเนเธกเธฒเธฃเธฒเธขเธเธฒเธเธ•เธฑเธง')
      if (app.sentToHR) mail(hrMail(), `เธ—เธณเธฅเธฒเธขเธเธฑเธ•เธฃ ${app.no}`, `เธเธฑเธเธจเธถเธเธฉเธฒเนเธกเนเธกเธฒเธฃเธฒเธขเธเธฒเธเธ•เธฑเธง เธเธฃเธธเธ“เธฒเธ—เธณเธฅเธฒเธขเธเธฑเธ•เธฃเธ—เธตเนเธเธฑเธ”เธ—เธณเนเธงเน`); break
    case 'transfer': { // FR-34
      const to = POSITIONS.find(x => x.name === str('position'))
      const ok = role === 'admin' || (['mentor', 'head'].includes(role) && actor.staff?.department === app.dept)
      if (!ok || st !== 'TRAINING') bad(); if (!to || to.dept === app.dept) bad('เน€เธฅเธทเธญเธเธเธงเธฒเธกเธ–เธเธฑเธ”เธเธญเธเธเนเธฒเธขเธญเธทเนเธ')
      const from = app.dept; app.transfers.push({ from, to: to.dept, at: now() }); app.dept = to.dept; app.ranks[app.rankIdx] = to.name
      log(app, `เธขเนเธฒเธขเธเธฒเธ ${from} เนเธ ${to.dept}`)
      if (needAccess(to.dept)) mail(hrMail(), `เธเธญเน€เธเธดเนเธกเธชเธดเธ—เธเธดเน ${app.no}`, `เธเธฑเธเธจเธถเธเธฉเธฒเธขเนเธฒเธขเนเธ ${to.dept} (เธเธฑเนเธ ${deptInfo(to.dept)?.floor}) เธเธญเน€เธเธดเนเธกเธชเธดเธ—เธเธดเนเน€เธเนเธฒเธญเธญเธ`); break }
    case 'card-returned': if (role !== 'admin' || st !== 'TRAINING') bad(); app.cardReturned = true; log(app, 'เธเธฑเธเธ—เธถเธเธเธฒเธฃเธเธทเธเธเธฑเธ•เธฃเนเธฅเนเธง'); break // FR-35
    case 'return-letter': if (role !== 'admin') bad(); if (!str('no') || !str('date')) bad('เธเธฃเธญเธเน€เธฅเธเธ—เธตเนเนเธฅเธฐเธงเธฑเธเธ—เธตเนเธซเธเธฑเธเธชเธทเธญ'); markReturned(app, str('no'), str('date')); break // FR-22
    case 'reply': // FR-14
      if (role !== 'admin') bad(); if (!str('date') || !str('channel')) bad('เธเธฃเธญเธเธงเธฑเธเธ—เธตเนเนเธฅเธฐเธเนเธญเธเธ—เธฒเธเธ•เธญเธเธฃเธฑเธ')
      app.reply = { date: str('date'), channel: str('channel'), file: str('file') }; log(app, `เธเธฑเธเธ—เธถเธเธเธฒเธฃเธ•เธญเธเธฃเธฑเธเธเธฅเธฑเธเธชเธ–เธฒเธเธจเธถเธเธฉเธฒ (${str('channel')})`); break
    case 'conduct': // FR-36 (เธฃเธฐเธ”เธฑเธเธเธธเธเธเธฅ โ€” OI-12 เธฃเธญเธขเธทเธเธขเธฑเธ)
      if (!['admin', 'mentor', 'head'].includes(role) || !str('text')) bad('เธเธฃเธญเธเธเนเธญเธเธงเธฒเธกเธเธฑเธเธ—เธถเธ'); app.conduct.push({ by, at: now(), text: str('text') }); break
    case 'conduct-remove': { const c = app.conduct[Number(p.index)]; if (!c || !['admin', 'mentor', 'head'].includes(role)) bad(); c.removed = true; break }
    default: bad('เนเธกเนเธฃเธนเนเธเธฑเธเธเธณเธชเธฑเนเธ')
  }
  return app
}
// เธเธฒเธเธ•เธฃเธงเธเธ•เธฒเธกเน€เธงเธฅเธฒ (FR-10, FR-13, FR-17, FR-21, FR-35, FR-39) โ€” เน€เธฃเธตเธขเธเธเธฒเธ /api/jobs (เธเธญเธเธเธฃเธดเธเนเธเน cron)
export function tick() {
  const t = Date.now(), s = db.settings; let n = 0
  for (const a of db.apps) {
    if (a.status === 'PENDING' && a.dueAt && Date.parse(a.dueAt) <= t) {
      if (a.round === 1) { a.round = 2; a.dueAt = addBusinessDays(s.reviewDays); log(a, 'เธฃเธฐเธเธเน€เธ•เธทเธญเธเธเธนเนเธเธดเธเธฒเธฃเธ“เธฒ เธฃเธญเธเธ—เธตเน 2'); mail([...(a.assignedMentorId ? db.staff.filter(u => u.id === a.assignedMentorId).map(u => u.email) : []), ...emailsOf(a.dept, deptInfo(a.dept)?.headReviews ? ['head'] : [])], `เน€เธ•เธทเธญเธเธฃเธญเธเธ—เธตเน 2: เนเธเธชเธกเธฑเธเธฃ ${a.no}`, 'เนเธเธชเธกเธฑเธเธฃเธขเธฑเธเนเธกเนเนเธ”เนเธฃเธฑเธเธเธฒเธฃเธเธดเธเธฒเธฃเธ“เธฒ'); n++ }
      else { reject(a, 'เนเธกเนเธเธดเธเธฒเธฃเธ“เธฒเธ เธฒเธขเนเธเธเธณเธซเธเธ”', 'เธฃเธฐเธเธ'); n++ } // BR-04
      a.status = 'DISQUALIFIED'; a.reason = 'ไม่ส่งหนังสือส่งตัวภายในกำหนด'; a.letterDue = undefined; log(a, 'ตัดสิทธิ์: ไม่ส่งหนังสือส่งตัวภายในกำหนด'); mail([a.email], `แจ้งตัดสิทธิ์ใบสมัคร ${a.no}`, 'ระบบตัดสิทธิ์ใบสมัครเนื่องจากไม่ส่งหนังสือส่งตัวภายในกำหนด'); n++ // FR-APP-09
    } else if (a.status === 'CONFIRMED' && !a.remindedStart && needAccess(a.dept) && !a.cardConfirmedBy && Date.parse(a.startDate) - t <= s.startRemindDays * DAY) {
      a.remindedStart = true; log(a, 'เธฃเธฐเธเธเน€เธ•เธทเธญเธเธขเธทเธเธขเธฑเธเธฃเธฒเธขเธเธทเนเธญเธ—เธณเธเธฑเธ•เธฃ'); mail([...emailsOf(a.dept, ['head']), ...adminMail()], `เธขเธทเธเธขเธฑเธเธฃเธฒเธขเธเธทเนเธญเธ—เธณเธเธฑเธ•เธฃ ${a.no}`, `เนเธเธฅเนเธงเธฑเธเน€เธฃเธดเนเธกเธเธถเธ เธเธฃเธธเธ“เธฒเธขเธทเธเธขเธฑเธเธฃเธฒเธขเธเธทเนเธญเนเธซเน HR`); n++
    } else if (a.status === 'TRAINING') {
      const end = Date.parse(a.endDate)
      if (!a.remindedEnd && end - t <= s.endRemindDays * DAY) { a.remindedEnd = true; mail(adminMail(), `เนเธเธฅเนเธเธเธเธฒเธฃเธเธถเธ ${a.no}`, 'เน€เธ•เธฃเธตเธขเธกเธญเธญเธเธซเธเธฑเธเธชเธทเธญเธชเนเธเธ•เธฑเธงเธเธฅเธฑเธ'); n++ }
      if (!a.remindedReturn && end + DAY <= t) { a.remindedReturn = true; mail([...hrMail(), ...emailsOf(a.dept, ['head'])], `เธเธทเธเธเธฑเธ•เธฃ ${a.no}`, 'เธเธฑเธเธจเธถเธเธฉเธฒเธเธถเธเธเธฃเธเนเธฅเนเธง เธเธฃเธธเธ“เธฒเธเธณเธเธฑเธ•เธฃเธกเธฒเธเธทเธ'); n++ }
    }
  }
  for (const g of db.groups) if (!g.replied && !g.replyReminded && Date.parse(g.replyDue) - t <= s.replyRemindDays * DAY) { g.replyReminded = true; mail(adminMail(), `เนเธเธฅเนเธเธณเธซเธเธ”เธ•เธญเธเธเธฅเธฑเธเธชเธ–เธฒเธเธจเธถเธเธฉเธฒ (${g.letterNo})`, `เธซเธเธฑเธเธชเธทเธญเน€เธฅเธเธ—เธตเน ${g.letterNo} เนเธเธฅเนเธ–เธถเธเธเธณเธซเธเธ”เธ•เธญเธเธเธฅเธฑเธ`); n++ }
  return n
}

