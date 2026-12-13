import {
  collection,
  doc,
  getCountFromServer,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore'
import { requireDb, todayStr } from '@/lib/firestore'
import { logAudit } from './audit'
import type { DoctorState, QueueToken } from '@/types/models'

export interface IssueTokenInput {
  patientId?: string
  patientName: string
  phone?: string
  appointmentId?: string
  type: 'appointment' | 'walkin'
  priority: 'normal' | 'emergency'
  reason?: string
}

/** Atomically allocates the next token for the day and creates the queue entry. */
export async function issueToken(input: IssueTokenInput): Promise<number> {
  const database = requireDb()
  const date = todayStr()
  const counterRef = doc(database, 'counters', `token_${date}`)
  const tokenRef = doc(collection(database, 'queueTokens'))

  const tokenNumber = await runTransaction(database, async (tx) => {
    const snap = await tx.get(counterRef)
    const next = (snap.exists() ? Number(snap.data().value ?? 0) : 0) + 1
    tx.set(counterRef, { value: next, updatedAt: serverTimestamp() }, { merge: true })
    tx.set(tokenRef, {
      tokenNumber: next,
      patientId: input.patientId ?? null,
      patientName: input.patientName.trim(),
      phone: input.phone ?? '',
      appointmentId: input.appointmentId ?? null,
      type: input.type,
      priority: input.priority,
      reason: input.reason ?? '',
      status: 'waiting',
      date,
      createdAt: serverTimestamp(),
      calledAt: null,
      completedAt: null,
    })
    if (input.appointmentId) {
      tx.update(doc(database, 'appointments', input.appointmentId), {
        status: 'checked-in',
        tokenNumber: next,
        updatedAt: serverTimestamp(),
      })
    }
    return next
  })

  await recomputeQueueStats(date)
  await logAudit('token', 'queueTokens', tokenRef.id, `#${tokenNumber} ${input.patientName}`)
  return tokenNumber
}

/** Recomputes the public queue statistics document for a date. */
export async function recomputeQueueStats(date = todayStr()) {
  const database = requireDb()
  const waitingCount = await getCountFromServer(
    query(collection(database, 'queueTokens'), where('date', '==', date), where('status', '==', 'waiting')),
  )
  const inConsult = await getDocs(
    query(
      collection(database, 'queueTokens'),
      where('date', '==', date),
      where('status', '==', 'in-consultation'),
      orderBy('calledAt', 'desc'),
      limit(1),
    ),
  )
  const currentToken = inConsult.docs[0]?.data().tokenNumber ?? null
  await setDoc(
    doc(database, 'queueStats', date),
    {
      waiting: waitingCount.data().count,
      currentToken,
      avgMinutes: 12,
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  )
}

export async function setTokenStatus(id: string, status: QueueToken['status']) {
  const database = requireDb()
  const ref = doc(database, 'queueTokens', id)
  await runTransaction(database, async (tx) => {
    const snap = await tx.get(ref)
    if (!snap.exists()) return
    if (status === 'in-consultation') {
      tx.update(ref, { status, calledAt: serverTimestamp(), updatedAt: serverTimestamp() })
    } else if (status === 'completed') {
      tx.update(ref, { status, completedAt: serverTimestamp(), updatedAt: serverTimestamp() })
    } else {
      tx.update(ref, { status, updatedAt: serverTimestamp() })
    }
  })
  await recomputeQueueStats()
  await logAudit('queue-status', 'queueTokens', id, status)
}

/** Picks the next patient: emergency first, then earliest arrival. */
export async function callNext(): Promise<QueueToken | null> {
  const database = requireDb()
  const date = todayStr()
  const snap = await getDocs(
    query(collection(database, 'queueTokens'), where('date', '==', date), where('status', '==', 'waiting')),
  )
  const waiting = snap.docs.map((d) => ({ id: d.id, ...(d.data() as object) }) as QueueToken)
  if (waiting.length === 0) return null
  waiting.sort((a, b) => {
    if (a.priority !== b.priority) return a.priority === 'emergency' ? -1 : 1
    return a.tokenNumber - b.tokenNumber
  })
  const next = waiting[0]
  await setTokenStatus(next.id, 'in-consultation')
  await setDoctorState('in-consultation')
  return next
}

export async function recallToken(id: string) {
  await setTokenStatus(id, 'in-consultation')
}

export async function setDoctorState(state: DoctorState, note = '') {
  const database = requireDb()
  await setDoc(
    doc(database, 'doctorStatus', 'current'),
    { state, note, updatedAt: serverTimestamp() },
    { merge: true },
  )
  await logAudit('doctor-status', 'doctorStatus', 'current', state)
}

export function estimatedWaitMinutes(waiting: number, avgMinutes = 12): number {
  return Math.max(0, waiting) * Math.max(1, avgMinutes)
}
