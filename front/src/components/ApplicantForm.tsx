import type { ApplicantInput, Catalog, Level } from '../types'
type P = { catalog: Catalog; v: ApplicantInput; set: (v: ApplicantInput) => void; lockCore?: boolean }
// ฟอร์มข้อมูลผู้สมัคร ใช้ทั้งตอนสมัครและตอนแก้ไข (lockCore = แก้ได้เฉพาะช่องทางติดต่อ/แนะนำตัว)
export default function ApplicantForm({ catalog, v, set, lockCore }: P) {
  const f = (k: keyof ApplicantInput) => ({ value: v[k] as string, onChange: (e: { target: { value: string } }) => set({ ...v, [k]: e.target.value }) })
  const d = !!lockCore
  const ranks = [...v.ranks, '', '', '', ''].slice(0, 4)
  return (<>
    <div className="row">
      <div><label>ชื่อ-นามสกุล</label><input {...f('name')} disabled={d} /></div>
      <div><label>สถาบัน</label><input list="inst" {...f('institution')} disabled={d} /><datalist id="inst">{catalog.institutions.map(i => <option key={i} value={i} />)}</datalist></div>
      <div><label>ระดับการศึกษา</label><select value={v.level} disabled={d} onChange={e => set({ ...v, level: e.target.value as Level, ranks: ['', '', '', ''] })}><option>ปวช.</option><option>ปวส.</option><option>ป.ตรี</option></select></div>
      <div><label>ประเภท</label><select {...f('type')} disabled={d}><option>ฝึกงาน</option><option>สหกิจศึกษา</option></select></div>
      <div><label>คณะ / แผนก</label><input {...f('faculty')} disabled={d} /></div>
      <div><label>สาขา</label><input {...f('major')} disabled={d} /></div>
      <div><label>ชั้นปี</label><select {...f('year')} disabled={d}>{['1', '2', '3', '4'].map(y => <option key={y}>{y}</option>)}</select></div>
      <div><label>อีเมล</label><input type="email" {...f('email')} /></div>
      <div><label>โทรศัพท์</label><input {...f('phone')} /></div>
      <div><label>อีเมลผู้ประสานงานสถาบัน</label><input type="email" {...f('coordinatorEmail')} disabled={d} /></div>
      <div><label>วันเริ่มฝึก</label><input type="date" {...f('startDate')} disabled={d} /></div>
      <div><label>ผู้ประสานงานของสถาบัน</label><input {...f('coordinator')} disabled={d} required /></div>
      <div><label>วันสิ้นสุด</label><input type="date" {...f('endDate')} disabled={d} /></div>
    </div>
    <label>ทักษะ/ด้านที่ถนัด (เลือกได้หลายข้อ)</label><div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>{catalog.skills.map(skill => { const chosen = v.skills.split('|').filter(Boolean); return <label key={skill} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, border: '1px solid var(--bd)', borderRadius: 20, padding: '5px 10px', margin: 0 }}><input type="checkbox" checked={chosen.includes(skill)} disabled={d} onChange={e => set({ ...v, skills: e.target.checked ? [...chosen, skill].join('|') : chosen.filter(x => x !== skill).join('|') })} style={{ width: 'auto' }} />{skill}</label> })}</div>
    <label>แนะนำตัว</label><textarea rows={3} {...f('intro')} />
    <label>ลิงก์ผลงาน/Portfolio (ถ้ามี)</label><input type="url" placeholder="https://" {...f('portfolioUrl')} />
    {!d && <><h2 style={{ marginTop: 20, fontSize: 18 }}>เลือกตำแหน่งและจัดอันดับ 1–4</h2><div className="row">{ranks.slice(0, catalog.maxRanks).map((r, i) => (
      <div key={i}><label>อันดับ {i + 1}{i > 0 && ' (ไม่บังคับ)'}</label>
        <select value={r} onChange={e => set({ ...v, ranks: ranks.map((x, k) => (k === i ? e.target.value : x)) })}>
          <option value="">— เลือกตำแหน่ง —</option>
          {catalog.positions.filter(p => p.levels.includes(v.level)).map(p => <option key={p.name} disabled={ranks.includes(p.name) && r !== p.name}>{p.name}</option>)}
        </select></div>))}</div></>}
  </>)
}
