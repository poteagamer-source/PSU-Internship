import { useEffect, useState } from 'react'
import { api } from '../api'
import type { InstStat } from '../types'
const YEARS = ['2568', '2569', '2570']
export default function InstStats({ refresh }: { refresh: number }) {
  const [s, setS] = useState<InstStat[]>([])
  useEffect(() => { api.stats().then(setS) }, [refresh])
  return (
    <div className="card" style={{ marginTop: 16 }}><h2>สรุปจำนวนผู้สมัครตามสถาบัน แยกปี</h2>
      <div className="wrap"><table><thead><tr><th>สถาบัน</th>{YEARS.map(y => <th key={y}>{y}</th>)}</tr></thead><tbody>
        {s.map(x => <tr key={x.institution}><td>{x.institution}</td>{YEARS.map(y => <td key={y}>{x.years[y] ?? 0}</td>)}</tr>)}
      </tbody></table></div><p className="note">นับจากใบสมัครจริงตามสถาบันที่ผู้สมัครเลือก</p></div>
  )
}
