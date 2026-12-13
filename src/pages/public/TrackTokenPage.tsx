import { Link, useParams } from 'react-router-dom'
import { Activity, Clock, Users, ShieldCheck, CheckCircle2, Ticket } from 'lucide-react'
import { useLanguage } from '@/i18n/LanguageProvider'
import { useDoc } from '@/hooks/useDoc'
import { useClinicSettings } from '@/services/settings'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Logo } from '@/components/layout/Logo'
import { LanguageToggle, ThemeToggle } from '@/components/layout/Toggles'
import { StatCard } from '@/components/ui/StatCard'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { formatDate } from '@/lib/utils'
import type { QueueStats, QueueToken } from '@/types/models'

/**
 * Capability-based tracking: the document id is an unguessable UUID shared by
 * clinic staff, so only the holder of the link can read this single token.
 */
export default function TrackTokenPage() {
  const { t, locale } = useLanguage()
  const { settings } = useClinicSettings()
  const { id } = useParams<{ id: string }>()
  const { data: token, loading } = useDoc<QueueToken>('queueTokens', id ?? null)
  const { data: stats } = useDoc<QueueStats>('queueStats', token?.date ?? null)

  const ahead =
    token && token.status === 'waiting' && stats?.currentToken != null
      ? Math.max(0, token.tokenNumber - stats.currentToken - 1)
      : null
  const doctorPhoto = settings.doctorPhotoUrl || '/demo-doctor.svg'

  return (
    <div className="min-h-dvh bg-background">
      <header className="border-b border-border">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-4 sm:px-6">
          <Link to="/">
            <Logo />
          </Link>
          <div className="flex gap-2">
            <LanguageToggle />
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        {loading ? (
          <div className="skeleton h-64 rounded-[2rem]" />
        ) : !token ? (
          <Card className="rounded-[2rem] p-8 text-center">
            <ShieldCheck className="mx-auto h-12 w-12 text-muted-foreground" />
            <p className="mt-3 text-sm text-muted-foreground">{t.mod.noActiveToken}</p>
            <Link to="/#book" className="mt-5 inline-block">
              <Button>{t.public.bookAppointment}</Button>
            </Link>
          </Card>
        ) : (
          <div className="animate-fade-up overflow-hidden rounded-[2rem] border border-primary/20 bg-gradient-to-br from-primary/10 via-card to-accent/15 p-6 text-center sm:p-10">
            <img
              src={doctorPhoto}
              alt={settings.doctorName}
              className="mx-auto h-20 w-20 rounded-3xl border-4 border-card object-cover shadow-soft"
            />
            <div className="mx-auto mt-4 inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-1.5 text-sm font-semibold text-primary">
              <Ticket className="h-4 w-4" /> {t.mod.yourToken}
            </div>
            <p className="mt-3 text-6xl font-black tracking-tight text-primary sm:text-7xl">#{token.tokenNumber}</p>
            <p className="mt-1 text-lg font-semibold text-foreground">{token.patientName}</p>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
              <StatusBadge status={token.status} />
              <span className="rounded-full bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground shadow-soft">
                {formatDate(token.date, locale)}
              </span>
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <StatCard
                label={t.mod.currentToken}
                value={stats?.currentToken ? `#${stats.currentToken}` : '—'}
                icon={Activity}
                tone="blue"
              />
              <StatCard
                label={t.mod.patientsAhead}
                value={ahead ?? '—'}
                icon={Users}
                tone="teal"
                hint={ahead != null ? `${ahead * (stats?.avgMinutes ?? 12)} ${t.mod.minutes}` : undefined}
              />
            </div>

            <p className="mt-4 flex items-center justify-center gap-2 text-xs text-muted-foreground">
              <Clock className="h-3.5 w-3.5" /> {t.mod.queueUpdated}
            </p>
            {token.status === 'completed' && (
              <p className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="h-4 w-4" /> {t.mod.done}
              </p>
            )}
          </div>
        )}

        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Link to="/">
            <Button variant="outline">{t.common.back}</Button>
          </Link>
          <Link to="/#book">
            <Button variant="secondary">{t.public.bookAppointment}</Button>
          </Link>
        </div>
      </main>
    </div>
  )
}
