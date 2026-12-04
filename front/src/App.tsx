import { useCallback, useEffect, useState } from 'react'
import { api } from './api'
import type { Catalog, Page, Role } from './types'
import Header from './components/Header'
import Footer from './components/Footer'
import Sidebar from './components/Sidebar'
import Home from './pages/Home'
import Login from './pages/Login'
import Apply from './pages/Apply'
import Status from './pages/Status'
import Review from './pages/Review'
import Hr from './pages/Hr'
import Groups from './pages/Groups'
import StaffManagement, { type AdminSection } from './pages/StaffManagement'
import { ROLE_PAGE } from './ui'
export default function App() {
  const [page, setPage] = useState<Page>('home'); const [role, setRole] = useState<Role | null>(null)
  const [me, setMe] = useState({ id: '', name: '', roles: [] as Role[] }); const [consentAt, setConsentAt] = useState('')
  const [sec, setSec] = useState<AdminSection>('overview'); const [catalog, setCatalog] = useState<Catalog | null>(null)
  const loadCatalog = useCallback(() => { api.catalog().then(setCatalog).catch(console.error) }, [])
  useEffect(loadCatalog, [loadCatalog])
  useEffect(() => { api.authSession().then(s => { if (s.authenticated && s.role && s.id) { setRole(s.role); setMe({ id: s.id, name: s.name ?? '', roles: s.roles ?? [s.role] }); setConsentAt(s.consentAt ?? ''); setPage(ROLE_PAGE[s.role] as Page) } }).catch(() => undefined) }, [])
  const go = (p: Page) => { setPage(p); window.scrollTo(0, 0) }
  const switchRole = (r: Role) => { api.switchRole(r).then(() => { setRole(r); go(ROLE_PAGE[r] as Page) }).catch(console.error) }
  const afterMockLogin = () => { api.authSession().then(s => { if (s.authenticated && s.role && s.id) { setRole(s.role); setMe({ id: s.id, name: s.name ?? '', roles: s.roles ?? [s.role] }); setConsentAt(s.consentAt ?? ''); go(ROLE_PAGE[s.role] as Page) } }) }
  const logout = () => { api.logout().finally(() => { setRole(null); setMe({ id: '', name: '', roles: [] }); setConsentAt(''); go('home') }) }
  if (role && role !== 'student' && page !== 'home' && page !== 'login') return (
    <div className="shell">
      <Sidebar role={role} roles={me.roles} name={me.name} sec={sec} setSec={setSec} onSwitch={switchRole} onHome={() => go('home')} onLogout={logout} />
      <main className="shell-main">
        {page === 'mentor' && <Review role="mentor" catalog={catalog} />}
        {page === 'head' && <Review role="head" catalog={catalog} />}
        {page === 'hr' && <Hr />}
        {page === 'coord' && <Groups catalog={catalog} admin={false} />}
        {page === 'staff' && role === 'admin' && <StaffManagement section={sec} setSection={setSec} catalog={catalog} reloadCatalog={loadCatalog} />}
      </main>
    </div>
  )
  return (
    <>
      <Header page={page} role={role} go={go} onLogout={logout} />
      <main>
        {page === 'home' && <Home catalog={catalog} go={go} />}
        {page === 'login' && <Login onLogin={afterMockLogin} />}
        {page === 'apply' && catalog && consentAt && <Apply catalog={catalog} consentAt={consentAt} onDone={() => go('status')} />}
        {page === 'status' && <Status catalog={catalog} go={go} />}
      </main>
      {(page === 'home' || page === 'login') && <Footer />}
    </>
  )
}
