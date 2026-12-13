import { Badge } from './Badge'
import { useLanguage } from '@/i18n/LanguageProvider'
import { statusLabel, statusTone } from '@/lib/status'

export function StatusBadge({ status }: { status: string }) {
  const { t } = useLanguage()
  return <Badge tone={statusTone(status)}>{statusLabel(status, t.mod)}</Badge>
}
