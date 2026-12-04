import { useState } from 'react'
import type { Catalog, Level } from '../types'
const LEVELS: [Level, string][] = [['ปวช.', 'ประกาศนียบัตรวิชาชีพ'], ['ปวส.', 'ประกาศนียบัตรวิชาชีพชั้นสูง'], ['ป.ตรี', 'ปริญญาตรี']]
// ชี้เมาส์ (desktop) หรือแตะ (มือถือ) เพื่อสไลด์รายละเอียด — ควบคุมด้วย CSS + คลาส open
export default function LevelCards({ catalog }: { catalog: Catalog | null }) {
  const [open, setOpen] = useState<Level | null>(null)
  return (
    <div className="pos">
      {LEVELS.map(([lv, title]) => {
        const items = (catalog?.positions ?? []).filter(p => p.levels.includes(lv))
        return (
          <div key={lv} className={'card lv' + (open === lv ? ' open' : '')} onClick={() => setOpen(open === lv ? null : lv)}>
            <div className="lh"><div className="big">{lv}</div><div><h3>{title}</h3><p className="note">เปิดรับ {items.length} ตำแหน่ง</p></div><span className="ch">⌄</span></div>
            <div className="pn"><div>
              {items.map(p => <div className="it" key={p.name}><b>{p.name}</b><small>🏢 {p.dept}<br />🎓 {p.faculties[lv]}<br />🛠️ {p.need}</small></div>)}
            </div></div>
          </div>
        )
      })}
    </div>
  )
}
