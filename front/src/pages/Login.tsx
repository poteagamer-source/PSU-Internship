import { useEffect, useMemo, useState } from 'react'
import { api } from '../api'

type ProviderStatus = { psu: boolean; thaiid: boolean; demo: boolean }
type Audience = 'student' | 'staff'
const qrSize = 29
function finder(x: number, y: number, ox: number, oy: number) {
  const dx = x - ox, dy = y - oy
  if (dx < 0 || dy < 0 || dx > 6 || dy > 6) return null
  return dx === 0 || dy === 0 || dx === 6 || dy === 6 || dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4
}
function isDark(x: number, y: number) {
  for (const [ox, oy] of [[0, 0], [qrSize - 7, 0], [0, qrSize - 7]]) { const v = finder(x, y, ox, oy); if (v !== null) return v }
  return ((x * 17 + y * 31 + x * y * 7 + (x ^ (y * 3))) % 11) < 5
}
export default function Login({ onLogin }: { onLogin: () => void }) {
  const [audience, setAudience] = useState<Audience>('student')
  const [providers, setProviders] = useState<ProviderStatus>({ psu: false, thaiid: false, demo: false })
  const [privacyAccepted, setPrivacyAccepted] = useState(false)
  const [qrOpen, setQrOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => { api.authProviders().then(setProviders).catch(() => undefined) }, [])
  const tiles = useMemo(() => Array.from({ length: qrSize * qrSize }, (_, i) => <i key={i} className={isDark(i % qrSize, Math.floor(i / qrSize)) ? 'auth-qr-cell dark' : 'auth-qr-cell'} />), [])
  const start = async (provider: 'psu' | 'thaid', selectedAudience: Audience) => {
    setError(''); setBusy(true)
    if (providers.demo) {
      try {
        const response = await fetch('/api/auth/mock-login', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ provider, audience: selectedAudience }) })
        if (!response.ok) throw new Error((await response.json().catch(() => ({}))).error ?? 'เข้าสู่ระบบจำลองไม่สำเร็จ')
        onLogin()
      } catch (e) { setError((e as Error).message); setBusy(false) }
      return
    }
    const consentAt = privacyAccepted ? new Date().toISOString() : ''
    window.location.assign(`/api/auth/login?provider=${provider}&consentAt=${encodeURIComponent(consentAt)}`)
  }
  const chooseThaiId = () => {
    if (!privacyAccepted) return setError('กรุณายอมรับประกาศความเป็นส่วนตัวก่อนเข้าสู่ระบบ')
    if (providers.demo) setQrOpen(true)
    else void start('thaid', 'student')
  }
  const choosePsu = () => {
    if (audience !== 'staff' && !privacyAccepted) return setError('กรุณายอมรับประกาศความเป็นส่วนตัวก่อนเข้าสู่ระบบ')
    if (providers.demo) void start('psu', audience)
    else void start('psu', audience)
  }
  return <section className="auth-login-page">
    <div className="auth-login-card">
      <aside className="auth-welcome">
        <div className="auth-brand"><span className="auth-brand-mark">PSU</span><span>ระบบบริหารจัดการนักศึกษาฝึกงาน<small>มหาวิทยาลัยสงขลานครินทร์</small></span></div>
        <h1>Welcome<br />Back!</h1>
        <p>ระบบบริหารจัดการนักศึกษาฝึกงาน<br />มหาวิทยาลัยสงขลานครินทร์</p>
        <div className="auth-instruction"><b>ⓘ　คำชี้แจง (Instruction)</b><br />• คนไทย (Thai): เข้าสู่ระบบด้วย ThaiID<br />• บุคลากรและผู้ประสานงาน: เข้าสู่ระบบด้วย PSU Passport<hr />มีปัญหาการใช้งาน ติดต่อ intern@psu.ac.th</div>
      </aside>
      <div className="auth-login-form">
        {!qrOpen ? <>
          <h2>เข้าสู่ระบบ</h2>
          <div className="auth-audience">
            <button className={audience === 'student' ? 'selected' : ''} onClick={() => { setAudience('student'); setError('') }}><span>🎓</span>นักศึกษา</button>
            <button className={audience !== 'student' ? 'selected' : ''} onClick={() => { setAudience('staff'); setError('') }}><span>🛡</span>บุคลากร / ผู้ดูแลระบบ</button>
          </div>
          <div className="auth-method-title"><b>{audience === 'student' ? 'ยืนยันตัวตนนักศึกษา' : 'ยืนยันตัวตนบุคลากร'}</b><small>{audience === 'student' ? 'Graduate Authentication' : 'PSU Passport Authentication'}</small></div>
          {audience === 'student' ? <>
            <button className="auth-method" onClick={chooseThaiId} disabled={busy}><span className="auth-method-icon thaid">ThaiD</span><span><b>ThaiID</b><small>ยืนยันตัวตนผ่าน ThaiID{providers.demo ? ' · โหมดจำลอง' : ''}</small></span><span className="auth-chevron">›</span></button>
            <button className="auth-method" onClick={choosePsu} disabled={busy}><span className="auth-method-icon psu">PSU</span><span><b>PSU Passport</b><small>สำหรับนักศึกษา ม.อ.</small></span><span className="auth-chevron">›</span></button>
          </> : <button className="auth-method" onClick={choosePsu} disabled={busy}><span className="auth-method-icon psu">PSU</span><span><b>PSU Passport</b><small>สำหรับบุคลากรและผู้ประสานงาน</small></span><span className="auth-chevron">›</span></button>}
          {audience !== 'staff' && <label className="auth-consent"><input type="checkbox" checked={privacyAccepted} onChange={e => setPrivacyAccepted(e.target.checked)} />ยอมรับประกาศความเป็นส่วนตัว (PDPA)</label>}
          {error && <p className="auth-error" role="alert">{error}</p>}
          {providers.demo && <p className="auth-demo-note">โหมดสาธิต: กด ThaiID แล้วคลิก QR Code เพื่อเข้าสู่ระบบ</p>}
        </> : <div className="auth-qr-view">
          <button className="auth-back" onClick={() => { setQrOpen(false); setError('') }}>‹ กลับไปเลือกวิธีเข้าสู่ระบบ</button>
          <h2>เข้าสู่ระบบด้วย ThaiID</h2><p>ระบบบริหารจัดการนักศึกษาฝึกงาน</p><span className="auth-timer">หมดเวลาใน 00:55</span>
          <button className="auth-qr-button" aria-label="คลิก QR Code เพื่อจำลองการยืนยันตัวตน ThaiID" disabled={busy} onClick={() => void start('thaid', 'student')}><span className="auth-qr-grid">{tiles}</span><span className="auth-qr-logo">ThaiID</span></button>
          <small>คลิก QR Code เพื่อจำลองการยืนยันตัวตนและเข้าสู่ระบบ</small>{error && <p className="auth-error">{error}</p>}
        </div>}
      </div>
    </div>
  </section>
}
