import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut as fbSignOut,
  type User,
} from 'firebase/auth'
import { doc, getDoc } from 'firebase/firestore'
import { auth, db, isFirebaseConfigured } from '@/lib/firebase'
import { isDemoMode } from '@/lib/firestore'
import { DEMO_ACCOUNTS, DEMO_PASSWORD, ensureDemoSeed } from '@/lib/demo/seed'

export type Role = 'doctor' | 'reception' | 'medical' | 'owner' | 'superadmin'

export interface ClinicUser {
  uid: string
  email: string | null
  displayName: string | null
  role: Role | null
}

interface AuthContextValue {
  user: ClinicUser | null
  status: 'loading' | 'ready' | 'unconfigured'
  demo: boolean
  signIn: (email: string, password: string) => Promise<void>
  signInDemo: (email: string) => Promise<void>
  signOut: () => Promise<void>
}

const DEMO_SESSION_KEY = 'shukla.demo.session.v1'

const AuthContext = createContext<AuthContextValue | null>(null)

function readDemoSession(): ClinicUser | null {
  try {
    const raw = window.localStorage.getItem(DEMO_SESSION_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as ClinicUser
    if (!parsed?.email) return null
    return parsed
  } catch {
    return null
  }
}

function demoUserFor(email: string): ClinicUser | null {
  const account = DEMO_ACCOUNTS.find((a) => a.email.toLowerCase() === email.trim().toLowerCase())
  if (!account) return null
  return {
    uid: account.role,
    email: account.email,
    displayName: account.name,
    role: account.role,
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<ClinicUser | null>(() => (isDemoMode ? readDemoSession() : null))
  const [status, setStatus] = useState<AuthContextValue['status']>(isDemoMode ? 'ready' : 'loading')

  useEffect(() => {
    if (isDemoMode || !isFirebaseConfigured || !auth) return
    const unsub = onAuthStateChanged(auth, async (fbUser: User | null) => {
      if (!fbUser) {
        setUser(null)
        setStatus('ready')
        return
      }
      let role: Role | null = null
      let displayName: string | null = fbUser.displayName
      try {
        if (db) {
          const snap = await getDoc(doc(db, 'users', fbUser.uid))
          if (snap.exists()) {
            const data = snap.data()
            role = (data.role as Role) ?? null
            displayName = (data.displayName as string) ?? displayName
          }
        }
      } catch {
        // Role lookup failure should not block auth; guard treats role as null.
      }
      setUser({ uid: fbUser.uid, email: fbUser.email, displayName, role })
      setStatus('ready')
    })
    return unsub
  }, [])

  const signInDemo = useCallback(async (email: string) => {
    ensureDemoSeed()
    const next = demoUserFor(email)
    if (!next) throw new Error('Unknown demo account')
    window.localStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(next))
    setUser(next)
    setStatus('ready')
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      status,
      demo: isDemoMode,
      async signIn(email, password) {
        if (isDemoMode) {
          const account = DEMO_ACCOUNTS.find((a) => a.email.toLowerCase() === email.trim().toLowerCase())
          if (!account) throw new Error('No demo account with that email')
          if (password !== DEMO_PASSWORD) throw new Error('Incorrect password for the demo account')
          await signInDemo(account.email)
          return
        }
        if (!auth) throw new Error('Firebase is not configured')
        await signInWithEmailAndPassword(auth, email, password)
      },
      signInDemo,
      async signOut() {
        if (isDemoMode) {
          window.localStorage.removeItem(DEMO_SESSION_KEY)
          setUser(null)
          return
        }
        if (auth) await fbSignOut(auth)
      },
    }),
    [user, status, signInDemo],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
