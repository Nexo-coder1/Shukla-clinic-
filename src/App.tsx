import { useCallback, useState, type ComponentType } from 'react'
import { Route, Routes } from 'react-router-dom'
import { SplashScreen } from '@/components/layout/SplashScreen'
import { RequireRole } from '@/auth/RequireRole'
import { AppShell } from '@/components/layout/AppShell'
import { navGroups } from '@/components/layout/navConfig'
import type { Role } from '@/auth/AuthProvider'
import PublicHome from '@/pages/public/PublicHome'
import LiveQueuePage from '@/pages/public/LiveQueuePage'
import TrackTokenPage from '@/pages/public/TrackTokenPage'
import PatientAccess from '@/pages/public/PatientAccess'
import StaffAccess from '@/pages/auth/StaffAccess'
import NoAccess from '@/pages/auth/NoAccess'
import DashboardPage from '@/pages/dashboard/DashboardPage'
import AppointmentsPage from '@/pages/appointments/AppointmentsPage'
import PatientsPage from '@/pages/patients/PatientsPage'
import QueuePage from '@/pages/queue/QueuePage'
import ConsultationsPage from '@/pages/consultations/ConsultationsPage'
import PrescriptionsPage from '@/pages/prescriptions/PrescriptionsPage'
import MedicalStorePage from '@/pages/medical-store/MedicalStorePage'
import InventoryPage from '@/pages/inventory/InventoryPage'
import BillingPage from '@/pages/billing/BillingPage'
import PaymentsPage from '@/pages/payments/PaymentsPage'
import UdhaarPage from '@/pages/udhaar/UdhaarPage'
import ReportsPage from '@/pages/reports/ReportsPage'
import StaffPage from '@/pages/staff/StaffPage'
import SettingsPage from '@/pages/settings/SettingsPage'

const pageByKey: Record<string, ComponentType> = {
  appointments: AppointmentsPage,
  patients: PatientsPage,
  queue: QueuePage,
  consultations: ConsultationsPage,
  prescriptions: PrescriptionsPage,
  medicalStore: MedicalStorePage,
  inventory: InventoryPage,
  billing: BillingPage,
  payments: PaymentsPage,
  udhaar: UdhaarPage,
  reports: ReportsPage,
  staff: StaffPage,
  settings: SettingsPage,
}

/**
 * Builds the route tree for one staff panel. This returns a real <Route>
 * element (not a component) because every direct child of <Routes> must be a
 * <Route> or a fragment.
 */
function panelRoute(role: Role, basePath: string) {
  const items = navGroups
    .flatMap((g) => g.items)
    .filter((i) => i.roles.includes(role) && i.path !== '')

  return (
    <Route
      key={basePath}
      path={basePath}
      element={
        <RequireRole roles={[role]}>
          <AppShell basePath={basePath} />
        </RequireRole>
      }
    >
      <Route index element={<DashboardPage />} />
      {items.map((item) => {
        const Page = pageByKey[item.key]
        return Page ? <Route key={item.path} path={item.path} element={<Page />} /> : null
      })}
    </Route>
  )
}

const SPLASH_KEY = 'shukla.splash.shown'

function readSplashDone(): boolean {
  try {
    return window.sessionStorage.getItem(SPLASH_KEY) === '1'
  } catch {
    return false
  }
}

export default function App() {
  const [splashDone, setSplashDone] = useState(readSplashDone)

  const finishSplash = useCallback(() => {
    try {
      window.sessionStorage.setItem(SPLASH_KEY, '1')
    } catch {
      /* ignore */
    }
    setSplashDone(true)
  }, [])

  return (
    <>
      {!splashDone && <SplashScreen onDone={finishSplash} />}
      <Routes>
      <Route path="/" element={<PublicHome />} />
      <Route path="/live-queue" element={<LiveQueuePage />} />
      <Route path="/track/:id" element={<TrackTokenPage />} />
      <Route path="/staff-access" element={<StaffAccess />} />
      <Route path="/patient-access" element={<PatientAccess />} />
      <Route path="/no-access" element={<NoAccess />} />
      {panelRoute('doctor', '/doctor')}
      {panelRoute('reception', '/reception')}
      {panelRoute('medical', '/medical')}
      {panelRoute('owner', '/owner')}
      {panelRoute('superadmin', '/superadmin')}
      <Route path="*" element={<PublicHome />} />
      </Routes>
    </>
  )
}
