import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

type Tone = 'blue' | 'sky' | 'navy' | 'green' | 'amber' | 'rose' | 'violet' | 'teal'

const tones: Record<Tone, string> = {
  blue: 'bg-glacier-blue/10 text-glacier-blue dark:bg-glacier-blue/20 dark:text-glacier-sky',
  sky: 'bg-glacier-sky/20 text-glacier-blue dark:bg-glacier-sky/20 dark:text-glacier-ice',
  navy: 'bg-glacier-navy/10 text-glacier-navy dark:bg-glacier-sky/15 dark:text-glacier-ice',
  green: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
  amber: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
  rose: 'bg-rose-500/10 text-rose-600 dark:text-rose-400',
  violet: 'bg-violet-500/10 text-violet-600 dark:text-violet-400',
  teal: 'bg-teal-500/10 text-teal-600 dark:text-teal-400',
}

/**
 * Colourful icon tile — gives every module a friendly, recognisable visual
 * while staying flat, clean and free of heavy gradients.
 */
export function IconTile({
  icon: Icon,
  tone = 'blue',
  size = 'md',
  className,
}: {
  icon: LucideIcon
  tone?: Tone
  size?: 'sm' | 'md' | 'lg'
  className?: string
}) {
  const box = size === 'sm' ? 'h-9 w-9 rounded-lg' : size === 'lg' ? 'h-14 w-14 rounded-2xl' : 'h-11 w-11 rounded-xl'
  const glyph = size === 'sm' ? 'h-4 w-4' : size === 'lg' ? 'h-7 w-7' : 'h-5 w-5'
  return (
    <span
      className={cn('inline-flex shrink-0 items-center justify-center', box, tones[tone], className)}
      aria-hidden="true"
    >
      <Icon className={glyph} strokeWidth={2} />
    </span>
  )
}

export type IconTone = Tone
