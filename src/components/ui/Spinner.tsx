import { cn } from '@/lib/utils'

export function Spinner({ className, label }: { className?: string; label?: string }) {
  return (
    <div className="inline-flex items-center gap-2 text-muted-foreground" role="status" aria-live="polite">
      <span
        className={cn(
          'h-5 w-5 animate-spin rounded-full border-2 border-border border-t-primary',
          className,
        )}
      />
      {label ? <span className="text-sm">{label}</span> : <span className="sr-only">Loading</span>}
    </div>
  )
}
