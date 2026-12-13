import { cn } from '@/lib/utils'
import type { LucideIcon } from 'lucide-react'
import { IconTile, type IconTone } from './IconTile'

export function StatCard({
  label,
  value,
  icon,
  tone = 'blue',
  hint,
}: {
  label: string
  value: string | number
  icon: LucideIcon
  tone?: IconTone
  hint?: string
}) {
  return (
    <div className="card-surface hover-lift flex items-center gap-4 p-4">
      <IconTile icon={icon} tone={tone} />
      <div className="min-w-0">
        <p className="truncate text-xs font-medium uppercase tracking-wide text-muted-foreground">
          {label}
        </p>
        <p className="mt-0.5 text-2xl font-semibold tabular-nums text-foreground">{value}</p>
        {hint && <p className={cn('text-xs text-muted-foreground')}>{hint}</p>}
      </div>
    </div>
  )
}
