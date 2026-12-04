import type { AppFull, Application, ApplicantInput, AuditEntry, Catalog, Dash, Dept, Group, HrRow, InstStat, Mail, Rec, Role, StaffAccount, SystemSettings } from './types'
// เก็บบทบาท/ผู้ใช้ปัจจุบัน แล้วแนบไปกับทุกคำขอ (ต้นแบบ — ของจริงใช้ session จาก SSO)
const j = async <T,>(u: string, method = 'GET', body?: unknown): Promise<T> => {
  const r = await fetch('/api' + u, { method, credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) })
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error ?? 'เกิดข้อผิดพลาด')
  return r.json()
}
export const api = {
  authProviders: () => j<{ psu: boolean; thaiid: boolean; demo: boolean }>('/auth/providers'),
  authSession: () => j<{ authenticated: boolean; id?: string; role?: Role; roles?: Role[]; name?: string; consentAt?: string }>('/auth/session'),
  logout: () => j<{ ok: boolean }>('/auth/logout', 'POST'),
  switchRole: (role: Role) => j<{ ok: boolean }>('/auth/switch', 'POST', { role }),
  catalog: () => j<Catalog>('/catalog'),
  apps: () => j<Application[]>('/applications'),
  hrApps: () => j<HrRow[]>('/applications'),
  get: (id: string) => j<AppFull>(`/applications/${id}`),
  create: (b: ApplicantInput & { consentAt: string; noticeVersion: string; noticeAcknowledgedAt: string; consentOutcome: boolean; attachments: Record<string, { name: string; size: number; type: string; data: string }>; groupInviteToken?: string }) => j<Application>('/applications', 'POST', b),
  draft: () => j<{ draft: { v: ApplicantInput; ack: boolean; optionalConsent: boolean } | null }>('/applications/draft'),
  saveDraft: (b: { v: ApplicantInput; ack: boolean; optionalConsent: boolean }) => j<{ saved: boolean }>('/applications/draft', 'PUT', b),
  deleteDraft: () => j<{ deleted: boolean }>('/applications/draft', 'DELETE'),
  update: (id: string, b: Partial<ApplicantInput>) => j<Application>(`/applications/${id}`, 'PATCH', b),
  revokeConsent: (id: string) => j<Application>(`/applications/${id}`, 'PATCH', { action: 'revoke-consent' }),
  act: (id: string, action: string, p: Record<string, string | number> = {}) => j<Application>(`/applications/${id}/decision`, 'POST', { action, ...p }),
  assess: (level: string, skills: number[]) => j<Rec[]>('/assessment', 'POST', { level, skills }),
  stats: () => j<InstStat[]>('/stats/institutions'),
  staff: () => j<StaffAccount[]>('/staff'),
  saveStaff: (b: Omit<StaffAccount, 'id'> & { id?: string }) => j<StaffAccount>('/staff', b.id ? 'PATCH' : 'POST', b),
  deleteStaff: (id: string) => j<{ ok: boolean }>(`/staff?id=${encodeURIComponent(id)}`, 'DELETE'),
  admin: () => j<{ settings: SystemSettings; audits: AuditEntry[]; outbox: Mail[]; depts: Dept[]; institutions: string[] }>('/admin'),
  saveAdmin: (b: { settings?: SystemSettings; depts?: Dept[]; institutions?: string[] }) => j<{ settings: SystemSettings; depts: Dept[]; institutions: string[] }>('/admin', 'PATCH', b),
  groups: () => j<Group[]>('/groups'),
  createGroup: (b: unknown) => j<Group>('/groups', 'POST', b),
  groupAct: (id: string, action: string, p: Record<string, string> = {}) => j<Group>('/groups', 'PATCH', { id, action, ...p }),
  dashboard: () => j<Dash>('/dashboard'),
  job: (job: 'tick' | 'purge') => j<{ n: number }>('/jobs', 'POST', { job }),
  me: () => j<StaffAccount & { load: number }>('/me'),
  setCapacity: (capacity: number) => j<StaffAccount & { load: number }>('/me', 'PATCH', { capacity }),
}
