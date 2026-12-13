import { useLocation } from 'react-router-dom'
import type { LucideIcon } from 'lucide-react'
import { Boxes } from 'lucide-react'
import { useLanguage } from '@/i18n/LanguageProvider'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { navGroups } from '@/components/layout/navConfig'

function resolveIcon(pathname: string): LucideIcon {
  const slug = pathname.split('/').pop() ?? ''
  for (const g of navGroups) for (const item of g.items) if (item.path === slug) return item.icon
  return Boxes
}

function resolveLabel(pathname: string, nav: Record<string, string>): string {
  const slug = pathname.split('/').pop() ?? ''
  for (const g of navGroups) for (const item of g.items) if (item.path === slug) return nav[item.key] ?? slug
  return slug
}

export default function ModulePage() {
  const location = useLocation()
  const { t } = useLanguage()
  const Icon = resolveIcon(location.pathname)
  const label = resolveLabel(location.pathname, t.nav as unknown as Record<string, string>)

  return (
    <div>
      <PageHeader title={label} description={t.dashboard.overview} />
      <Card>
        <EmptyState icon={Icon} title={t.dashboard.emptyTitle} description={t.dashboard.phaseNote} tone="blue" />
      </Card>
    </div>
  )
}
