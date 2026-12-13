import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type DocumentData,
  type QueryConstraint,
  type Unsubscribe,
} from 'firebase/firestore'
import { db, isFirebaseConfigured } from './firebase'

export function requireDb() {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firebase is not configured. Add VITE_FIREBASE_* values to the environment file.')
  }
  return db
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
  wheres?: Array<[string, '==' | '!=' | '>=' | '<=' | '>' | '<' | 'array-contains', unknown]>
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
  if (!isFirebaseConfigured || !db) {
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

export async function listCollection<T>(collectionName: string, spec: QuerySpec = {}): Promise<T[]> {
  const snap = await getDocs(buildQuery(collectionName, spec))
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as object) }) as T)
}

export async function getDocData<T>(collectionName: string, id: string): Promise<T | null> {
  const snap = await getDoc(doc(requireDb(), collectionName, id))
  return snap.exists() ? ({ id: snap.id, ...(snap.data() as object) } as T) : null
}

export async function createDoc(collectionName: string, data: DocumentData): Promise<string> {
  const ref = await addDoc(collection(requireDb(), collectionName), {
    ...data,
    createdAt: serverTimestamp(),
  })
  return ref.id
}

export async function updateDocById(collectionName: string, id: string, data: DocumentData) {
  await updateDoc(doc(requireDb(), collectionName, id), { ...data, updatedAt: serverTimestamp() })
}

export async function setDocById(collectionName: string, id: string, data: DocumentData) {
  await setDoc(doc(requireDb(), collectionName, id), data, { merge: true })
}

/** Atomically increments a counter document and returns the new value. */
export async function nextCounter(counterId: string): Promise<number> {
  const database = requireDb()
  const ref = doc(database, 'counters', counterId)
  return runTransaction(database, async (tx) => {
    const snap = await tx.get(ref)
    const current = snap.exists() ? Number(snap.data().value ?? 0) : 0
    const next = current + 1
    tx.set(ref, { value: next, updatedAt: serverTimestamp() }, { merge: true })
    return next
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
