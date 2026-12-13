import { CalendarCheck, Users, Activity, Stethoscope, Pill, Receipt, Package, Wallet } from 'lucide-react'
import { useAuth, type Role } from '@/auth/AuthProvider'
import { useLanguage } from '@/i18n/LanguageProvider'
import { useCollectionCount, startOfToday } from '@/hooks/useCollectionCount'
import { PageHeader } from '@/components/ui/PageHeader'
import { StatCard } from '@/components/ui/StatCard'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { SkeletonCard } from '@/components/ui/Skeleton'
import { Badge } from '@/components/ui/Badge'

const roleStats: Record<Role, { collection: string; labelKey: string; icon: typeof Users; tone: 'blue' | 'sky' | 'green' | 'amber' | 'rose' | 'teal' | 'violet' | 'navy' }[]> = {
  doctor: [
    { collection: 'appointments', labelKey: 'appointments', icon: CalendarCheck, tone: 'sky' },
    { collection: 'queueTokens', labelKey: 'queue', icon: Activity, tone: 'teal' },
    { collection: 'patients', labelKey: 'patients', icon: Users, tone: 'violet' },
    { collection: 'consultations', labelKey: 'consultations', icon: Stethoscope, tone: 'green' },
  ],
  reception: [
    { collection: 'appointments', labelKey: 'appointments', icon: CalendarCheck, tone: 'sky' },
    { collection: 'queueTokens', labelKey: 'queue', icon: Activity, tone: 'teal' },
    { collection: 'patients', labelKey: 'patients', icon: Users, tone: 'violet' },
  ],
  medical: [
    { collection: 'prescriptions', labelKey: 'prescriptions', icon: Pill, tone: 'amber' },
    { collection: 'medicines', labelKey: 'inventory', icon: Package, tone: 'navy' },
    { collection: 'bills', labelKey: 'billing', icon: Receipt, tone: 'blue' },
  ],
  owner: [
    { collection: 'patients', labelKey: 'patients', icon: Users, tone: 'violet' },
    { collection: 'appointments', labelKey: 'appointments', icon: CalendarCheck, tone: 'sky' },
    { collection: 'bills', labelKey: 'billing', icon: Receipt, tone: 'blue' },
    { collection: 'payments', labelKey: 'payments', icon: Wallet, tone: 'green' },
  ],
  superadmin: [
    { collection: 'users', labelKey: 'staff', icon: Users, tone: 'violet' },
    { collection: 'patients', labelKey: 'patients', icon: Users, tone: 'teal' },
    { collection: 'auditLogs', labelKey: 'reports', icon: Receipt, tone: 'amber' },
  ],
}

function StatTile({
  collection,
  labelKey,
  icon,
  tone,
}: {
  collection: string
  labelKey: string
  icon: typeof Users
  tone: 'blue' | 'sky' | 'green' | 'amber' | 'rose' | 'teal' | 'violet' | 'navy'
}) {
  const { t } = useLanguage()
  const { count } = useCollectionCount(collection, [{ field: 'createdAt', op: '>=', value: startOfToday() }])
  const label = t.nav[labelKey as keyof typeof t.nav] ?? collection
  if (count === null) return <SkeletonCard />
  return <StatCard label={label} value={count} icon={icon} tone={tone} />
}

export default function DashboardPage() {
  const { user } = useAuth()
  const { t } = useLanguage()
  const role = (user?.role ?? 'doctor') as Role
  const stats = roleStats[role]

  return (
    <div>
      <PageHeader
        title={`${t.dashboard.welcome}, ${user?.displayName || user?.email?.split('@')[0] || ''}`}
        description={t.dashboard.overview}
        actions={<Badge tone="primary">{t.roles[role]}</Badge>}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => (
          <StatTile key={s.collection + s.labelKey} {...s} />
        ))}
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>{t.dashboard.overview}</CardTitle>
          </CardHeader>
          <CardContent>
            <EmptyState
              icon={Activity}
              title={t.dashboard.emptyTitle}
              description={t.dashboard.phaseNote}
              tone="blue"
            />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>{t.dashboard.quickActions}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">{t.dashboard.phaseNote}</p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
