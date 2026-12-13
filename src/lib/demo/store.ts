/**
 * Tiny in-browser database used by Demo Mode.
 *
 * It mirrors the small subset of Firestore the app relies on — collections,
 * equality/range filters, ordering, limits, live subscriptions and counters —
 * and persists to localStorage so a demo session survives a refresh.
 *
 * This is intentionally simple: it is a demo, not a production database. Real
 * deployments use Firebase (see src/lib/firestore.ts).
 */
import { Timestamp } from 'firebase/firestore'

export type DemoRow = Record<string, unknown> & { id: string }

export type WhereOp = '==' | '!=' | '>=' | '<=' | '>' | '<' | 'array-contains'

export interface QuerySpec {
  wheres?: Array<[string, WhereOp, unknown]>
  orderBy?: Array<[string, 'asc' | 'desc']>
  limitTo?: number
}

const STORAGE_KEY = 'shukla.demo.v1'

type Store = Record<string, Record<string, DemoRow>>

function readStore(): Store {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return {}
    return JSON.parse(raw) as Store
  } catch {
    return {}
  }
}

/** Converts a stored plain value back into a Firestore Timestamp. */
function revive(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(revive)
  if (value && typeof value === 'object') {
    const obj = value as Record<string, unknown>
    if (obj.__ts === true && typeof obj.ms === 'number') return Timestamp.fromMillis(obj.ms as number)
    const out: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(obj)) out[k] = revive(v)
    return out
  }
  return value
}

/** Serialises a Timestamp for localStorage, leaving everything else intact. */
function dehydrate(value: unknown): unknown {
  if (value instanceof Timestamp) return { __ts: true, ms: value.toMillis() }
  if (Array.isArray(value)) return value.map(dehydrate)
  if (value && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype) {
    const out: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) out[k] = dehydrate(v)
    return out
  }
  return value
}

function millis(value: unknown): number {
  if (value && typeof value === 'object' && 'toMillis' in value) {
    return (value as { toMillis: () => number }).toMillis()
  }
  if (value instanceof Date) return value.getTime()
  if (typeof value === 'number') return value
  return 0
}

function compare(a: unknown, b: unknown): number {
  if (a === b) return 0
  if (a == null && b == null) return 0
  if (a == null) return -1
  if (b == null) return 1
  const am = millis(a)
  const bm = millis(b)
  if (am || bm) return am - bm
  if (typeof a === 'number' && typeof b === 'number') return a - b
  return String(a).localeCompare(String(b))
}

function matches(row: DemoRow, wheres: NonNullable<QuerySpec['wheres']>): boolean {
  for (const [field, op, expected] of wheres) {
    const actual = row[field]
    switch (op) {
      case '==':
        if (compare(actual, expected) !== 0) return false
        break
      case '!=':
        if (compare(actual, expected) === 0) return false
        break
      case '>':
        if (compare(actual, expected) <= 0) return false
        break
      case '>=':
        if (compare(actual, expected) < 0) return false
        break
      case '<':
        if (compare(actual, expected) >= 0) return false
        break
      case '<=':
        if (compare(actual, expected) > 0) return false
        break
      case 'array-contains':
        if (!Array.isArray(actual) || !actual.some((v) => compare(v, expected) === 0)) return false
        break
    }
  }
  return true
}

function queryRows(table: Record<string, DemoRow>, spec: QuerySpec): DemoRow[] {
  let rows = Object.values(table)
  if (spec.wheres?.length) rows = rows.filter((r) => matches(r, spec.wheres!))
  if (spec.orderBy?.length) {
    rows = [...rows].sort((a, b) => {
      for (const [field, dir] of spec.orderBy!) {
        const cmp = compare(a[field], b[field])
        if (cmp !== 0) return dir === 'desc' ? -cmp : cmp
      }
      return 0
    })
  }
  if (spec.limitTo) rows = rows.slice(0, spec.limitTo)
  return rows
}

let cache: Store | null = null
const listeners = new Set<() => void>()

function db(): Store {
  if (!cache) cache = readStore()
  return cache
}

function persist() {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(dehydrate(db())))
  } catch {
    // Quota exceeded (large demo photos) — keep working in memory.
  }
}

function emit() {
  persist()
  for (const fn of listeners) fn()
}

function table(name: string): Record<string, DemoRow> {
  const store = db()
  if (!store[name]) store[name] = {}
  return store[name]
}

function newId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return `id_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`
}

export const demoStore = {
  subscribe(fn: () => void) {
    listeners.add(fn)
    return () => listeners.delete(fn)
  },

  list<T>(name: string, spec: QuerySpec = {}): T[] {
    return queryRows(table(name), spec).map((row) => revive(row) as T)
  },

  get<T>(name: string, id: string): T | null {
    const row = table(name)[id]
    return row ? (revive(row) as T) : null
  },

  create(name: string, data: Record<string, unknown>): string {
    const id = newId()
    table(name)[id] = { ...(data as Record<string, unknown>), id } as DemoRow
    emit()
    return id
  },

  set(name: string, id: string, data: Record<string, unknown>, merge = true) {
    const existing = table(name)[id]
    table(name)[id] = merge
      ? ({ ...(existing ?? {}), ...data, id } as DemoRow)
      : ({ ...data, id } as DemoRow)
    emit()
  },

  update(name: string, id: string, data: Record<string, unknown>) {
    const existing = table(name)[id]
    if (!existing) throw new Error(`${name}/${id} not found`)
    table(name)[id] = { ...existing, ...data, id } as DemoRow
    emit()
  },

  remove(name: string, id: string) {
    delete table(name)[id]
    emit()
  },

  count(name: string, spec: QuerySpec = {}): number {
    return queryRows(table(name), spec).length
  },

  /** Replace the whole store (used by the demo seed). */
  reset(next: Store) {
    cache = next
    emit()
  },

  isEmpty(): boolean {
    return Object.keys(db()).length === 0
  },

  clear() {
    cache = {}
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      /* ignore */
    }
    emit()
  },
}
