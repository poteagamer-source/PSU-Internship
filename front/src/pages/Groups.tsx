import { useEffect, useState } from 'react'
import { api } from '../api'
import type { Catalog, Group, Level } from '../types'
import { dt } from '../ui'

const blank = { institution: '', letterNo: '', letterDate: '', startDate: '', endDate: '', level: 'ป.ตรี' as Level, type: 'ฝึกงาน', dept: '', replyDue: '', fileName: '', students: '' }

// จัดการคำขอฝึกงานแบบกลุ่ม หนังสือขอความอนุเคราะห์ และคำเชิญผู้สมัคร
export default function Groups({ catalog, admin }: { catalog: Catalog | null; admin: boolean }) {
  const [list, setList] = useState<Group[]>([])
  const [f, setF] = useState(blank)
  const [msg, setMsg] = useState('')
  const [ret, setRet] = useState<Record<string, { no: string; date: string }>>({})
  const load = () => api.groups().then(setList).catch(e => setMsg(e.message))
  useEffect(() => { load() }, [])
  const s = (k: keyof typeof blank) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })
  const save = async () => {
    try { await api.createGroup({ ...f, students: f.students.split('\n') }); setF(blank); setMsg('บันทึกกลุ่มและส่งคำเชิญสมาชิกทางอีเมลแล้ว'); load() }
    catch (e) { setMsg((e as Error).message) }
  }
  const draft = (g: Group) => `เรียน ${g.institution}\nอ้างถึงหนังสือเลขที่ ${g.letterNo} ลงวันที่ ${dt(g.letterDate)}\nขอส่งตัวนักศึกษาระดับ ${g.level} จำนวน ${g.appIds.length} คน เข้าฝึกงานระหว่างวันที่ ${dt(g.startDate)} ถึง ${dt(g.endDate)}\nกำหนดส่งตัวกลับวันที่ ${(() => { const d = new Date(g.endDate); d.setDate(d.getDate() + 1); return dt(d.toISOString()) })()}`

  return (
    <section className="staff-page">
      <div className="card staff-panel">
        <div className="staff-heading"><div><span className="eyebrow">หนังสือขอความอนุเคราะห์</span><h2>บันทึกคำขอกลุ่ม</h2></div></div>
        <div className="row">
          <div><label>สถาบัน</label><input list="inst" value={f.institution} onChange={s('institution')} /><datalist id="inst">{catalog?.institutions.map(i => <option key={i} value={i} />)}</datalist></div>
          <div><label>เลขที่หนังสือ</label><input value={f.letterNo} onChange={s('letterNo')} /></div>
          <div><label>วันที่หนังสือ</label><input type="date" value={f.letterDate} onChange={s('letterDate')} /></div>
          <div><label>วันที่ต้องตอบกลับ</label><input type="date" value={f.replyDue} onChange={s('replyDue')} /></div>
        </div>
        <div className="row">
          <div><label>วันเริ่มฝึก</label><input type="date" value={f.startDate} onChange={s('startDate')} /></div>
          <div><label>วันสิ้นสุด</label><input type="date" value={f.endDate} onChange={s('endDate')} /></div>
          <div><label>ระดับ</label><select value={f.level} onChange={s('level')}><option>ปวช.</option><option>ปวส.</option><option>ป.ตรี</option></select></div>
          <div><label>ประเภท</label><select value={f.type} onChange={s('type')}><option>ฝึกงาน</option><option>สหกิจ</option></select></div>
        </div>
        <div className="row">
          <div><label>ฝ่ายที่ขอ (ถ้าหนังสือระบุ)</label><select value={f.dept} onChange={s('dept')}><option value="">ไม่ระบุ (ใช้ฝ่ายแรกในรายการ)</option>{catalog?.depts.map(d => <option key={d.name}>{d.name}</option>)}</select></div>
          <div><label>แนบไฟล์หนังสือ</label><input type="file" onChange={e => setF({ ...f, fileName: e.target.files?.[0]?.name ?? '' })} /></div>
        </div>
        <p className="note">กรอกรายชื่อสมาชิกในรูปแบบ ชื่อ,อีเมล ต่อคนหนึ่งบรรทัด ระบบจะส่งคำเชิญให้แต่ละคนกรอกใบสมัครด้วยตนเอง</p>
        <label>รายชื่อนักศึกษา (หนึ่งคนต่อหนึ่งบรรทัด)</label><textarea rows={4} value={f.students} onChange={s('students')} />
        {msg && <p className="note" role="status">{msg}</p>}
        <div className="staff-modal-actions"><button className="btn" onClick={save}>บันทึกคำขอกลุ่ม</button></div>
      </div>
      <div className="card staff-panel" style={{ marginTop: 16 }}><h2>คำขอกลุ่มทั้งหมด</h2><div className="wrap"><table className="staff-table"><thead><tr><th>หนังสือ</th><th>สถาบัน</th><th>ช่วงฝึก</th><th>ตอบกลับภายใน</th><th>จำนวน</th>{admin && <th>จัดการ</th>}</tr></thead><tbody>
        {!list.length && <tr><td colSpan={admin ? 6 : 5} className="staff-empty">ยังไม่มีคำขอกลุ่ม</td></tr>}
        {list.map(g => <tr key={g.id}><td><b>{g.letterNo}</b><small>{dt(g.letterDate)}</small></td><td>{g.institution}</td><td>{dt(g.startDate)} – {dt(g.endDate)}</td><td>{dt(g.replyDue)} {g.replied && <span className="staff-state active">ตอบแล้ว</span>}</td><td>{g.appIds.length} / {g.invitees?.length ?? g.appIds.length} ส่งใบสมัคร<details><summary>จัดการสมาชิก</summary>{g.invitees?.map(i => <div key={i.token} style={{ padding: 6 }}>{i.name} • {i.email} • {i.claimed ? 'ส่งแล้ว' : i.revokedAt ? 'ยกเลิก' : Date.parse(i.expiresAt) <= Date.now() ? 'หมดอายุ' : 'รอสมัคร'}{!i.claimed && <><button className="staff-action" onClick={async () => { await api.groupAct(g.id, 'resend', { token: i.token }); load() }}>ส่งซ้ำ/ออกคำเชิญใหม่</button><button className="staff-action danger" onClick={async () => { await api.groupAct(g.id, 'revoke-invite', { token: i.token }); load() }}>ยกเลิกคำเชิญ</button></>}</div>)}</details></td>
          {admin && <td><button className="staff-action" disabled={g.replied} onClick={async () => { await api.groupAct(g.id, 'replied'); load() }}>ทำเครื่องหมายตอบกลับแล้ว</button><button className="staff-action" onClick={() => navigator.clipboard?.writeText(draft(g))}>คัดลอกร่างหนังสือส่งตัวกลับ</button>
            {g.returnLetter ? <small>ส่งตัวกลับ: {g.returnLetter.no}</small> : <div className="row"><input placeholder="เลขที่หนังสือ" value={ret[g.id]?.no ?? ''} onChange={e => setRet({ ...ret, [g.id]: { no: e.target.value, date: ret[g.id]?.date ?? '' } })} /><input type="date" value={ret[g.id]?.date ?? ''} onChange={e => setRet({ ...ret, [g.id]: { no: ret[g.id]?.no ?? '', date: e.target.value } })} /><button className="staff-action" onClick={async () => { try { await api.groupAct(g.id, 'return', ret[g.id]); load() } catch (e) { setMsg((e as Error).message) } }}>ออกหนังสือส่งตัวกลับ (ทั้งกลุ่ม)</button></div>}</td>}</tr>)}
      </tbody></table></div></div>
    </section>
  )
}
