import { Link } from 'react-router-dom'
import { ShieldX } from 'lucide-react'
import { useLanguage } from '@/i18n/LanguageProvider'
import { useAuth } from '@/auth/AuthProvider'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { IconTile } from '@/components/ui/IconTile'

export default function NoAccess() {
  const { t } = useLanguage()
  const { signOut } = useAuth()
  return (
    <div className="grid min-h-dvh place-items-center bg-background px-4">
      <Card className="animate-fade-up max-w-sm p-8 text-center">
        <IconTile icon={ShieldX} tone="rose" size="lg" className="mx-auto" />
        <h1 className="mt-4 text-lg font-semibold text-foreground">{t.auth.noAccess}</h1>
        <div className="mt-6 flex justify-center gap-2">
          <Link to="/">
            <Button variant="outline">{t.common.back}</Button>
          </Link>
          <Button onClick={() => signOut()}>{t.common.signOut}</Button>
        </div>
      </Card>
    </div>
  )
}
