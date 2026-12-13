import { Link } from 'react-router-dom'
import { Activity, Clock, Stethoscope, Users } from 'lucide-react'
import { useLanguage } from '@/i18n/LanguageProvider'
import { useDoc } from '@/hooks/useDoc'
import { useCollection } from '@/hooks/useCollection'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Logo } from '@/components/layout/Logo'
import { LanguageToggle, ThemeToggle } from '@/components/layout/Toggles'
import { StatCard } from '@/components/ui/StatCard'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { Badge } from '@/components/ui/Badge'
import { todayStr } from '@/lib/firestore'
import type { DoctorStatus, QueueStats, QueueToken } from '@/types/models'

export default function LiveQueuePage() {
  const { t } = useLanguage()
  const date = todayStr()
  const { data: stats } = useDoc<QueueStats>('queueStats', date)
  const { data: doctor } = useDoc<DoctorStatus>('doctorStatus', 'current')
  const { data: tokens } = useCollection<QueueToken>('queueTokens', {
    wheres: [['date', '==', date], ['status', '==', 'completed']],
    limitTo: 100,
  })

  const waiting = stats?.waiting ?? 0
  const avg = stats?.avgMinutes ?? 12
  const estWait = waiting * avg

  return (
    <div className="min-h-dvh bg-background">
      <header className="sticky top-0 z-20 border-b border-border bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <Link to="/">
            <Logo />
          </Link>
          <div className="flex items-center gap-2">
            <LanguageToggle />
            <ThemeToggle />
            <Link to="/">
              <Button variant="secondary" size="sm">{t.common.back}</Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-foreground">{t.mod.liveQueueTitle}</h1>
            <p className="text-sm text-muted-foreground">{t.mod.queueUpdated}</p>
          </div>
          <Badge tone="primary">{date}</Badge>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard label={t.mod.currentToken} value={stats?.currentToken ? `#${stats.currentToken}` : '—'} icon={Activity} tone="blue" />
          <StatCard label={t.mod.patientsAhead} value={waiting} icon={Users} tone="teal" />
          <StatCard label={t.mod.estWait} value={`${estWait} ${t.mod.minutes}`} icon={Clock} tone="amber" />
        </div>

        <Card className="mt-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Stethoscope className="h-4 w-4 text-primary" /> {t.mod.doctorStatus}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-3">
              <StatusBadge status={doctor?.state ?? 'available'} />
              {doctor?.note && <span className="text-sm text-muted-foreground">{doctor.note}</span>}
            </div>
          </CardContent>
        </Card>

        <Card className="mt-4">
          <CardHeader>
            <CardTitle>{t.mod.done}</CardTitle>
          </CardHeader>
          <CardContent>
            {tokens.length === 0 ? (
              <p className="text-sm text-muted-foreground">—</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {tokens.slice(0, 30).map((tok) => (
                  <span key={tok.id} className="rounded-lg bg-muted px-2.5 py-1 text-sm">
                    #{tok.tokenNumber}
                  </span>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <div className="mt-6 text-center">
          <Link to="/#book">
            <Button size="lg">{t.public.bookAppointment}</Button>
          </Link>
        </div>
      </main>
    </div>
  )
}
