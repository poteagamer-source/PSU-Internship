import { useState } from 'react'
import { api } from '../api'
import type { Catalog, Level, Rec } from '../types'
export default function Assessment({ catalog, onApply }: { catalog: Catalog | null; onApply: () => void }) {
  const [open, setOpen] = useState(false)
  const [level, setLevel] = useState<Level>('ป.ตรี')
  const [sel, setSel] = useState<number[]>([])
  const [res, setRes] = useState<Rec[] | null>(null)
  const toggle = (i: number) => setSel(s => (s.includes(i) ? s.filter(x => x !== i) : [...s, i]))
  return (
    <div className="card" style={{ background: 'linear-gradient(110deg,#fff 50%,#e3f1fb)' }}>
      <div style={{ display: 'flex', gap: 18, alignItems: 'center', flexWrap: 'wrap' }}>
        <span className="ico" style={{ width: 56, height: 56, fontSize: 28 }}>🧭</span>
        <div style={{ flex: 1, minWidth: 220 }}><h2 style={{ margin: '0 0 4px' }}>ประเมินตัวเอง หาตำแหน่งที่ใช่</h2><span className="note">เลือกทักษะที่ทำได้ ระบบจะแนะนำฝ่ายและตำแหน่งที่เหมาะ</span></div>
        <button className="btn" onClick={() => setOpen(!open)}>เริ่มประเมิน</button>
      </div>
      {open && <div>
        <label>ระดับการศึกษา</label>
        <select value={level} onChange={e => setLevel(e.target.value as Level)}><option>ปวช.</option><option>ปวส.</option><option>ป.ตรี</option></select>
        <label>เลือกสิ่งที่ทำได้</label>
        <div>{catalog?.skills.map((s, i) => <button key={s} className={'chip' + (sel.includes(i) ? ' on' : '')} onClick={() => toggle(i)}>{s}</button>)}</div>
        <p><button className="btn" onClick={async () => setRes(sel.length ? await api.assess(level, sel) : [])}>ดูผลแนะนำ</button></p>
        {res && (res.length === 0 ? <p className="note">เลือกอย่างน้อย 1 ทักษะ</p> : <>
          <h3 style={{ color: 'var(--pr)' }}>ตำแหน่งที่แนะนำสำหรับ {level}</h3>
          {res.map(r => <div className="rs" key={r.name}><div className="pc">{r.score}%</div><div style={{ flex: 1 }}><b>{r.name}</b> <span className="tag">{r.dept}</span><div className="bar"><i style={{ width: r.score + '%' }} /></div><small className="note">ทักษะที่ต้องการ: {r.skills.join(', ')}</small></div></div>)}
          <button className="btn" onClick={onApply}>เข้าสู่ระบบเพื่อสมัคร</button></>)}
      </div>}
    </div>
  )
}
