import { useEffect, useRef, useState } from 'react'
import { subscribeDoc } from '@/lib/firestore'

export function useDoc<T>(collectionName: string, id: string | null) {
  const [data, setData] = useState<T | null>(null)
  const [loading, setLoading] = useState(Boolean(id))
  const [error, setError] = useState<string | null>(null)
  const mounted = useRef(true)

  useEffect(() => {
    mounted.current = true
    if (!id) {
      setLoading(false)
      setData(null)
      return
    }
    setLoading(true)
    const unsub = subscribeDoc<T>(
      collectionName,
      id,
      (row) => {
        if (!mounted.current) return
        setData(row)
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
  }, [collectionName, id])

  return { data, loading, error }
}
