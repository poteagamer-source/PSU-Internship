import type { Catalog, Page } from '../types'
import LevelCards from '../components/LevelCards'
import Assessment from '../components/Assessment'

const QUICK_LINKS = [
  { icon: '📝', title: 'สมัครฝึกงาน', tone: 'apply', page: 'login' as Page },
  { icon: '🔎', title: 'ติดตามผล', tone: 'status', page: 'login' as Page },
  { icon: '📊', title: 'แบบสอบถามความถนัด', tone: 'assessment' },
]

export default function Home({ catalog, go }: { catalog: Catalog | null; go: (p: Page) => void }) {
  const goAssessment = () => {
    document.getElementById('assessment')?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <section className="pp on home-page">
      <div className="home-spotlight">
        <div className="announcement-card">
          <span className="eyebrow">PSU INTERNSHIP · ข่าวประชาสัมพันธ์</span>
          <div className="announcement-mark" aria-hidden="true">📣</div>
          <div>
            <span className="tag">เปิดรับสมัคร</span>
            <h1>เริ่มต้นประสบการณ์ทำงาน<br />ไปกับทีมของเรา</h1>
            <p>เปิดรับสมัครฝึกงาน รอบ ม.ค.–เม.ย. 2570<br />สมัครผ่านระบบได้ถึง 31 ธ.ค. 2569</p>
            <button className="btn" onClick={() => go('login')}>สมัครฝึกงาน <span aria-hidden="true">→</span></button>
          </div>
        </div>
        <div className="quick-links" aria-label="เมนูแนะนำ">
          {QUICK_LINKS.map((item) => (
            <button
              key={item.title}
              className={`quick-card quick-${item.tone}`}
              onClick={() => item.page ? go(item.page) : goAssessment()}
            >
              <span className="quick-icon" aria-hidden="true">{item.icon}</span>
              <span className="quick-title">{item.title}</span>
              <span className="quick-arrow" aria-hidden="true">↗</span>
            </button>
          ))}
        </div>
      </div>

      <section className="sec home-positions" id="positions">
        <div className="section-heading"><div><span className="eyebrow">FIND YOUR PLACE</span><h2>ตำแหน่งงาน</h2></div><p>เลือกดูโอกาสฝึกงานตามระดับการศึกษา</p></div>
        <LevelCards catalog={catalog} />
      </section>

      <section className="sec assessment-section" id="assessment">
        <div className="section-heading"><div><span className="eyebrow">DISCOVER YOUR STRENGTHS</span><h2>ค้นหาตำแหน่งที่เหมาะกับคุณ</h2></div><p>ทำแบบประเมินทักษะเพื่อรับคำแนะนำตำแหน่งงาน</p></div>
        <Assessment catalog={catalog} onApply={() => go('login')} />
      </section>

      <section className="sec application-section" id="application-steps">
        <div className="section-heading"><div><span className="eyebrow">HOW TO APPLY</span><h2>ขั้นตอนการสมัคร</h2></div><p>เริ่มสมัครและติดตามผลได้ในไม่กี่ขั้นตอน</p></div>
        <div className="application-steps">
          <article className="step-card"><span>01</span><h3>เข้าสู่ระบบ</h3><p>ใช้ PSU Passport สำหรับนักศึกษา ม.อ. หรือ ThaiD สำหรับสถาบันอื่น</p></article>
          <article className="step-card"><span>02</span><h3>กรอกข้อมูลและแนบไฟล์</h3><p>เลือกตำแหน่งที่สนใจ จัดอันดับ และส่งใบสมัครภายในกำหนด</p></article>
          <article className="step-card"><span>03</span><h3>ติดตามผล</h3><p>ตรวจสอบสถานะ และยืนยันสิทธิ์เมื่อผ่านการคัดเลือก</p></article>
        </div>
      </section>
      <div className="home-contact"><div><span className="eyebrow">NEED HELP?</span><h2>มีคำถามเกี่ยวกับการสมัครไหม</h2><p>ทีมงานพร้อมช่วยแนะนำขั้นตอนการสมัครและข้อมูลตำแหน่งงาน</p></div><a className="btn" href="mailto:intern@psu.ac.th">ติดต่อสอบถาม</a></div>
    </section>
  )
}
