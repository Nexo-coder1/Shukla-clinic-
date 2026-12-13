import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ShieldCheck, Activity, CalendarCheck, Search } from 'lucide-react'
import { useLanguage } from '@/i18n/LanguageProvider'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Input, Label } from '@/components/ui/Input'
import { IconTile } from '@/components/ui/IconTile'
import { Logo } from '@/components/layout/Logo'
import { LanguageToggle, ThemeToggle } from '@/components/layout/Toggles'
import { FeedbackForm } from '@/components/public/FeedbackForm'

export default function PatientAccess() {
  const { t } = useLanguage()
  const navigate = useNavigate()
  const [code, setCode] = useState('')

  function track() {
    const raw = code.trim()
    if (!raw) return
    const id = raw.includes('/') ? raw.split('/').filter(Boolean).pop() ?? '' : raw
    if (id) navigate(`/track/${id}`)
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
        <Card className="p-6">
          <IconTile icon={ShieldCheck} tone="green" size="lg" />
          <h1 className="mt-4 text-xl font-semibold text-foreground">{t.auth.patientAccess}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{t.auth.patientAccessDesc}</p>

          <div className="mt-5">
            <Label>{t.mod.enterPhoneToTrack}</Label>
            <div className="flex gap-2">
              <Input
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="/track/…"
                onKeyDown={(e) => e.key === 'Enter' && track()}
              />
              <Button onClick={track}>
                <Search className="h-4 w-4" /> {t.mod.track}
              </Button>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              {t.dashboard.phaseNote}
            </p>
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
