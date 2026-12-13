import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

export type ThemeMode = 'light' | 'dark' | 'reading'

interface ThemeContextValue {
  theme: ThemeMode
  setTheme: (mode: ThemeMode) => void
  cycleTheme: () => void
}

const ThemeContext = createContext<ThemeContextValue | null>(null)
const STORAGE_KEY = 'shukla.theme'
const ORDER: ThemeMode[] = ['light', 'dark', 'reading']

const THEME_BG: Record<ThemeMode, string> = {
  light: '#EAF6FF',
  dark: '#0A1F44',
  reading: '#F3EDDF',
}

function readInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'light'
  const stored = window.localStorage.getItem(STORAGE_KEY)
  if (stored === 'light' || stored === 'dark' || stored === 'reading') return stored
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

/** Applies the theme to <html> before paint to avoid any white flash. */
function applyTheme(mode: ThemeMode) {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  root.classList.remove('light', 'dark', 'reading')
  if (mode === 'dark') root.classList.add('dark')
  if (mode === 'reading') root.classList.add('reading')
  root.dataset.theme = mode
  root.style.backgroundColor = THEME_BG[mode]
  root.style.colorScheme = mode === 'dark' ? 'dark' : 'light'
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) meta.setAttribute('content', THEME_BG[mode])
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>(readInitialTheme)

  const setTheme = useCallback((mode: ThemeMode) => {
    setThemeState(mode)
    window.localStorage.setItem(STORAGE_KEY, mode)
  }, [])

  const cycleTheme = useCallback(() => {
    setThemeState((prev) => {
      const next = ORDER[(ORDER.indexOf(prev) + 1) % ORDER.length]
      window.localStorage.setItem(STORAGE_KEY, next)
      return next
    })
  }, [])

  // useLayoutEffect runs before the browser paints, so switching themes never
  // shows a frame of the wrong background.
  useLayoutEffect(() => {
    applyTheme(theme)
  }, [theme])

  // Keep multiple tabs of the same clinic screen in sync.
  useEffect(() => {
    function onStorage(event: StorageEvent) {
      if (event.key !== STORAGE_KEY) return
      const next = event.newValue
      if (next === 'light' || next === 'dark' || next === 'reading') setThemeState(next)
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  // Follow the OS preference only while the user has not chosen a theme.
  useEffect(() => {
    const media = window.matchMedia?.('(prefers-color-scheme: dark)')
    if (!media) return
    function onChange(event: MediaQueryListEvent) {
      if (window.localStorage.getItem(STORAGE_KEY)) return
      setThemeState(event.matches ? 'dark' : 'light')
    }
    media.addEventListener?.('change', onChange)
    return () => media.removeEventListener?.('change', onChange)
  }, [])

  const value = useMemo(() => ({ theme, setTheme, cycleTheme }), [theme, setTheme, cycleTheme])
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme() {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider')
  return ctx
}
