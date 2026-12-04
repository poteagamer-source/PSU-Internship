import { useState } from 'react'
import { api } from '../api'
import type { AppFull, Catalog, Role } from '../types'
import ApplicantDetail from './ApplicantDetail'
const REASONS = ['จำนวนเต็ม', 'มีนักศึกษาจากสถาบันเดียวกันแล้ว', 'ทักษะไม่ตรงงาน', 'ระดับการศึกษาไม่ตรงลักษณะงาน', 'อื่น ๆ']
export default function AppPanel({ app, role, catalog, onChange, onClose }: { app: AppFull; role: Role; catalog: Catalog | null; onChange: (a: AppFull) => void; onClose: () => void }) {
  const [reason, setReason] = useState(REASONS[0]); const [note, setNote] = useState('')
  const [f, setF] = useState<Record<string, string>>({}); const [msg, setMsg] = useState('')
  const set = (k: string) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })
  const act = async (action: string, p: Record<string, string | number> = {}, ask?: string) => {
    if (ask && !window.confirm(ask)) return
    try { await api.act(app.id, action, p); onChange(await api.get(app.id)); setMsg('บันทึกแล้ว'); setF({}); setNote('') } catch (e) { setMsg((e as Error).message) }
  }
  const dept = catalog?.depts.find(d => d.name === app.dept); const st = app.status
  const reviewer = (role === 'mentor' || (role === 'head' && dept?.headReviews)) && st === 'PENDING'
  const other = catalog?.positions.filter(p => p.dept !== app.dept) ?? []
  return (
    <div className="card" style={{ marginTop: 16 }}><h2>รายละเอียดผู้สมัคร <button className="btn o" style={{ float: 'right' }} onClick={onClose}>ปิด</button></h2>
      {(role === 'mentor' || role === 'head') && app.ctx && <div className="info"><b>ข้อมูลช่วยพิจารณา</b> (ใช้ประกอบการตัดสินใจเท่านั้น ระบบไม่คัดกรองแทน)<br />ระดับ: {app.level} · ประเภท: {app.type} · สถาบัน: {app.institution}<br />นักศึกษาสถาบันเดียวกันในฝ่ายช่วงเวลาเดียวกัน: <b>{app.ctx.sameInstitutionNow}</b> คน · เคยส่งนักศึกษามาแล้ว (รวม): <b>{app.ctx.instHistoryTotal}</b> คน</div>}
      <ApplicantDetail app={app} />
      {role === 'admin' && st === 'DISQUALIFIED' && <div className="info"><b>ตัดสิทธิ์</b><p>{app.reason}</p><label>เหตุผลในการคืนสิทธิ์ (ต้องระบุ)</label><input value={f.reinstateReason ?? ''} onChange={set('reinstateReason')} /><p><button className="btn" disabled={(f.reinstateReason ?? '').trim().length < 5} onClick={() => act('reinstate-incomplete', { reason: f.reinstateReason ?? '' }, 'ยืนยันคืนสิทธิ์และเริ่มกำหนดส่งเอกสารใหม่?')}>คืนสิทธิ์และกำหนดส่งเอกสารใหม่</button></p></div>}
      {role === 'head' && st === 'PENDING' && !dept?.headReviews && <p className="note">ฝ่ายนี้ (ชั้น {dept?.floor}) พี่เลี้ยงเป็นผู้พิจารณา</p>}
      {reviewer && <div style={{ marginTop: 14 }}><label>เหตุผลเมื่อปฏิเสธ (บังคับ)</label><select value={reason} onChange={e => setReason(e.target.value)}>{REASONS.map(r => <option key={r}>{r}</option>)}</select><input placeholder={reason === 'อื่น ๆ' ? 'ระบุเหตุผล' : 'หมายเหตุเพิ่มเติม (ถ้ามี)'} value={note} onChange={e => setNote(e.target.value)} style={{ marginTop: 6 }} />
        <p><button className="btn ok" onClick={() => act('accept')}>รับ</button> <button className="btn bad" onClick={() => act('reject', { reason: reason === 'อื่น ๆ' ? note : note ? `${reason}: ${note}` : reason })}>ปฏิเสธ</button></p></div>}
      {(role === 'head' || role === 'admin') && st === 'CONFIRMED' && dept?.needAccess && !app.cardConfirmedBy && <p><button className="btn" onClick={() => act('confirm-card')}>ยืนยันรายชื่อทำบัตร</button></p>}
      {role === 'admin' && <div style={{ marginTop: 14 }}>
        {(st === 'AWAIT_LETTER' || st === 'CONFIRMED') && <div className="row"><div><label>วันที่ตอบรับกลับสถานศึกษา</label><input type="date" value={f.date ?? ''} onChange={set('date')} /></div><div><label>ช่องทาง</label><select value={f.channel ?? ''} onChange={set('channel')}><option value="">เลือก</option><option>แบบตอบรับของสถานศึกษา</option><option>ลิงก์ของสถานศึกษา</option></select></div><div><label>ไฟล์แบบตอบรับที่ลงนามแล้ว</label><input type="file" onChange={e => setF({ ...f, file: e.target.files?.[0]?.name ?? '' })} /></div><div><label>&nbsp;</label><button className="btn o w" onClick={() => act('reply', { date: f.date ?? '', channel: f.channel ?? '', file: f.file ?? '' })}>บันทึกการตอบรับ</button></div></div>}
        {st === 'CONFIRMED' && <p>{dept?.needAccess && <button className="btn o" disabled={!app.cardConfirmedBy || !!app.sentToHR} onClick={() => act('send-hr')}>{app.sentToHR ? 'ส่งข้อมูลให้ HR แล้ว' : 'ส่งข้อมูลให้ HR'}</button>} <button className="btn ok" onClick={() => act('start', {}, 'บันทึกว่ามารายงานตัวและเริ่มฝึกงาน?')}>มารายงานตัว</button> <button className="btn bad" onClick={() => act('no-show', {}, 'ยืนยันบันทึก "ไม่มารายงานตัว"? ย้อนกลับไม่ได้')}>ไม่มารายงานตัว</button></p>}
        {st === 'TRAINING' && <div className="row"><div>{dept?.needAccess && <button className="btn o w" disabled={app.cardReturned} onClick={() => act('card-returned')}>{app.cardReturned ? 'คืนบัตรแล้ว' : 'บันทึกคืนบัตร'}</button>}</div><div><input placeholder="เลขที่หนังสือส่งตัวกลับ" value={f.no ?? ''} onChange={set('no')} /></div><div><input type="date" value={f.rd ?? ''} onChange={set('rd')} /></div><div><button className="btn w" onClick={() => act('return-letter', { no: f.no ?? '', date: f.rd ?? '' })}>บันทึกส่งตัวกลับ</button></div></div>}
      </div>}
      {st === 'TRAINING' && ['admin', 'mentor', 'head'].includes(role) && <div className="row" style={{ marginTop: 10 }}><div><label>ย้ายไปฝ่ายอื่น (แจ้ง HR ขอสิทธิ์เพิ่ม)</label><select value={f.position ?? ''} onChange={set('position')}><option value="">เลือกความถนัด/ฝ่าย</option>{other.map(p => <option key={p.name} value={p.name}>{p.name} · {p.dept}</option>)}</select></div><div><label>&nbsp;</label><button className="btn o w" onClick={() => act('transfer', { position: f.position ?? '' }, 'ยืนยันการย้ายฝ่าย?')}>บันทึกการย้าย</button></div></div>}
      {['admin', 'mentor', 'head'].includes(role) && <div style={{ marginTop: 14 }}><h3 style={{ color: 'var(--pr)', marginBottom: 6 }}>บันทึกความประพฤติ (รายบุคคล)</h3>
        {app.conduct.map((c, i) => !c.removed && <div className="hs" key={i}><small>{c.by}</small>{c.text} <button className="staff-action danger" onClick={() => act('conduct-remove', { index: i })}>ถอนรายการ</button></div>)}
        <div className="row"><input placeholder="เพิ่มบันทึก" value={f.text ?? ''} onChange={set('text')} /><button className="btn o" onClick={() => act('conduct', { text: f.text ?? '' })}>เพิ่ม</button></div></div>}
      {msg && <p className="note" role="status">{msg}</p>}
    </div>
  )
}
