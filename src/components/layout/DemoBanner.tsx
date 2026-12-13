import { useState } from 'react'
import { FlaskConical, RotateCcw } from 'lucide-react'
import { useAuth } from '@/auth/AuthProvider'
import { useLanguage } from '@/i18n/LanguageProvider'
import { seedDemoData } from '@/lib/demo/seed'

/**
 * Slim banner shown across the staff app while Demo Mode is active. Makes it
 * unmistakable that the data is sample data, and offers a one-click reset.
 */
export function DemoBanner() {
  const { demo } = useAuth()
  const { t } = useLanguage()
  const [resetting, setResetting] = useState(false)

  if (!demo) return null

  function reset() {
    setResetting(true)
    seedDemoData()
    window.location.reload()
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-500/25 bg-amber-500/10 px-4 py-2 text-sm sm:px-6">
      <p className="inline-flex items-center gap-2 font-medium text-amber-700 dark:text-amber-300">
        <FlaskConical className="h-4 w-4" />
        <span>{t.auth.demoBannerTitle}</span>
        <span className="hidden font-normal text-amber-700/80 dark:text-amber-300/80 sm:inline">
          — {t.auth.demoBannerDesc}
        </span>
      </p>
      <button
        type="button"
        onClick={reset}
        disabled={resetting}
        className="press inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold text-amber-700 hover:bg-amber-500/15 disabled:opacity-50 dark:text-amber-300"
      >
        <RotateCcw className="h-3.5 w-3.5" /> {t.auth.resetDemo}
      </button>
    </div>
  )
}
