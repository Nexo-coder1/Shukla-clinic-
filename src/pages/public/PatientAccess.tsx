import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ShieldCheck, Activity, CalendarCheck, Search } from 'lucide-react'
import { useLanguage } from '@/i18n/LanguageProvider'
import { isDemoMode, listCollection, todayStr } from '@/lib/firestore'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Input, Label } from '@/components/ui/Input'
import { IconTile } from '@/components/ui/IconTile'
import { Logo } from '@/components/layout/Logo'
import { LanguageToggle, ThemeToggle } from '@/components/layout/Toggles'
import { FeedbackForm } from '@/components/public/FeedbackForm'
import { useToast } from '@/components/ui/Toast'
import type { QueueToken } from '@/types/models'

export default function PatientAccess() {
  const { t } = useLanguage()
  const { notify } = useToast()
  const navigate = useNavigate()
  const [code, setCode] = useState('')
  const [looking, setLooking] = useState(false)

  async function track() {
    const raw = code.trim()
    if (!raw) return
    if (raw.includes('/')) {
      const id = raw.split('/').filter(Boolean).pop() ?? ''
      if (id) navigate(`/track/${id}`)
      return
    }
    const digits = raw.replace(/\D/g, '')
    if (digits.length < 10) {
      navigate(`/track/${raw}`)
      return
    }
    // Looking a token up by phone is only possible in Demo Mode: in production
    // the queue is staff-readable and patients use the unguessable tracking link.
    if (!isDemoMode) {
      notify(t.mod.trackLinkHint, 'warning')
      return
    }
    setLooking(true)
    try {
      const rows = await listCollection<QueueToken>('queueTokens', {
        wheres: [
          ['phone', '==', digits],
          ['date', '==', todayStr()],
        ],
        orderBy: [['tokenNumber', 'desc']],
        limitTo: 1,
      })
      const latest = rows[0]
      if (latest) navigate(`/track/${latest.id}`)
      else notify(t.mod.noActiveToken, 'warning')
    } catch (err) {
      notify(err instanceof Error ? err.message : t.mod.somethingWrong, 'error')
    } finally {
      setLooking(false)
    }
  }

  return (
    <div className="min-h-dvh bg-background">
      <header className="border-b border-border">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-4 sm:px-6">
          <Link to="/"><Logo /></Link>
          <div className="flex gap-2">
            <LanguageToggle />
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-5 px-4 py-10 sm:px-6">
        <Card className="rounded-[2rem] p-6 sm:p-8">
          <IconTile icon={ShieldCheck} tone="green" size="lg" />
          <h1 className="mt-4 text-xl font-semibold text-foreground">{t.auth.patientAccess}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{t.auth.patientAccessDesc}</p>

          <div className="mt-5">
            <Label>{t.mod.enterPhoneToTrack}</Label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="9876543210"
                inputMode="numeric"
                onKeyDown={(e) => e.key === 'Enter' && track()}
              />
              <Button onClick={track} loading={looking}>
                <Search className="h-4 w-4" /> {t.mod.track}
              </Button>
            </div>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <Link to="/#book">
              <Button variant="secondary" fullWidth>
                <CalendarCheck className="h-4 w-4" /> {t.public.bookAppointment}
              </Button>
            </Link>
            <Link to="/live-queue">
              <Button variant="outline" fullWidth>
                <Activity className="h-4 w-4" /> {t.mod.liveQueue}
              </Button>
            </Link>
          </div>
        </Card>

        <FeedbackForm />
      </main>
    </div>
  )
}
