import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { translations, type Dictionary, type Language } from './translations'

interface LanguageContextValue {
  language: Language
  setLanguage: (lang: Language) => void
  t: Dictionary
  locale: string
}

const LanguageContext = createContext<LanguageContextValue | null>(null)
const STORAGE_KEY = 'shukla.language'

function readInitialLanguage(): Language {
  if (typeof window === 'undefined') return 'en'
  const stored = window.localStorage.getItem(STORAGE_KEY)
  if (stored === 'en' || stored === 'hi') return stored
  return navigator.language?.toLowerCase().startsWith('hi') ? 'hi' : 'en'
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(readInitialLanguage)

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang)
    window.localStorage.setItem(STORAGE_KEY, lang)
  }, [])

  // Typography is handled globally: the font stack puts Inter first for Latin
  // and Noto Sans Devanagari handles Devanagari glyphs via unicode-range, so
  // mixed Hindi + English text always renders correctly. We only need to keep
  // the document language attribute in sync (for spellcheck, screen readers and
  // correct line breaking).
  useLayoutEffect(() => {
    document.documentElement.lang = language
    document.documentElement.dataset.lang = language
  }, [language])

  const value = useMemo<LanguageContextValue>(
    () => ({
      language,
      setLanguage,
      t: translations[language],
      locale: language === 'hi' ? 'hi-IN' : 'en-IN',
    }),
    [language, setLanguage],
  )

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}

export function useLanguage() {
  const ctx = useContext(LanguageContext)
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider')
  return ctx
}
