import { useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils'

/**
 * Apple-style launch screen.
 *
 * Shows the app icon with a soft glow and a numeric "loading" counter that
 * eases from 0 to 100 (cubic ease-out, ~1.1s), then fades out. It is rendered
 * once on first mount and is skipped instantly for returning in-app navigations
 * because it only mounts at the root of the app.
 *
 * Motion is reduced to a simple fade when the user prefers reduced motion.
 */
export function SplashScreen({ onDone }: { onDone: () => void }) {
  const [progress, setProgress] = useState(0)
  const [leaving, setLeaving] = useState(false)
  const raf = useRef<number>(0)
  const reduced =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

  useEffect(() => {
    const duration = reduced ? 420 : 1150
    const start = performance.now()

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration)
      // cubic ease-out: fast start, gentle settle
      const eased = 1 - Math.pow(1 - t, 3)
      setProgress(Math.round(eased * 100))
      if (t < 1) {
        raf.current = requestAnimationFrame(tick)
      } else {
        setLeaving(true)
        window.setTimeout(onDone, reduced ? 120 : 320)
      }
    }
    raf.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf.current)
  }, [onDone, reduced])

  return (
    <div
      className={cn(
        'fixed inset-0 z-[100] flex flex-col items-center justify-center bg-background transition-opacity duration-300',
        leaving ? 'pointer-events-none opacity-0' : 'opacity-100',
      )}
      role="status"
      aria-live="polite"
      aria-label="Loading Shukla Clinic"
    >
      {/* ambient glow */}
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/20 blur-3xl" />

      <div className="relative flex flex-col items-center">
        <img
          src="/icon-192.png"
          alt=""
          width={104}
          height={104}
          className={cn(
            'h-24 w-24 rounded-[1.6rem] shadow-lift',
            !reduced && 'animate-splash-pop',
          )}
        />
        <p className="mt-5 text-lg font-semibold tracking-tight text-foreground">
          Shukla <span className="text-primary">Clinic</span>
        </p>
        <p className="mt-1 text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
          Connected care
        </p>

        {/* counting number + progress bar */}
        <div className="mt-7 flex flex-col items-center gap-2">
          <span className="text-sm font-semibold tabular-nums text-muted-foreground">
            {progress}%
          </span>
          <div className="h-1 w-40 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary transition-[width] duration-100 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  )
}
