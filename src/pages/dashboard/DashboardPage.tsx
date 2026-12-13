import { Link } from 'react-router-dom'
import {
  CalendarCheck,
  Users,
  Activity,
  Stethoscope,
  Pill,
  Receipt,
  Package,
  Wallet,
  ArrowRight,
  Clock,
} from 'lucide-react'
import { useAuth, type Role } from '@/auth/AuthProvider'
import { useLanguage } from '@/i18n/LanguageProvider'
import { useCollectionCount } from '@/hooks/useCollectionCount'
import { useCollection } from '@/hooks/useCollection'
import { useDoc } from '@/hooks/useDoc'
import { PageHeader } from '@/components/ui/PageHeader'
import { StatCard } from '@/components/ui/StatCard'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { SkeletonCard } from '@/components/ui/Skeleton'
import { Badge } from '@/components/ui/Badge'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { todayStr } from '@/lib/firestore'
import { formatTs } from '@/lib/firestore'
import type { Appointment, DoctorStatus, QueueStats, QueueToken } from '@/types/models'

type Tone = 'blue' | 'sky' | 'green' | 'amber' | 'rose' | 'teal' | 'violet' | 'navy'

interface StatDef {
  collection: string
  labelKey: string
  icon: typeof Users
  tone: Tone
  filters?: { field: string; op: '==' | '>=' | '<'; value: unknown }[]
}

const roleStats: Record<Role, StatDef[]> = {
  doctor: [
    { collection: 'queueTokens', labelKey: 'waiting', icon: Activity, tone: 'teal', filters: [{ field: 'status', op: '==', value: 'waiting' }] },
    { collection: 'consultations', labelKey: 'consultations', icon: Stethoscope, tone: 'green' },
    { collection: 'prescriptions', labelKey: 'prescriptions', icon: Pill, tone: 'amber' },
    { collection: 'patients', labelKey: 'patients', icon: Users, tone: 'violet' },
  ],
  reception: [
    { collection: 'appointments', labelKey: 'appointments', icon: CalendarCheck, tone: 'sky' },
    { collection: 'queueTokens', labelKey: 'waiting', icon: Activity, tone: 'teal', filters: [{ field: 'status', op: '==', value: 'waiting' }] },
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

function StatTile({ def }: { def: StatDef }) {
  const { t } = useLanguage()
  const { count } = useCollectionCount(def.collection, def.filters)
  const label = t.nav[def.labelKey as keyof typeof t.nav] ?? t.mod[def.labelKey as keyof typeof t.mod] ?? def.collection
  if (count === null) return <SkeletonCard />
  return <StatCard label={label} value={count} icon={def.icon} tone={def.tone} />
}

export default function DashboardPage() {
  const { user } = useAuth()
  const { t } = useLanguage()
  const role = (user?.role ?? 'doctor') as Role
  const stats = roleStats[role]
  const today = todayStr()

  const { data: doctorStatus } = useDoc<DoctorStatus>('doctorStatus', 'current')
  const { data: queueStats } = useDoc<QueueStats>('queueStats', today)
  const { data: todaysAppointments } = useCollection<Appointment>('appointments', {
    wheres: [['date', '==', today]],
    orderBy: [['slot', 'asc']],
    limitTo: 6,
  })
  const { data: waitingTokens } = useCollection<QueueToken>('queueTokens', {
    wheres: [
      ['date', '==', today],
      ['status', '==', 'waiting'],
    ],
    orderBy: [['tokenNumber', 'asc']],
    limitTo: 6,
  })

  const basePath = `/${role === 'superadmin' ? 'superadmin' : role}`

  return (
    <div>
      <PageHeader
        title={`${t.dashboard.welcome}, ${user?.displayName || user?.email?.split('@')[0] || ''}`}
        description={t.dashboard.overview}
        actions={<Badge tone="primary">{t.roles[role]}</Badge>}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => (
          <StatTile key={s.collection + s.labelKey} def={s} />
        ))}
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between pb-4">
            <CardTitle className="flex items-center gap-2">
              <CalendarCheck className="h-4 w-4 text-primary" /> {t.mod.appointmentsFor} {t.common.today}
            </CardTitle>
            <Link to={`${basePath}/appointments`} className="inline-flex items-center gap-1 text-sm font-medium text-primary">
              {t.common.view} <ArrowRight className="h-4 w-4" />
            </Link>
          </CardHeader>
          <CardContent className="pt-0">
            {todaysAppointments.length === 0 ? (
              <EmptyState
                icon={CalendarCheck}
                title={t.dashboard.emptyTitle}
                description={t.dashboard.emptyDesc}
                tone="blue"
              />
            ) : (
              <ul className="divide-y divide-border">
                {todaysAppointments.map((a) => (
                  <li key={a.id} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">{a.patientName}</p>
                      <p className="text-xs text-muted-foreground">
                        {a.slot || '—'} · {a.phone || '—'}
                      </p>
                    </div>
                    <StatusBadge status={a.status} />
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-primary" /> {t.mod.liveQueueTitle}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 pt-0">
            <div className="flex items-center justify-between rounded-xl bg-muted/60 p-3">
              <span className="text-sm text-muted-foreground">{t.mod.doctorStatus}</span>
              <StatusBadge status={doctorStatus?.state ?? 'closed'} />
            </div>
            <div className="flex items-center justify-between rounded-xl bg-muted/60 p-3">
              <span className="text-sm text-muted-foreground">{t.mod.currentToken}</span>
              <span className="text-lg font-semibold text-foreground">
                {queueStats?.currentToken ? `#${queueStats.currentToken}` : '—'}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-muted/60 p-3">
              <span className="text-sm text-muted-foreground">{t.mod.waiting}</span>
              <span className="text-lg font-semibold text-foreground">{queueStats?.waiting ?? waitingTokens.length}</span>
            </div>
            {waitingTokens.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {waitingTokens.map((tok) => (
                  <span key={tok.id} className="rounded-lg bg-primary/10 px-2 py-1 text-xs font-medium text-primary">
                    #{tok.tokenNumber}
                  </span>
                ))}
              </div>
            )}
            <Link
              to={`${basePath}/queue`}
              className="inline-flex items-center gap-1 text-sm font-medium text-primary"
            >
              {t.mod.liveQueue} <ArrowRight className="h-4 w-4" />
            </Link>
          </CardContent>
        </Card>
      </div>

      <Card className="mt-4">
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-primary" /> {t.mod.queueUpdated}
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <p className="text-sm text-muted-foreground">
            {doctorStatus?.note || t.dashboard.phaseNote}
            {doctorStatus?.updatedAt ? ` · ${formatTs(doctorStatus.updatedAt)}` : ''}
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
