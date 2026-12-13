import {
  addDoc,
  collection,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp as fbServerTimestamp,
  setDoc,
  updateDoc,
  where,
  type DocumentData,
  type QueryConstraint,
  type Unsubscribe,
} from 'firebase/firestore'
import { Timestamp } from 'firebase/firestore'
import { db, isFirebaseConfigured } from './firebase'
import { demoStore, type WhereOp } from './demo/store'
import { ensureDemoSeed } from './demo/seed'

export type { WhereOp }

/**
 * Demo Mode is active whenever Firebase has not been configured. It uses a
 * small localStorage-backed store so the whole app can be explored and every
 * screen works, with clearly fictional sample data.
 */
export const isDemoMode = !isFirebaseConfigured

/** True when some backend (Firebase or Demo) can serve data. */
export const isBackendReady = true

if (isDemoMode) ensureDemoSeed()

export function requireDb() {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firebase is not configured. Add VITE_FIREBASE_* values to the environment file.')
  }
  return db
}

/** Firestore-compatible server timestamp, demo-safe. */
export function serverTimestamp() {
  return isDemoMode ? Timestamp.now() : fbServerTimestamp()
}

export function todayStr(d = new Date()): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function addDays(dateStr: string, days: number): string {
  const d = new Date(dateStr + 'T00:00:00')
  d.setDate(d.getDate() + days)
  return todayStr(d)
}

export interface QuerySpec {
  wheres?: Array<[string, WhereOp, unknown]>
  orderBy?: Array<[string, 'asc' | 'desc']>
  limitTo?: number
}

function buildQuery(collectionName: string, spec: QuerySpec) {
  const constraints: QueryConstraint[] = []
  for (const [field, op, value] of spec.wheres ?? []) constraints.push(where(field, op, value))
  for (const [field, dir] of spec.orderBy ?? []) constraints.push(orderBy(field, dir))
  if (spec.limitTo) constraints.push(limit(spec.limitTo))
  return query(collection(requireDb(), collectionName), ...constraints)
}

export function subscribeCollection<T>(
  collectionName: string,
  spec: QuerySpec,
  onData: (rows: T[]) => void,
  onError: (message: string) => void,
): Unsubscribe {
  if (isDemoMode) {
    const emit = () => onData(demoStore.list<T>(collectionName, spec))
    emit()
    return demoStore.subscribe(emit)
  }
  if (!db) {
    onData([])
    return () => {}
  }
  try {
    const q = buildQuery(collectionName, spec)
    return onSnapshot(
      q,
      (snap) => onData(snap.docs.map((d) => ({ id: d.id, ...(d.data() as object) }) as T)),
      (err) => onError(err.message),
    )
  } catch (err) {
    onError(err instanceof Error ? err.message : 'Query failed')
    return () => {}
  }
}

/** Live subscription to a single document. */
export function subscribeDoc<T>(
  collectionName: string,
  id: string | null,
  onData: (row: T | null) => void,
  onError: (message: string) => void,
): Unsubscribe {
  if (!id) {
    onData(null)
    return () => {}
  }
  if (isDemoMode) {
    const emit = () => onData(demoStore.get<T>(collectionName, id))
    emit()
    return demoStore.subscribe(emit)
  }
  if (!db) {
    onData(null)
    return () => {}
  }
  return onSnapshot(
    doc(db, collectionName, id),
    (snap) => onData(snap.exists() ? ({ id: snap.id, ...(snap.data() as object) } as T) : null),
    (err) => onError(err.message),
  )
}

export async function listCollection<T>(collectionName: string, spec: QuerySpec = {}): Promise<T[]> {
  if (isDemoMode) return demoStore.list<T>(collectionName, spec)
  const snap = await getDocs(buildQuery(collectionName, spec))
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as object) }) as T)
}

export async function countCollection(collectionName: string, spec: QuerySpec = {}): Promise<number> {
  if (isDemoMode) return demoStore.count(collectionName, spec)
  const snap = await getCountFromServer(buildQuery(collectionName, spec))
  return snap.data().count
}

export async function getDocData<T>(collectionName: string, id: string): Promise<T | null> {
  if (isDemoMode) return demoStore.get<T>(collectionName, id)
  const snap = await getDoc(doc(requireDb(), collectionName, id))
  return snap.exists() ? ({ id: snap.id, ...(snap.data() as object) } as T) : null
}

export async function createDoc(collectionName: string, data: DocumentData): Promise<string> {
  if (isDemoMode) {
    return demoStore.create(collectionName, { ...data, createdAt: serverTimestamp() })
  }
  const ref = await addDoc(collection(requireDb(), collectionName), {
    ...data,
    createdAt: serverTimestamp(),
  })
  return ref.id
}

export async function updateDocById(collectionName: string, id: string, data: DocumentData) {
  if (isDemoMode) {
    demoStore.update(collectionName, id, { ...data, updatedAt: serverTimestamp() })
    return
  }
  await updateDoc(doc(requireDb(), collectionName, id), { ...data, updatedAt: serverTimestamp() })
}

export async function setDocById(collectionName: string, id: string, data: DocumentData) {
  if (isDemoMode) {
    demoStore.set(collectionName, id, data, true)
    return
  }
  await setDoc(doc(requireDb(), collectionName, id), data, { merge: true })
}

export async function deleteDocById(collectionName: string, id: string) {
  if (isDemoMode) {
    demoStore.remove(collectionName, id)
    return
  }
  const { deleteDoc } = await import('firebase/firestore')
  await deleteDoc(doc(requireDb(), collectionName, id))
}

/** Atomically increments a counter document and returns the new value. */
export async function nextCounter(counterId: string): Promise<number> {
  if (isDemoMode) {
    const current = demoStore.get<{ value?: number }>('counters', counterId)?.value ?? 0
    const next = Number(current) + 1
    demoStore.set('counters', counterId, { value: next, updatedAt: Timestamp.now() }, true)
    return next
  }
  const database = requireDb()
  const ref = doc(database, 'counters', counterId)
  return runTransaction(database, async (tx) => {
    const snap = await tx.get(ref)
    const current = snap.exists() ? Number(snap.data().value ?? 0) : 0
    const next = current + 1
    tx.set(ref, { value: next, updatedAt: fbServerTimestamp() }, { merge: true })
    return next
  })
}

/** Transaction context that works with both Firebase and Demo Mode. */
export interface TxContext {
  get<T>(collectionName: string, id: string): Promise<T | null>
  set(collectionName: string, id: string, data: Record<string, unknown>, options?: { merge?: boolean }): void
  update(collectionName: string, id: string, data: Record<string, unknown>): void
}

export async function withTransaction<T>(fn: (tx: TxContext) => Promise<T>): Promise<T> {
  if (isDemoMode) {
    const writes: Array<() => void> = []
    const tx: TxContext = {
      async get<U>(name: string, id: string) {
        return demoStore.get<U>(name, id)
      },
      set(name, id, data, options) {
        writes.push(() => demoStore.set(name, id, data, options?.merge ?? true))
      },
      update(name, id, data) {
        writes.push(() => demoStore.update(name, id, data))
      },
    }
    const result = await fn(tx)
    for (const write of writes) write()
    return result
  }

  const database = requireDb()
  return runTransaction(database, async (transaction) => {
    const tx: TxContext = {
      async get<U>(name: string, id: string) {
        const snap = await transaction.get(doc(database, name, id))
        return snap.exists() ? ({ id: snap.id, ...(snap.data() as object) } as U) : null
      },
      set(name, id, data, options) {
        transaction.set(doc(database, name, id), data as DocumentData, options?.merge ? { merge: true } : {})
      },
      update(name, id, data) {
        transaction.update(doc(database, name, id), data as DocumentData)
      },
    }
    return fn(tx)
  })
}

export function tsMillis(value: unknown): number {
  if (!value) return 0
  if (typeof value === 'object' && value !== null && 'toMillis' in value) {
    return (value as { toMillis: () => number }).toMillis()
  }
  return 0
}

export function formatTs(value: unknown, locale = 'en-IN'): string {
  const ms = tsMillis(value)
  if (!ms) return '—'
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(ms))
}
