import {
  Activity,
  Banknote,
  CalendarCheck,
  ClipboardList,
  FileText,
  LayoutDashboard,
  Package,
  Pill,
  Receipt,
  Settings,
  Stethoscope,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react'
import type { Role } from '@/auth/AuthProvider'
import type { IconTone } from '@/components/ui/IconTile'

export interface NavItem {
  key: string
  path: string
  icon: LucideIcon
  tone: IconTone
  roles: Role[]
}

export interface NavGroup {
  titleKey: 'overview' | 'clinical' | 'store' | 'finance' | 'admin'
  items: NavItem[]
}

export const navGroups: NavGroup[] = [
  {
    titleKey: 'overview',
    items: [
      {
        key: 'dashboard',
        path: '',
        icon: LayoutDashboard,
        tone: 'blue',
        roles: ['doctor', 'reception', 'medical', 'owner', 'superadmin'],
      },
    ],
  },
  {
    titleKey: 'clinical',
    items: [
      {
        key: 'appointments',
        path: 'appointments',
        icon: CalendarCheck,
        tone: 'sky',
        roles: ['doctor', 'reception', 'owner'],
      },
      { key: 'patients', path: 'patients', icon: Users, tone: 'violet', roles: ['doctor', 'reception', 'owner'] },
      { key: 'queue', path: 'queue', icon: Activity, tone: 'teal', roles: ['doctor', 'reception', 'owner'] },
      {
        key: 'consultations',
        path: 'consultations',
        icon: Stethoscope,
        tone: 'green',
        roles: ['doctor', 'owner'],
      },
      {
        key: 'prescriptions',
        path: 'prescriptions',
        icon: FileText,
        tone: 'amber',
        roles: ['doctor', 'medical', 'owner'],
      },
    ],
  },
  {
    titleKey: 'store',
    items: [
      {
        key: 'medicalStore',
        path: 'medical-store',
        icon: Pill,
        tone: 'rose',
        roles: ['medical', 'owner'],
      },
      {
        key: 'inventory',
        path: 'inventory',
        icon: Package,
        tone: 'navy',
        roles: ['medical', 'owner'],
      },
    ],
  },
  {
    titleKey: 'finance',
    items: [
      { key: 'billing', path: 'billing', icon: Receipt, tone: 'blue', roles: ['medical', 'reception', 'owner'] },
      { key: 'payments', path: 'payments', icon: Banknote, tone: 'green', roles: ['medical', 'reception', 'owner'] },
      { key: 'udhaar', path: 'udhaar', icon: Wallet, tone: 'amber', roles: ['medical', 'owner'] },
      { key: 'reports', path: 'reports', icon: ClipboardList, tone: 'violet', roles: ['owner'] },
    ],
  },
  {
    titleKey: 'admin',
    items: [
      { key: 'staff', path: 'staff', icon: Users, tone: 'sky', roles: ['owner', 'superadmin'] },
      { key: 'settings', path: 'settings', icon: Settings, tone: 'navy', roles: ['owner', 'superadmin'] },
    ],
  },
]

export const groupTitle: Record<NavGroup['titleKey'], { en: string; hi: string }> = {
  overview: { en: 'Overview', hi: 'अवलोकन' },
  clinical: { en: 'Clinical', hi: 'क्लिनिकल' },
  store: { en: 'Medical Store', hi: 'मेडिकल स्टोर' },
  finance: { en: 'Finance', hi: 'वित्त' },
  admin: { en: 'Administration', hi: 'प्रशासन' },
}
