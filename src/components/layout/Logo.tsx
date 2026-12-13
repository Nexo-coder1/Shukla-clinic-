import { Activity } from 'lucide-react'
import { cn } from '@/lib/utils'

export function Logo({ compact, className }: { compact?: boolean; className?: string }) {
  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-primary text-primary-foreground shadow-soft">
        <Activity className="h-5 w-5" strokeWidth={2.4} />
      </span>
      {!compact && (
        <span className="whitespace-nowrap text-[15px] font-semibold leading-tight text-foreground">
          Shukla <span className="text-primary">Clinic</span>
        </span>
      )}
    </div>
  )
}
