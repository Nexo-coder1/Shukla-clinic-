import { useTheme, type ThemeMode } from '@/theme/ThemeProvider'
import { useLanguage } from '@/i18n/LanguageProvider'
import { Moon, Sun, BookOpen, Languages } from 'lucide-react'
import { cn } from '@/lib/utils'

const themeIcons: Record<ThemeMode, typeof Sun> = {
  light: Sun,
  dark: Moon,
  reading: BookOpen,
}

export function ThemeToggle({ className }: { className?: string }) {
  const { theme, cycleTheme } = useTheme()
  const { t } = useLanguage()
  const Icon = themeIcons[theme]
  const label =
    theme === 'light' ? t.common.themeLight : theme === 'dark' ? t.common.themeDark : t.common.themeReading
  return (
    <button
      onClick={cycleTheme}
      className={cn(
        'press inline-flex h-10 items-center gap-2 rounded-xl border border-border bg-surface px-3 text-sm font-medium text-foreground hover:bg-muted',
        className,
      )}
      aria-label={`${t.common.theme}: ${label}`}
      title={`${t.common.theme}: ${label}`}
    >
      <Icon className="h-4 w-4 text-primary" />
      <span className="hidden sm:inline">{label}</span>
    </button>
  )
}

export function LanguageToggle({ className }: { className?: string }) {
  const { language, setLanguage } = useLanguage()
  return (
    <button
      onClick={() => setLanguage(language === 'en' ? 'hi' : 'en')}
      className={cn(
        'press inline-flex h-10 items-center gap-2 rounded-xl border border-border bg-surface px-3 text-sm font-medium text-foreground hover:bg-muted',
        className,
      )}
      aria-label="Switch language"
    >
      <Languages className="h-4 w-4 text-primary" />
      <span>{language === 'en' ? 'हिंदी' : 'English'}</span>
    </button>
  )
}
