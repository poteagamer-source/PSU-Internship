import type { Application } from '../types'
import { STATUS, dt, dtt } from '../ui'
export default function ApplicantDetail({ app }: { app: Application }) {
  const attachmentLabels: Record<string, string> = { resume: 'Resume', institutionLetter: 'หนังสือจากสถาบัน', transcript: 'Transcript', activityHours: 'ชั่วโมงกิจกรรม' }
  const rows: [string, string][] = [
    ['เลขที่ใบสมัคร', app.no], ['รอบสมัคร', `รอบ ${app.applicationRound}`], ['ชื่อ-นามสกุล', app.name], ['สถาบัน', app.institution], ['ระดับ / ประเภท', `${app.level} • ${app.type}`],
    ['คณะ / สาขา / ชั้นปี', `${app.faculty || '-'} / ${app.major || '-'} / ปี ${app.year || '-'}`], ['อีเมล / โทรศัพท์', `${app.email} / ${app.phone}`],
    ['ผู้ประสานงานสถาบัน', `${app.coordinator || '-'} (${app.coordinatorEmail || '-'})`], ['ช่วงฝึก', `${dt(app.startDate)} ถึง ${dt(app.endDate)}`],
    ['ฝ่ายปัจจุบัน', app.dept], ['สถานะ', STATUS[app.status]], ['รับทราบ Privacy Notice', app.noticeAcknowledgedAt ? `${app.noticeVersion} • ${dtt(app.noticeAcknowledgedAt)}` : '-'],
    ['ความยินยอมเพิ่มเติม', app.consentOutcome === undefined ? '-' : app.consentOutcome ? 'ยินยอม' : `ไม่ยินยอม${app.consentRevokedAt ? ` (ถอนเมื่อ ${dtt(app.consentRevokedAt)})` : ''}`],
    ['หนังสือส่งตัว', app.letter ? `${app.letter.name} (${dt(app.letter.at)})` : '-'], ['ทักษะ', app.skills.split('|').filter(Boolean).join(', ')],
    ['Portfolio', app.portfolioUrl || '-'], ['แนะนำตัว', app.intro || '-'],
  ]
  return <>
    <div className="dg">{rows.map(([key, value]) => <div key={key}><small>{key}</small><div>{value || '-'}</div></div>)}</div>
    <h3 style={{ color: 'var(--pr)', marginBottom: 6 }}>เอกสารประกอบการสมัคร</h3>
    <div className="dg">{Object.entries(app.attachments ?? {}).map(([key, file]) => <div key={key}><small>{attachmentLabels[key] ?? key}</small><div>{file.data ? <a href={`data:${file.type};base64,${file.data}`} download={file.name}>{file.name}</a> : file.name}</div></div>)}{app.letter && <div><small>หนังสือส่งตัว</small><div>{app.letter.data ? <a href={`data:${app.letter.type};base64,${app.letter.data}`} download={app.letter.name}>{app.letter.name}</a> : app.letter.name}</div></div>}</div>
    <h3 style={{ color: 'var(--pr)', marginBottom: 6 }}>ความถนัดที่เลือก</h3><div>{app.ranks.map((rank, i) => <span key={rank + i} className={'tag' + (i === app.rankIdx && app.status === 'PENDING' ? ' cur' : '')} style={{ marginRight: 8 }}>อันดับ {i + 1}: {rank}</span>)}</div>
    <h3 style={{ color: 'var(--pr)', marginBottom: 6 }}>ประวัติการดำเนินการ</h3><div>{[...app.history].reverse().map((h, i) => <div className="hs" key={i}><small>{dtt(h.at)}</small> {h.text}</div>)}</div>
  </>
}
