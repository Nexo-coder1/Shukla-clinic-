import { useEffect, useMemo, useRef, useState } from 'react'
import { isFirebaseConfigured } from '@/lib/firebase'
import { subscribeCollection, type QuerySpec } from '@/lib/firestore'

export interface CollectionState<T> {
  data: T[]
  loading: boolean
  error: string | null
  configured: boolean
}

/**
 * Live Firestore collection subscription. `spec` is serialised for dependency
 * tracking, so pass plain primitives (strings/numbers/booleans) in filters.
 */
export function useCollection<T>(collectionName: string, spec: QuerySpec = {}): CollectionState<T> {
  const [data, setData] = useState<T[]>([])
  const [loading, setLoading] = useState(isFirebaseConfigured)
  const [error, setError] = useState<string | null>(null)
  const specKey = useMemo(() => JSON.stringify(spec), [spec])
  const mounted = useRef(true)

  useEffect(() => {
    mounted.current = true
    if (!isFirebaseConfigured) {
      setLoading(false)
      setData([])
      return
    }
    setLoading(true)
    const unsub = subscribeCollection<T>(
      collectionName,
      JSON.parse(specKey) as QuerySpec,
      (rows) => {
        if (!mounted.current) return
        setData(rows)
        setLoading(false)
      },
      (message) => {
        if (!mounted.current) return
        setError(message)
        setLoading(false)
      },
    )
    return () => {
      mounted.current = false
      unsub()
    }
  }, [collectionName, specKey])

  return { data, loading, error, configured: isFirebaseConfigured }
}
