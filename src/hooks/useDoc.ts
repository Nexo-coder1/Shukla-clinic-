import { useEffect, useRef, useState } from 'react'
import { doc, onSnapshot } from 'firebase/firestore'
import { db, isFirebaseConfigured } from '@/lib/firebase'

export function useDoc<T>(collectionName: string, id: string | null) {
  const [data, setData] = useState<T | null>(null)
  const [loading, setLoading] = useState(Boolean(id) && isFirebaseConfigured)
  const [error, setError] = useState<string | null>(null)
  const mounted = useRef(true)

  useEffect(() => {
    mounted.current = true
    if (!isFirebaseConfigured || !db || !id) {
      setLoading(false)
      setData(null)
      return
    }
    setLoading(true)
    const unsub = onSnapshot(
      doc(db, collectionName, id),
      (snap) => {
        if (!mounted.current) return
        setData(snap.exists() ? ({ id: snap.id, ...(snap.data() as object) } as T) : null)
        setLoading(false)
      },
      (err) => {
        if (!mounted.current) return
        setError(err.message)
        setLoading(false)
      },
    )
    return () => {
      mounted.current = false
      unsub()
    }
  }, [collectionName, id])

  return { data, loading, error }
}
