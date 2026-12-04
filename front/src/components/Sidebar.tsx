import type { Role } from '../types'
import type { AdminSection } from '../pages/StaffManagement'
import { ROLE_NAME } from '../ui'
const ADMIN: [AdminSection, string, string][] = [['overview', '▦', 'Dashboard'], ['applications', '▤', 'จัดการใบสมัคร'], ['groups', '✉', 'คำขอกลุ่ม (หนังสือ)'], ['cards', '▭', 'บัตรเข้าออก (HR)'], ['staff', '♙', 'บุคลากรและบทบาท'], ['settings', '⚙', 'ตั้งค่าระบบ'], ['audit', '◷', 'ประวัติการใช้งาน (Log)']]
const ONE: Partial<Record<Role, string>> = { mentor: 'พิจารณาผู้สมัคร', head: 'พิจารณา / ยืนยันรายชื่อ', hr: 'รายชื่อทำบัตร', coord: 'คำขอกลุ่ม' }
export default function Sidebar({ role, roles, name, sec, setSec, onSwitch, onHome, onLogout }: { role: Role; roles: Role[]; name: string; sec: AdminSection; setSec: (s: AdminSection) => void; onSwitch: (r: Role) => void; onHome: () => void; onLogout: () => void }) {
  return (
    <aside className="side">
      <div className="side-top"><span onClick={onHome} title="หน้าแรก">⌂</span><b>{role === 'admin' ? 'Admin System' : ROLE_NAME[role]}</b></div>
      {roles.length > 1 && <select className="side-sw" aria-label="สลับบทบาท" value={role} onChange={e => onSwitch(e.target.value as Role)}>{roles.map(r => <option key={r} value={r}>{ROLE_NAME[r]}</option>)}</select>}
      <nav>{role === 'admin' ? ADMIN.map(([k, i, t]) => <a key={k} className={sec === k ? 'on' : ''} onClick={() => setSec(k)}><i>{i}</i>{t}</a>) : <a className="on"><i>▤</i>{ONE[role]}</a>}</nav>
      <div className="side-user"><span>{name}</span><button onClick={onLogout}>ออกจากระบบ</button></div>
    </aside>
  )
}
