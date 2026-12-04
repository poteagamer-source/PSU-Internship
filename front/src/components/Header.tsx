import type { Page, Role } from '../types'
import { ROLE_NAME } from '../ui'
export default function Header({ page, role, go, onLogout }: { page: Page; role: Role | null; go: (p: Page) => void; onLogout: () => void }) {
  return (
    <header><div className="nav">
      <div className="logo" onClick={() => go('home')} aria-label="PSU Internship หน้าแรก"><i>PSU</i><span className="brand-copy"><b>สำนักนวัตกรรมดิจิทัลและระบบอัจฉริยะ</b><small>มหาวิทยาลัยสงขลานครินทร์ <span>ระบบรับสมัครนักศึกษาฝึกงาน</span></small></span></div>
      <a className={page === 'home' ? 'on' : ''} onClick={() => go('home')}>หน้าแรก</a>
      {page === 'home' && <a href="#positions">ตำแหน่งงาน</a>}
      {page === 'home' && <a href="#application-steps">ขั้นตอนการสมัคร</a>}
      {page === 'home' && !role && <a onClick={() => go('login')}>สมัครฝึกงาน</a>}
      {role === 'student' && <a className={page === 'apply' ? 'on' : ''} onClick={() => go('apply')}>สมัครรอบใหม่</a>}
      {role === 'student' && <a className={page === 'status' ? 'on' : ''} onClick={() => go('status')}>ใบสมัครของฉัน</a>}
      <span className="sp" />
      {role && <span className="note">{ROLE_NAME[role]}</span>}
      <button className="btn o nav-login" onClick={role ? onLogout : () => go('login')}>{role ? 'ออกจากระบบ' : 'เข้าสู่ระบบ'}</button>
    </div></header>
  )
}
