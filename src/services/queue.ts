import {
  countCollection,
  listCollection,
  setDocById,
  serverTimestamp,
  todayStr,
  withTransaction,
} from '@/lib/firestore'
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
  const date = todayStr()
  const tokenId = crypto.randomUUID()
  const counterId = `token_${date}`

  const tokenNumber = await withTransaction(async (tx) => {
    const counter = await tx.get<{ value?: number }>('counters', counterId)
    const next = Number(counter?.value ?? 0) + 1
    tx.set('counters', counterId, { value: next, updatedAt: serverTimestamp() }, { merge: true })
    tx.set('queueTokens', tokenId, {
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
      tx.update('appointments', input.appointmentId, {
        status: 'checked-in',
        tokenNumber: next,
        updatedAt: serverTimestamp(),
      })
    }
    return next
  })

  await recomputeQueueStats(date)
  await logAudit('token', 'queueTokens', tokenId, `#${tokenNumber} ${input.patientName}`)
  return tokenNumber
}

/** Recomputes the public queue statistics document for a date. */
export async function recomputeQueueStats(date = todayStr()) {
  const waiting = await countCollection('queueTokens', {
    wheres: [
      ['date', '==', date],
      ['status', '==', 'waiting'],
    ],
  })
  const inConsult = await listCollection<QueueToken>('queueTokens', {
    wheres: [
      ['date', '==', date],
      ['status', '==', 'in-consultation'],
    ],
    orderBy: [['calledAt', 'desc']],
    limitTo: 1,
  })
  const currentToken = inConsult[0]?.tokenNumber ?? null
  await setDocById('queueStats', date, {
    waiting,
    currentToken,
    avgMinutes: 12,
    updatedAt: serverTimestamp(),
  })
}

export async function setTokenStatus(id: string, status: QueueToken['status']) {
  await withTransaction(async (tx) => {
    const token = await tx.get<QueueToken>('queueTokens', id)
    if (!token) return
    if (status === 'in-consultation') {
      tx.update('queueTokens', id, { status, calledAt: serverTimestamp(), updatedAt: serverTimestamp() })
    } else if (status === 'completed') {
      tx.update('queueTokens', id, { status, completedAt: serverTimestamp(), updatedAt: serverTimestamp() })
    } else {
      tx.update('queueTokens', id, { status, updatedAt: serverTimestamp() })
    }
  })
  await recomputeQueueStats()
  await logAudit('queue-status', 'queueTokens', id, status)
}

/** Picks the next patient: emergency first, then earliest arrival. */
export async function callNext(): Promise<QueueToken | null> {
  const date = todayStr()
  const waiting = await listCollection<QueueToken>('queueTokens', {
    wheres: [
      ['date', '==', date],
      ['status', '==', 'waiting'],
    ],
  })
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
  await setDocById('doctorStatus', 'current', {
    state,
    note,
    updatedAt: serverTimestamp(),
  })
  await logAudit('doctor-status', 'doctorStatus', 'current', state)
}

export function estimatedWaitMinutes(waiting: number, avgMinutes = 12): number {
  return Math.max(0, waiting) * Math.max(1, avgMinutes)
}
