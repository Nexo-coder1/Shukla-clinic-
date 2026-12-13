import { Link } from 'react-router-dom'
import { ShieldCheck } from 'lucide-react'
import { useLanguage } from '@/i18n/LanguageProvider'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { IconTile } from '@/components/ui/IconTile'
import { Logo } from '@/components/layout/Logo'

export default function PatientAccess() {
  const { t } = useLanguage()
  return (
    <div className="grid min-h-dvh place-items-center bg-background px-4 py-10">
      <div className="w-full max-w-md">
        <Link to="/" className="mb-6 inline-block">
          <Logo />
        </Link>
        <Card className="animate-fade-up p-6">
          <IconTile icon={ShieldCheck} tone="green" size="lg" />
          <h1 className="mt-4 text-xl font-semibold text-foreground">{t.auth.patientAccess}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{t.auth.patientAccessDesc}</p>
          <div className="mt-5 rounded-xl bg-muted/60 p-4 text-sm text-muted-foreground">
            {t.dashboard.phaseNote}
          </div>
          <Link to="/" className="mt-5 block">
            <Button variant="outline" fullWidth>
              {t.common.back}
            </Button>
          </Link>
        </Card>
      </div>
    </div>
  )
}
