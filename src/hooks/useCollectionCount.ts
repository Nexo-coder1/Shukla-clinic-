import { useEffect, useState } from 'react'
import { Timestamp } from 'firebase/firestore'
import { countCollection, subscribeCollection } from '@/lib/firestore'
import type { QuerySpec, WhereOp } from '@/lib/firestore'

/**
 * Live collection count. Uses the same query engine as the rest of the app, so
 * it works in both Firebase and Demo Mode. Re-runs whenever the underlying
 * collection changes.
 */
export function useCollectionCount(
  collectionName: string,
  filters?: { field: string; op: WhereOp; value: unknown }[],
) {
  const [count, setCount] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const spec: QuerySpec = {
    wheres: (filters ?? []).map((f) => [f.field, f.op, f.value] as [string, WhereOp, unknown]),
  }
  const specKey = JSON.stringify(spec)

  useEffect(() => {
    let active = true
    const refresh = () => {
      countCollection(collectionName, JSON.parse(specKey) as QuerySpec)
        .then((value) => active && setCount(value))
        .catch((e: unknown) => active && setError(e instanceof Error ? e.message : 'Failed to load'))
    }
    refresh()
    const unsub = subscribeCollection<unknown>(collectionName, JSON.parse(specKey) as QuerySpec, () => refresh(), () => {})
    return () => {
      active = false
      unsub()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [collectionName, specKey])

  return { count, error, configured: true }
}

export function startOfToday(): Timestamp {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return Timestamp.fromDate(d)
}
