import { useEffect, useState } from 'react'
import { api } from '../api'
import type { HrRow, Dash } from '../types'
import { STATUS, csv, dt } from '../ui'
// HR เห็นเฉพาะนักศึกษาที่ยืนยันสิทธิ์และถูกส่งข้อมูลทำบัตรแล้ว (FR-27, BR-08, BR-10; ช่องทาง OI-10 = ดาวน์โหลดเอง)
type Row = HrRow
export default function Hr() {
  const [rows, setRows] = useState<Row[]>([]); const [d, setD] = useState<Dash | null>(null)
  useEffect(() => { api.hrApps().then(a => setRows(a as Row[])); api.dashboard().then(setD).catch(() => undefined) }, [])
  const out = () => csv('card-list.csv', [['ชื่อ-นามสกุล', 'ระดับ', 'สถาบัน', 'ฝ่าย', 'ชั้น/พื้นที่ที่อนุญาต', 'วันเริ่ม', 'วันสิ้นสุด', 'เวลาเข้าออก'], ...rows.map(r => [r.name, r.level, r.institution, r.dept, `ชั้น ${r.floor}`, r.startDate, r.endDate, '08.30-17.00'])])
  return (
    <section className="staff-page">
      {d && <div className="staff-metrics"><div className="staff-metric"><span>รอฝึก (ส่งข้อมูลแล้ว)</span><b>{d.byStatus.CONFIRMED ?? 0}</b></div><div className="staff-metric"><span>กำลังฝึกงาน</span><b>{d.byStatus.TRAINING ?? 0}</b></div><div className="staff-metric"><span>ใกล้จบ</span><b>{d.nearEnd.length}</b></div></div>}
      <div className="card staff-panel"><div className="staff-heading"><div><h2>รายชื่อทำบัตรและปฐมนิเทศ</h2><p>เฉพาะข้อมูลที่จำเป็นต่อการทำบัตร ไม่มีข้อมูลติดต่อ</p></div><button className="btn" disabled={!rows.length} onClick={out}>ส่งออกไฟล์ (CSV / Excel)</button></div>
        <div className="wrap"><table className="staff-table"><thead><tr><th>ชื่อ-นามสกุล</th><th>ระดับ</th><th>สถาบัน</th><th>ฝ่าย / ชั้น</th><th>ช่วงฝึก</th><th>สถานะ</th></tr></thead><tbody>
          {!rows.length && <tr><td colSpan={8} className="staff-empty">ยังไม่มีรายชื่อที่ส่งมา</td></tr>}
          {rows.map(r => <tr key={r.id}><td>{r.name}</td><td>{r.level}</td><td>{r.institution}</td><td>{r.faculty} / {r.major} / ปี {r.year}</td><td>{r.coordinator}</td><td>{r.dept} · ชั้น {r.floor}</td><td>{dt(r.startDate)} – {dt(r.endDate)}</td><td><span className="tag">{STATUS[r.status]}</span></td></tr>)}
        </tbody></table></div></div>
    </section>
  )
}
