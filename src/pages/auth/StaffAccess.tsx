import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ShieldAlert, LogIn } from 'lucide-react'
import { useAuth } from '@/auth/AuthProvider'
import { useLanguage } from '@/i18n/LanguageProvider'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Input, Label } from '@/components/ui/Input'
import { Logo } from '@/components/layout/Logo'
import { LanguageToggle, ThemeToggle } from '@/components/layout/Toggles'
import { IconTile } from '@/components/ui/IconTile'

const roleHome: Record<string, string> = {
  doctor: '/doctor',
  reception: '/reception',
  medical: '/medical',
  owner: '/owner',
  superadmin: '/superadmin',
}

export default function StaffAccess() {
  const { t } = useLanguage()
  const { user, status, signIn } = useAuth()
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
      // Redirect handled by the auth effect below via navigation on role load.
      navigate('/staff-access')
    } catch {
      setError(t.auth.invalid)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="grid min-h-dvh place-items-center bg-background px-4 py-10">
      <div className="w-full max-w-sm">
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
