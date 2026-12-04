export type Level = 'ปวช.' | 'ปวส.' | 'ป.ตรี'
// สถานะตาม SRS 3.3.2
export type Status = 'PENDING' | 'AWAIT_LETTER' | 'CONFIRMED' | 'TRAINING' | 'RETURNED' | 'NOT_ACCEPTED' | 'CANCELLED' | 'DISQUALIFIED' | 'WITHDRAWN' | 'NO_SHOW'
export type Role = 'student' | 'coord' | 'mentor' | 'head' | 'admin' | 'hr'
export type StaffRole = 'mentor' | 'head' | 'admin' | 'hr'
// FR-43: หนึ่งคนมีได้หลายบทบาท (roles) / FR-37: capacity = จำนวนที่พี่เลี้ยงรับได้พร้อมกัน
export interface StaffAccount { id: string; name: string; email: string; roles: StaffRole[]; department: string; positions: string[]; active: boolean; capacity: number }
// FR-28: ฝ่าย ชั้น ต้องขอสิทธิ์เข้าออกหรือไม่ หัวหน้าฝ่ายร่วมพิจารณาหรือไม่
export interface Dept { name: string; floor: number; needAccess: boolean; headReviews: boolean }
export interface SystemSettings { reviewDays: number; replyRemindDays: number; letterDays: number; startRemindDays: number; endRemindDays: number; maxRanks: number; fileMaxMB: number; retentionMonths: number; applicationOpens?: string; applicationCloses?: string; round1Opens?: string; round1Closes?: string; round2Opens?: string; round2Closes?: string; earliestStart?: string; latestEnd?: string }
export interface AuditEntry { id: string; at: string; actor: string; action: string; detail: string }
export interface Mail { id: string; at: string; to: string[]; subject: string; body: string }
export interface Position { name: string; dept: string; levels: Level[]; skills: number[]; faculties: Partial<Record<Level, string>>; need: string }
export interface ApplicantInput {
  name: string; institution: string; level: Level; type: string; faculty: string; major: string; year: string
  email: string; phone: string; coordinator: string; coordinatorEmail: string; intro: string; skills: string; portfolioUrl: string; startDate: string; endDate: string; ranks: string[]
}
export interface Application extends ApplicantInput {
  id: string; no: string; ownerId: string; rankIdx: number; status: Status; reason?: string
  consentAt: string; noticeVersion?: string; noticeAcknowledgedAt?: string; consentOutcome?: boolean; consentRevokedAt?: string; attachments?: Record<string, { name: string; size: number; type: string; data?: string }>; groupId?: string; applicationRound: 1 | 2; dept: string; round: 1 | 2; dueAt?: string; letterDue?: string
  decidedBy?: string; decidedById?: string; decidedByRole?: StaffRole; assignedMentorId?: string; cardConfirmedById?: string
  rejects: { rank: string; reason: string; by: string; at: string }[]
  letter?: { name: string; at: string; size?: number; type?: string; data?: string }
  reply?: { date: string; channel: string; file: string }
  cardConfirmedBy?: string; sentToHR?: string; cardReturned?: boolean
  returnLetter?: { no: string; date: string }
  transfers: { from: string; to: string; at: string }[]
  conduct: { by: string; at: string; text: string; removed?: boolean }[]
  remindedStart?: boolean; remindedEnd?: boolean; remindedReturn?: boolean
  history: { at: string; text: string }[]
}
export interface HrRow { id: string; no: string; name: string; level: string; institution: string; faculty: string; major: string; year: string; coordinator: string; startDate: string; endDate: string; dept: string; floor: number; status: Status; sentToHR?: string }
export interface Group {
  id: string; institution: string; letterNo: string; letterDate: string; startDate: string; endDate: string
  level: Level; type: string; dept?: string; replyDue: string; fileName: string; appIds: string[]
  invitees?: { name: string; email: string; token: string; claimed?: boolean; expiresAt: string; revokedAt?: string }[]
  createdBy: string; replied?: boolean; replyReminded?: boolean; returnLetter?: { no: string; date: string }
}
export interface Catalog { skills: string[]; positions: Position[]; institutions: string[]; depts: Dept[]; maxRanks: number; fileMaxMB: number; applicationOpens?: string; applicationCloses?: string; round1Opens?: string; round1Closes?: string; round2Opens?: string; round2Closes?: string; earliestStart?: string; latestEnd?: string }
export interface Rec { name: string; dept: string; score: number; skills: string[] }
export interface InstStat { institution: string; years: Record<string, number> }
export type Page = 'home' | 'login' | 'apply' | 'status' | 'coord' | 'mentor' | 'head' | 'staff' | 'hr'
export interface Ctx { sameInstitutionNow: number; instHistoryTotal: number; priorRejects: number; floor?: number; headReviews?: boolean }
export type AppFull = Application & { ctx?: Ctx }
export interface Dash { byStatus: Record<string, number>; nearEnd: { no: string; name: string; endDate: string }[]; byInstitution: Record<string, number>; byMentor: Record<string, number>; mentorNames: Record<string, string>; educationHistory: Record<string, number>; typeHistory: Record<string, number>; totalHistory: number }
export interface HrRow { id: string; no: string; name: string; level: string; institution: string; startDate: string; endDate: string; dept: string; floor: number; status: Status; sentToHR?: string }
