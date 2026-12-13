import { Route, Routes } from 'react-router-dom'
import { RequireRole } from '@/auth/RequireRole'
import { AppShell } from '@/components/layout/AppShell'
import { navGroups } from '@/components/layout/navConfig'
import type { Role } from '@/auth/AuthProvider'
import PublicHome from '@/pages/public/PublicHome'
import PatientAccess from '@/pages/public/PatientAccess'
import StaffAccess from '@/pages/auth/StaffAccess'
import NoAccess from '@/pages/auth/NoAccess'
import DashboardPage from '@/pages/dashboard/DashboardPage'
import ModulePage from '@/pages/modules/ModulePage'

function PanelRoutes({ role, basePath }: { role: Role; basePath: string }) {
  const paths = navGroups
    .flatMap((g) => g.items)
    .filter((i) => i.roles.includes(role) && i.path !== '')
    .map((i) => i.path)

  return (
    <Route
      path={basePath}
      element={
        <RequireRole roles={[role]}>
          <AppShell basePath={basePath} />
        </RequireRole>
      }
    >
      <Route index element={<DashboardPage />} />
      {paths.map((p) => (
        <Route key={p} path={p} element={<ModulePage />} />
      ))}
    </Route>
  )
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<PublicHome />} />
      <Route path="/staff-access" element={<StaffAccess />} />
      <Route path="/patient-access" element={<PatientAccess />} />
      <Route path="/no-access" element={<NoAccess />} />
      <PanelRoutes role="doctor" basePath="/doctor" />
      <PanelRoutes role="reception" basePath="/reception" />
      <PanelRoutes role="medical" basePath="/medical" />
      <PanelRoutes role="owner" basePath="/owner" />
      <PanelRoutes role="superadmin" basePath="/superadmin" />
      <Route path="*" element={<PublicHome />} />
    </Routes>
  )
}
