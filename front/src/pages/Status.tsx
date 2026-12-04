import { useCallback, useEffect, useState } from 'react'
import { api } from '../api'
import type { Application, ApplicantInput, Catalog, Page } from '../types'
import Timeline from '../components/Timeline'
import ApplicantDetail from '../components/ApplicantDetail'
import ApplicantForm from '../components/ApplicantForm'
import { STATUS, dt } from '../ui'

function Banner({ a }: { a: Application }) {
  const messages: Record<Application['status'], [string, string]> = {
    PENDING: ['wait', `รอพิจารณาโดยฝ่าย ${a.dept} — ความถนัดอันดับ ${a.rankIdx + 1}: ${a.ranks[a.rankIdx] ?? '-'}`],
    AWAIT_LETTER: ['ok', `ได้รับการตอบรับแล้ว — กรุณาส่งหนังสือส่งตัวภายใน ${dt(a.letterDue)}`],
    CONFIRMED: ['ok', 'ยืนยันสิทธิ์แล้ว — รอวันเริ่มฝึก'],
    TRAINING: ['ok', 'กำลังฝึกงาน'],
    RETURNED: ['ok', 'ฝึกงานเสร็จสิ้นและส่งตัวกลับแล้ว'],
    DISQUALIFIED: ['bad', `ตัดสิทธิ์: เอกสารไม่ครบตามกำหนด — ${a.reason ?? '-'}`],
    NOT_ACCEPTED: ['bad', `ไม่ได้รับการคัดเลือก — เหตุผล: ${a.reason ?? '-'}`],
    CANCELLED: ['bad', `ยกเลิก: ${a.reason ?? 'ไม่ได้ยืนยันสิทธิ์'}`],
    WITHDRAWN: ['', 'สละสิทธิ์แล้ว'],
    NO_SHOW: ['bad', 'บันทึกว่าไม่มารายงานตัว'],
  }
  return <div className={'rb ' + messages[a.status][0]}>{messages[a.status][1]}</div>
}

// หน้าสถานะใบสมัคร การส่งหนังสือส่งตัว การสละสิทธิ์ และการแก้ไขข้อมูลผู้สมัคร
export default function Status({ catalog, go }: { catalog: Catalog | null; go: (p: Page) => void }) {
  const [app, setApp] = useState<Application | null>(null)
  const [ready, setReady] = useState(false)
  const [edit, setEdit] = useState<ApplicantInput | null>(null)
  const [msg, setMsg] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const load = useCallback(async () => { const applications = await api.apps(); setApp(applications[applications.length - 1] ?? null); setReady(true) }, [])
  useEffect(() => { load() }, [load])
  const act = async (action: string, payload: Record<string, string | number> = {}, ask?: string) => {
    if (!app || (ask && !window.confirm(ask))) return
    try { setApp(await api.act(app.id, action, payload)); setMsg('') }
    catch (e) { setMsg((e as Error).message) }
  }
  const save = async () => {
    if (!app || !edit) return
    try { setApp(await api.update(app.id, { ...edit, ranks: edit.ranks.filter(Boolean) })); setEdit(null); setMsg('บันทึกข้อมูลแล้ว') }
    catch (e) { setMsg((e as Error).message) }
  }
  if (!ready) return <section className="pp on in"><p className="note">กำลังโหลดข้อมูล…</p></section>
  if (!app) return <section className="pp on in"><div className="card"><h2>ยังไม่มีใบสมัคร</h2><button className="btn" onClick={() => go('apply')}>สมัครฝึกงาน</button></div></section>
  const closed = ['NOT_ACCEPTED', 'DISQUALIFIED', 'WITHDRAWN', 'CANCELLED', 'RETURNED', 'NO_SHOW'].includes(app.status)
  const full = app.status === 'PENDING' && app.rankIdx === 0
  return (
    <section className="pp on in">
      <div className="card"><h2>สถานะใบสมัคร <span className="tag">{app.no}</span> <span className="tag">{STATUS[app.status]}</span></h2><Banner a={app} /><Timeline app={app} />
        {app.status === 'AWAIT_LETTER' && <div><label>อัปโหลดหนังสือส่งตัว (PDF / JPG / PNG)</label><input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={e => { const selected = e.target.files?.[0] ?? null; if (selected && selected.size > (catalog?.fileMaxMB ?? 5) * 1024 * 1024) { setMsg(`ไฟล์ต้องไม่เกิน ${catalog?.fileMaxMB ?? 5} MB`); setFile(null) } else { setFile(selected); setMsg('') } }} /><p><button className="btn ok" disabled={!file} onClick={async () => { if (!file) return; const data = await new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result).split(',')[1] ?? ''); reader.onerror = () => reject(new Error('อ่านไฟล์ไม่สำเร็จ')); reader.readAsDataURL(file) }); await act('upload-letter', { name: file.name, size: file.size, type: file.type, data }) }}>ส่งหนังสือส่งตัว</button></p></div>}
        {app.consentOutcome && !app.consentRevokedAt && <p><button className="btn o" onClick={async () => { if (!window.confirm('ยืนยันถอนความยินยอมเพิ่มเติม?')) return; try { setApp(await api.revokeConsent(app.id)); setMsg('ถอนความยินยอมเพิ่มเติมแล้ว') } catch (e) { setMsg((e as Error).message) } }}>ถอนความยินยอมเพิ่มเติม</button></p>}
        {['PENDING', 'AWAIT_LETTER', 'CONFIRMED'].includes(app.status) && <p><button className="btn o" onClick={() => act('withdraw', {}, 'ยืนยันการสละสิทธิ์? การดำเนินการนี้ไม่สามารถย้อนกลับได้')}>สละสิทธิ์</button></p>}
        {closed && app.status !== 'RETURNED' && <p><button className="btn" onClick={() => go('apply')}>สมัครรอบใหม่ด้วยอีเมลเดิม</button></p>}
        {msg && <p className="note" role="alert">{msg}</p>}
        <button className="btn o" onClick={load}>รีเฟรชสถานะ</button></div>
      <div className="card" style={{ marginTop: 16 }}><h2>ข้อมูลของฉัน {!closed && !edit && catalog && <button className="btn o" style={{ float: 'right' }} onClick={() => { setMsg(''); setEdit({ ...app }) }}>แก้ไขข้อมูล</button>}</h2>
        {edit && catalog ? <>
          <p className="note">{full ? 'แก้ไขได้ทุกช่อง เนื่องจากผู้พิจารณายังไม่ตัดสิน' : 'ขณะนี้แก้ไขได้เฉพาะอีเมล โทรศัพท์ และคำแนะนำตัว'}</p>
          <ApplicantForm catalog={catalog} v={edit} set={setEdit} lockCore={!full} />
          <p><button className="btn" onClick={save}>บันทึก</button> <button className="btn o" onClick={() => setEdit(null)}>ยกเลิก</button></p>
        </> : <ApplicantDetail app={app} />}
      </div>
    </section>
  )
}
