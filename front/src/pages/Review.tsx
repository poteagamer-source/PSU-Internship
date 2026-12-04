import { useEffect, useState } from 'react'
import { api } from '../api'
import type { AppFull, Application, Catalog, Role } from '../types'
import AppPanel from '../components/AppPanel'
import InstStats from '../components/InstStats'
import { STATUS, dt } from '../ui'
// หลังบ้านพี่เลี้ยง / หัวหน้าฝ่าย: เห็นเฉพาะใบสมัครของฝ่ายตน (record-level)
export default function Review({ role, catalog }: { role: Extract<Role, 'mentor' | 'head'>; catalog: Catalog | null }) {
  const [apps, setApps] = useState<Application[]>([]); const [sel, setSel] = useState<AppFull | null>(null)
  const [tab, setTab] = useState<'wait' | 'card' | 'all'>('wait'); const [me, setMe] = useState<{ capacity: number; load: number } | null>(null); const [cap, setCap] = useState(''); const [msg, setMsg] = useState('')
  const load = () => { api.apps().then(setApps); if (role === 'mentor') api.me().then(m => { setMe(m); setCap(String(m.capacity)) }).catch(() => undefined) }
  useEffect(load, [])
  const needAcc = (d: string) => catalog?.depts.find(x => x.name === d)?.needAccess
  const list = apps.filter(a => tab === 'all' || (tab === 'wait' ? a.status === 'PENDING' : a.status === 'CONFIRMED' && needAcc(a.dept)))
  const full = me && me.load >= me.capacity
  return (
    <section className="staff-page">
      <div className="card"><h2>{role === 'mentor' ? 'พิจารณาผู้สมัคร' : 'พิจารณาและยืนยันรายชื่อ'} <span className="tag">{apps.filter(a => a.status === 'PENDING').length} รอพิจารณา</span></h2>
        {role === 'mentor' && me && <div className="info" style={{ marginBottom: 12 }}>กำลังดูแล {me.load} คน · รับได้พร้อมกัน <input type="number" min="0" style={{ width: 70, display: 'inline-block' }} value={cap} onChange={e => setCap(e.target.value)} /> คน <button className="btn o" onClick={async () => { try { const m = await api.setCapacity(Number(cap)); setMe(m); setMsg('บันทึกแล้ว') } catch (e) { setMsg((e as Error).message) } }}>บันทึก</button> {full && <span className="tag" style={{ background: '#fdecea', color: 'var(--bad)' }}>เต็ม</span>} {msg && <small>{msg}</small>}</div>}
        <div style={{ marginBottom: 10 }}><button className={'chip' + (tab === 'wait' ? ' on' : '')} onClick={() => setTab('wait')}>รอพิจารณา</button>{role === 'head' && <button className={'chip' + (tab === 'card' ? ' on' : '')} onClick={() => setTab('card')}>ยืนยันรายชื่อทำบัตร</button>}<button className={'chip' + (tab === 'all' ? ' on' : '')} onClick={() => setTab('all')}>ทั้งหมด</button></div>
        <div className="wrap"><table className="staff-table"><thead><tr><th>เลขที่</th><th>ผู้สมัคร</th><th>ระดับ</th><th>สถาบัน</th><th>ความถนัด</th><th>ช่วงฝึก</th><th>สถานะ</th><th></th></tr></thead><tbody>
          {!list.length && <tr><td colSpan={8} className="staff-empty">ไม่มีรายการ</td></tr>}
          {list.map(a => <tr key={a.id}><td>{a.no}</td><td>{a.name}</td><td>{a.level}</td><td>{a.institution}</td><td>{a.ranks[a.rankIdx]}</td><td>{dt(a.startDate)} – {dt(a.endDate)}</td><td><span className="tag">{STATUS[a.status]}{a.status === 'PENDING' ? ` (รอบ ${a.round})` : ''}{a.status === 'CONFIRMED' && needAcc(a.dept) ? (a.cardConfirmedBy ? ' · ยืนยันแล้ว' : ' · รอยืนยัน') : ''}</span></td><td><button className="btn o" onClick={async () => setSel(await api.get(a.id))}>ดูรายละเอียด</button></td></tr>)}
        </tbody></table></div><p className="note">รายการปิดบังอีเมล/โทรศัพท์บางส่วน และเห็นเฉพาะใบสมัครของฝ่ายคุณ</p></div>
      {sel && <AppPanel app={sel} role={role} catalog={catalog} onChange={a => { setSel(a); load() }} onClose={() => setSel(null)} />}
      {role === 'mentor' && <InstStats refresh={apps.length} />}
    </section>
  )
}
