import { useEffect, useState } from 'react'
import { api } from '../api'
import type { ApplicantInput, Application, Catalog } from '../types'
import ApplicantForm from '../components/ApplicantForm'
import { dtt } from '../ui'
const INIT: ApplicantInput = { name: '', institution: '', level: 'ป.ตรี', type: 'ฝึกงาน', faculty: '', major: '', year: '', email: '', phone: '', coordinator: '', coordinatorEmail: '', intro: '', skills: '', portfolioUrl: '', startDate: '', endDate: '', ranks: ['', '', '', ''] }
type Upload = { name: string; size: number; type: string; data: string }
const NOTICE_VERSION = 'R6-2026-12'
export default function Apply({ catalog, consentAt, onDone }: { catalog: Catalog; consentAt: string; onDone: () => void }) {
  const [v, setV] = useState(INIT), [err, setErr] = useState(''), [ack, setAck] = useState(false), [optionalConsent, setOptionalConsent] = useState(false), [savedAt, setSavedAt] = useState(''), [submitted, setSubmitted] = useState<Application | null>(null), [groupInviteToken, setGroupInviteToken] = useState('')
  const [files, setFiles] = useState<Record<string, File | null>>({ resume: null, institutionLetter: null, transcript: null, activityHours: null })
  const [previews, setPreviews] = useState<Record<string, string>>({})
  const [fileMaxMB, setFileMaxMB] = useState(5)
  useEffect(() => {
    setGroupInviteToken(new URLSearchParams(window.location.search).get('groupInvite') ?? '')
    api.draft().then(({ draft }) => { if (draft?.v) { setV({ ...INIT, ...draft.v }); setAck(!!draft.ack); setOptionalConsent(!!draft.optionalConsent) } }).catch(() => undefined)
  }, [])
  useEffect(() => { setFileMaxMB(catalog.fileMaxMB ?? 5) }, [catalog.fileMaxMB])
  const chooseFile = (key: string, file: File | null) => {
    const allowed = ['application/pdf', 'image/jpeg', 'image/png']
    if (file && (!allowed.includes(file.type) || file.size > fileMaxMB * 1024 * 1024)) { setErr(`รองรับ PDF, JPG, PNG ขนาดไม่เกิน ${fileMaxMB} MB ต่อไฟล์`); return }
    setPreviews(old => { if (old[key]) URL.revokeObjectURL(old[key]); return { ...old, [key]: file ? URL.createObjectURL(file) : '' } })
    setFiles(old => ({ ...old, [key]: file })); setErr('')
  }
  const uploadData = async (): Promise<Record<string, Upload>> => Object.fromEntries(await Promise.all(Object.entries(files).filter((entry): entry is [string, File] => entry[1] instanceof File).map(async ([key, file]) => [key, { name: file.name, size: file.size, type: file.type, data: await new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result).split(',')[1] ?? ''); reader.onerror = () => reject(new Error('อ่านไฟล์ไม่สำเร็จ')); reader.readAsDataURL(file) }) }])) )
  const saveDraft = async () => { try { await api.saveDraft({ v, ack, optionalConsent }); setSavedAt(new Date().toLocaleString('th-TH')) } catch (e) { setErr((e as Error).message) } }
  const submit = async () => {
    if (!v.name.trim() || !v.institution.trim() || !v.faculty.trim() || !v.major.trim() || !v.year || !v.email.trim() || !v.phone.trim() || !v.coordinator.trim() || !v.coordinatorEmail.trim() || !v.startDate || !v.endDate) return setErr('กรุณากรอกข้อมูลผู้สมัครและผู้ประสานงานให้ครบ')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.coordinatorEmail)) return setErr('กรุณาตรวจสอบรูปแบบอีเมล')
    if (v.endDate < v.startDate) return setErr('วันสิ้นสุดต้องไม่ก่อนวันเริ่มฝึก')
    const ranks = v.ranks.filter(Boolean).slice(0, catalog.maxRanks)
    if (!ranks[0]) return setErr('เลือกตำแหน่งอันดับ 1 ก่อนส่ง')
    if (new Set(ranks).size !== ranks.length) return setErr('ห้ามเลือกตำแหน่งซ้ำ')
    if (!ack) return setErr('กรุณาติ๊กรับทราบ Privacy Notice ก่อนส่งใบสมัคร')
    const coop = v.type.includes('สหกิจ')
    if (!files.resume || !files.institutionLetter || (coop && (!files.transcript || !files.activityHours))) return setErr('กรุณาแนบ Resume, หนังสือจากสถาบัน และเอกสารสหกิจให้ครบ')
    try {
      const created = await api.create({ ...v, ranks, consentAt, noticeVersion: NOTICE_VERSION, noticeAcknowledgedAt: new Date().toISOString(), consentOutcome: optionalConsent, attachments: await uploadData(), ...(groupInviteToken ? { groupInviteToken } : {}) })
      await api.deleteDraft().catch(() => undefined); setSubmitted(created)
    } catch (e) { setErr((e as Error).message) }
  }
  const docs: [string, string, boolean][] = [['resume', 'Resume / ประวัติย่อ', true], ['institutionLetter', 'หนังสือขอความอนุเคราะห์/หนังสือส่งตัวจากสถาบัน', true], ['transcript', 'Transcript (สหกิจศึกษา)', v.type.includes('สหกิจ')], ['activityHours', 'หลักฐานชั่วโมงกิจกรรม (สหกิจศึกษา)', v.type.includes('สหกิจ')]]
  if (submitted) return <section className="pp on in"><div className="card"><h2>ส่งใบสมัครสำเร็จ</h2><p>ระบบได้รับใบสมัครของคุณแล้ว</p><p>เลขที่ใบสมัคร <strong className="tag">{submitted.no}</strong></p><p>ส่งอีเมลยืนยันไปยัง {submitted.email} และ {submitted.coordinatorEmail}</p><button className="btn" onClick={onDone}>ติดตามสถานะใบสมัคร</button></div></section>
  return <section className="pp on in"><div className="card"><h2>ใบสมัครฝึกงาน / สหกิจศึกษา</h2>
    <p className="note">รอบ 1: {catalog.round1Opens || catalog.applicationOpens || 'ไม่กำหนด'} ถึง {catalog.round1Closes || catalog.applicationCloses || 'ไม่กำหนด'} • รอบ 2: {catalog.round2Opens || 'ไม่กำหนด'} ถึง {catalog.round2Closes || 'ไม่กำหนด'}</p>{groupInviteToken && <p className="info">คุณกำลังกรอกใบสมัครตามคำเชิญแบบกลุ่ม ใบสมัครนี้จะเชื่อมกับกลุ่มหลังส่งสำเร็จ</p>}
    <ApplicantForm catalog={catalog} v={v} set={setV} />
    <h2 style={{ marginTop: 20, fontSize: 18 }}>เอกสารประกอบการสมัคร</h2><p className="note">PDF, JPG หรือ PNG ขนาดไม่เกิน {fileMaxMB} MB ต่อไฟล์ • เอกสารสหกิจศึกษาต้องแนบ Transcript และชั่วโมงกิจกรรม</p>
    {docs.map(([key, label, required]) => <div key={key}><label>{label}{required ? ' *' : ' (ไม่บังคับ)'}</label><input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={e => chooseFile(key, e.target.files?.[0] ?? null)} /><small>{files[key]?.name ?? 'ยังไม่ได้เลือกไฟล์'}</small>{files[key] && previews[key] && <p><a href={previews[key]} target="_blank" rel="noreferrer">ดูตัวอย่างไฟล์</a></p>}</div>)}
    <div className="info" style={{ marginTop: 18 }}><b>ประกาศความเป็นส่วนตัวสำหรับผู้สมัคร</b><p>มหาวิทยาลัยใช้ข้อมูลติดต่อ ประวัติการศึกษา ช่วงเวลาฝึกงาน ทักษะ และเอกสารประกอบ เพื่อพิจารณาใบสมัคร ประสานงานกับสถาบัน และดำเนินการฝึกงาน ระบบเปิดเผยข้อมูลเท่าที่จำเป็นแก่ผู้ประสานงานและเจ้าหน้าที่ที่เกี่ยวข้อง เก็บรักษาตามระยะเวลาที่มหาวิทยาลัยกำหนด และลบหรือทำให้ไม่สามารถระบุตัวบุคคลเมื่อหมดความจำเป็น ผู้สมัครสามารถขอเข้าถึง แก้ไข หรือสอบถามการใช้ข้อมูลได้ที่ psu-job@psu.ac.th</p><small>ประกาศฉบับ {NOTICE_VERSION}</small></div>
    <p><label style={{ display: 'flex', gap: 8, alignItems: 'center' }}><input type="checkbox" checked={ack} onChange={e => setAck(e.target.checked)} style={{ width: 'auto' }} />รับทราบ Privacy Notice (จำเป็นก่อนส่งใบสมัคร)</label></p>
    <p><label style={{ display: 'flex', gap: 8, alignItems: 'center' }}><input type="checkbox" checked={optionalConsent} onChange={e => setOptionalConsent(e.target.checked)} style={{ width: 'auto' }} />ยินยอมให้ใช้ข้อมูลเพื่อการติดต่อเพิ่มเติม (ไม่บังคับ)</label></p>
    <p className="note">บันทึกความยินยอมการเข้าสู่ระบบเมื่อ {dtt(consentAt)}</p>
    {err && <p style={{ color: 'var(--bad)' }} role="alert">{err}</p>}
    <p><button className="btn o" onClick={saveDraft}>บันทึกร่าง</button> {savedAt && <small>บันทึกร่างแล้ว {savedAt}</small>}</p><p><button className="btn" onClick={submit}>ส่งใบสมัคร</button></p>
  </div></section>
}
