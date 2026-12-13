import { Link, useParams } from 'react-router-dom'
import { Activity, Clock, Users, ShieldCheck } from 'lucide-react'
import { useLanguage } from '@/i18n/LanguageProvider'
import { useDoc } from '@/hooks/useDoc'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Logo } from '@/components/layout/Logo'
import { LanguageToggle, ThemeToggle } from '@/components/layout/Toggles'
import { StatCard } from '@/components/ui/StatCard'
import { StatusBadge } from '@/components/ui/StatusBadge'
import type { QueueStats, QueueToken } from '@/types/models'

/**
 * Capability-based tracking: the document id is an unguessable UUID shared by
 * clinic staff, so only the holder of the link can read this single token.
 */
export default function TrackTokenPage() {
  const { t } = useLanguage()
  const { id } = useParams<{ id: string }>()
  const { data: token, loading } = useDoc<QueueToken>('queueTokens', id ?? null)
  const { data: stats } = useDoc<QueueStats>('queueStats', token?.date ?? null)

  const ahead =
    token && token.status === 'waiting' && stats?.currentToken != null
      ? Math.max(0, token.tokenNumber - stats.currentToken - 1)
      : null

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
        <Card className="p-6">
          {loading ? (
            <div className="skeleton h-40 rounded-xl" />
          ) : !token ? (
            <div className="py-8 text-center">
              <ShieldCheck className="mx-auto h-10 w-10 text-muted-foreground" />
              <p className="mt-3 text-sm text-muted-foreground">{t.mod.noActiveToken}</p>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">{t.mod.yourToken}</p>
                  <p className="text-4xl font-semibold text-foreground">#{token.tokenNumber}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{token.patientName}</p>
                </div>
                <StatusBadge status={token.status} />
              </div>

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <StatCard label={t.mod.currentToken} value={stats?.currentToken ? `#${stats.currentToken}` : '—'} icon={Activity} tone="blue" />
                <StatCard
                  label={t.mod.patientsAhead}
                  value={ahead ?? '—'}
                  icon={Users}
                  tone="teal"
                  hint={ahead != null ? `${ahead * (stats?.avgMinutes ?? 12)} ${t.mod.minutes}` : undefined}
                />
              </div>

              <p className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
                <Clock className="h-3.5 w-3.5" /> {t.mod.queueUpdated}
              </p>
            </>
          )}
        </Card>

        <div className="mt-6 text-center">
          <Link to="/">
            <Button variant="outline">{t.common.back}</Button>
          </Link>
        </div>
      </main>
    </div>
  )
}
