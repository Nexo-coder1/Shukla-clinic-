import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ShieldAlert, LogIn, FlaskConical, ArrowRight } from 'lucide-react'
import { useAuth } from '@/auth/AuthProvider'
import { useLanguage } from '@/i18n/LanguageProvider'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Input, Label } from '@/components/ui/Input'
import { Logo } from '@/components/layout/Logo'
import { LanguageToggle, ThemeToggle } from '@/components/layout/Toggles'
import { IconTile } from '@/components/ui/IconTile'
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from '@/lib/demo/seed'

const roleHome: Record<string, string> = {
  doctor: '/doctor',
  reception: '/reception',
  medical: '/medical',
  owner: '/owner',
  superadmin: '/superadmin',
}

export default function StaffAccess() {
  const { t } = useLanguage()
  const { user, status, signIn, demo, signInDemo } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  if (status === 'ready' && user?.role) {
    const from = (location.state as { from?: string } | null)?.from
    return <Navigate to={from ?? roleHome[user.role]} replace />
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      await signIn(email.trim(), password)
      navigate('/staff-access')
    } catch {
      setError(t.auth.invalid)
    } finally {
      setLoading(false)
    }
  }

  async function enterDemo(email: string) {
    setError(null)
    setLoading(true)
    try {
      await signInDemo(email)
    } catch {
      setError(t.auth.invalid)
      setLoading(false)
    }
  }

  return (
    <div className="grid min-h-dvh place-items-center bg-background px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 flex items-center justify-between">
          <Link to="/">
            <Logo />
          </Link>
          <div className="flex gap-2">
            <LanguageToggle />
            <ThemeToggle />
          </div>
        </div>

        <Card className="animate-fade-up p-6">
          <IconTile icon={ShieldAlert} tone="navy" size="lg" />
          <h1 className="mt-4 text-xl font-semibold text-foreground">{t.auth.title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{t.auth.subtitle}</p>

          {status === 'unconfigured' && (
            <div className="mt-4 rounded-xl bg-warning/10 p-3 text-sm text-warning">
              {t.auth.configMissing}
            </div>
          )}

          {demo && (
            <div className="mt-5 rounded-2xl border border-amber-500/25 bg-amber-500/5 p-4">
              <p className="flex items-center gap-2 text-sm font-semibold text-amber-700 dark:text-amber-300">
                <FlaskConical className="h-4 w-4" /> {t.auth.demoTitle}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{t.auth.demoDesc}</p>
              <div className="mt-3 grid gap-2">
                {DEMO_ACCOUNTS.map((account) => (
                  <button
                    key={account.email}
                    type="button"
                    disabled={loading}
                    onClick={() => enterDemo(account.email)}
                    className="press group flex items-center justify-between gap-2 rounded-xl border border-border bg-card px-3 py-2.5 text-left transition-colors hover:border-primary/40 hover:bg-primary/5 disabled:opacity-60"
                  >
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-foreground">{account.label}</span>
                      <span className="block truncate text-xs text-muted-foreground">{account.email}</span>
                    </span>
                    <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                  </button>
                ))}
              </div>
              <p className="mt-3 text-center text-xs text-muted-foreground">
                {t.auth.demoPassword}: <span className="font-mono font-semibold text-foreground">{DEMO_PASSWORD}</span>
              </p>
            </div>
          )}

          <form className="mt-5 space-y-4" onSubmit={onSubmit} noValidate>
            <div>
              <Label htmlFor="email">{t.auth.email}</Label>
              <Input
                id="email"
                type="email"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={status === 'unconfigured'}
                required
              />
            </div>
            <div>
              <Label htmlFor="password">{t.auth.password}</Label>
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={status === 'unconfigured'}
                required
              />
            </div>
            {error && <p className="text-sm text-danger">{error}</p>}
            <Button type="submit" fullWidth loading={loading} disabled={status === 'unconfigured'}>
              <LogIn className="h-4 w-4" />
              {loading ? t.auth.signingIn : t.auth.signIn}
            </Button>
          </form>

          <p className="mt-4 text-center text-sm text-muted-foreground">
            <Link to="/patient-access" className="font-medium text-primary hover:underline">
              {t.auth.patientAccess}
            </Link>
          </p>
        </Card>
      </div>
    </div>
  )
}
