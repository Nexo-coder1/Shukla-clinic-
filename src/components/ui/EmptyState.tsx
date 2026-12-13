import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { IconTile, type IconTone } from './IconTile'

export function EmptyState({
  icon,
  title,
  description,
  action,
  tone = 'blue',
  className,
}: {
  icon: LucideIcon
  title: string
  description?: string
  action?: React.ReactNode
  tone?: IconTone
  className?: string
}) {
  return (
    <div className={cn('flex flex-col items-center justify-center px-6 py-14 text-center', className)}>
      <IconTile icon={icon} tone={tone} size="lg" />
      <h3 className="mt-4 text-base font-semibold text-foreground">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-sm text-muted-foreground">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}
