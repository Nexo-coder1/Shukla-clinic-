import { useEffect, useState } from 'react'
import { collection, getCountFromServer, query, where, Timestamp } from 'firebase/firestore'
import { db, isFirebaseConfigured } from '@/lib/firebase'

/**
 * Real Firestore count aggregation. Returns null while loading or when the
 * backend is not configured, so callers can render an honest state.
 */
export function useCollectionCount(
  collectionName: string,
  filters?: { field: string; op: '==' | '>=' | '<'; value: unknown }[],
) {
  const [count, setCount] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!isFirebaseConfigured || !db) {
      setCount(null)
      return
    }
    let active = true
    const ref = collection(db, collectionName)
    const constraints = (filters ?? []).map((f) => where(f.field, f.op, f.value))
    const q = constraints.length ? query(ref, ...constraints) : ref
    getCountFromServer(q)
      .then((snap) => active && setCount(snap.data().count))
      .catch((e: unknown) => active && setError(e instanceof Error ? e.message : 'Failed to load'))
    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [collectionName, JSON.stringify(filters)])

  return { count, error, configured: isFirebaseConfigured }
}

export function startOfToday(): Timestamp {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return Timestamp.fromDate(d)
}
