import {
  createContext,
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
  signIn: (email: string, password: string) => Promise<void>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<ClinicUser | null>(null)
  const [status, setStatus] = useState<AuthContextValue['status']>(
    isFirebaseConfigured ? 'loading' : 'unconfigured',
  )

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) return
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

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      status,
      async signIn(email, password) {
        if (!auth) throw new Error('Firebase is not configured')
        await signInWithEmailAndPassword(auth, email, password)
      },
      async signOut() {
        if (auth) await fbSignOut(auth)
      },
    }),
    [user, status],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
