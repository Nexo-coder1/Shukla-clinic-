import { Link } from 'react-router-dom'
import { Activity, Clock, Stethoscope, Users, Ticket, CheckCircle2, DoorClosed } from 'lucide-react'
import { useLanguage } from '@/i18n/LanguageProvider'
import { useDoc } from '@/hooks/useDoc'
import { useCollection } from '@/hooks/useCollection'
import { Card, CardTitle } from '@/components/ui/Card'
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
    wheres: [['date', '==', date]],
    orderBy: [['tokenNumber', 'asc']],
    limitTo: 200,
  })

  const waiting = tokens.filter((x) => x.status === 'waiting')
  const inConsult = tokens.find((x) => x.status === 'in-consultation') ?? null
  const done = tokens.filter((x) => x.status === 'completed')
  const avg = stats?.avgMinutes ?? 12
  const estWait = waiting.length * avg

  const state = doctor?.state ?? 'closed'
  const running = state === 'available' || state === 'in-consultation'
  const headline = running
    ? t.public.doctorNowRunning
    : state === 'closed'
      ? t.public.doctorNowClosed
      : t.public.doctorNowPaused
  const StatusIcon = running ? CheckCircle2 : state === 'closed' ? DoorClosed : Clock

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
          <StatCard label={t.mod.currentToken} value={inConsult ? `#${inConsult.tokenNumber}` : stats?.currentToken ? `#${stats.currentToken}` : '—'} icon={Activity} tone="blue" />
          <StatCard label={t.mod.patientsAhead} value={waiting.length} icon={Users} tone="teal" />
          <StatCard label={t.mod.estWait} value={`${estWait} ${t.mod.minutes}`} icon={Clock} tone="amber" />
        </div>

        <Card className="mt-6 overflow-hidden rounded-[2rem]">
          <div className="flex items-center gap-4 border-b border-border p-6">
            <span className={`grid h-14 w-14 shrink-0 place-items-center rounded-2xl ${running ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' : 'bg-muted text-muted-foreground'}`}>
              <StatusIcon className="h-7 w-7" strokeWidth={2.2} />
            </span>
            <div className="min-w-0">
              <p className="text-lg font-bold text-foreground sm:text-xl">{headline}</p>
              <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <Stethoscope className="h-3.5 w-3.5" />
                {t.mod.doctorStatus}: <StatusBadge status={state} />
              </p>
              {doctor?.note && <p className="mt-0.5 truncate text-xs text-muted-foreground">{doctor.note}</p>}
            </div>
          </div>

          <div className="grid gap-0 sm:grid-cols-2">
            <div className="border-b border-border p-6 sm:border-b-0 sm:border-r">
              <CardTitle className="mb-3 flex items-center gap-2">
                <Ticket className="h-4 w-4 text-primary" /> {t.mod.waiting}
              </CardTitle>
              {waiting.length === 0 ? (
                <p className="text-sm text-muted-foreground">—</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {waiting.map((tok) => (
                    <span
                      key={tok.id}
                      className={`rounded-xl px-3 py-1.5 text-sm font-semibold ${
                        tok.priority === 'emergency'
                          ? 'bg-danger/10 text-danger'
                          : 'bg-primary/10 text-primary'
                      }`}
                    >
                      #{tok.tokenNumber}
                    </span>
                  ))}
                </div>
              )}
            </div>
            <div className="p-6">
              <CardTitle className="mb-3 flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" /> {t.mod.done}
              </CardTitle>
              {done.length === 0 ? (
                <p className="text-sm text-muted-foreground">—</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {done.map((tok) => (
                    <span key={tok.id} className="rounded-xl bg-muted px-3 py-1.5 text-sm font-medium text-muted-foreground">
                      #{tok.tokenNumber}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </Card>

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link to="/#book">
            <Button size="lg">{t.public.bookAppointment}</Button>
          </Link>
          <Link to="/patient-access">
            <Button size="lg" variant="outline">{t.mod.track}</Button>
          </Link>
        </div>
      </main>
    </div>
  )
}
