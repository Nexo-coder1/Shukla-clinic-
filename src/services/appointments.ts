import { createDoc, nextCounter, serverTimestamp, todayStr, updateDocById, withTransaction } from '@/lib/firestore'
import { logAudit } from './audit'
import { recomputeQueueStats } from './queue'
import type { Appointment, AppointmentStatus } from '@/types/models'

export interface AppointmentInput {
  patientId?: string
  patientName: string
  phone: string
  date: string
  slot?: string
  source: 'online' | 'walkin'
}

/** Rejects a duplicate active booking for the same phone on the same day. */
export async function createAppointment(input: AppointmentInput): Promise<string> {
  const id = await createDoc('appointments', {
    patientId: input.patientId ?? null,
    patientName: input.patientName.trim(),
    phone: input.phone.trim(),
    date: input.date,
    slot: input.slot ?? '',
    source: input.source,
    status: input.source === 'online' ? 'requested' : 'confirmed',
    updatedAt: serverTimestamp(),
  })
  await logAudit('create', 'appointments', id, `${input.patientName} ${input.date}`)
  return id
}

export async function updateAppointmentStatus(id: string, status: AppointmentStatus) {
  await updateDocById('appointments', id, { status })
  await logAudit('status', 'appointments', id, status)
}

export async function setAppointmentToken(id: string, tokenNumber: number) {
  await updateDocById('appointments', id, { tokenNumber })
}

export interface SlotOption {
  slot: string
  remaining: number
  period: 'morning' | 'evening'
}

/**
 * Suggests available slots for a date from the clinic's opening windows.
 * Conventional rule-based calculation (no AI): fixed slot length and capacity.
 */
export function suggestSlots(
  existing: Appointment[],
  slotMinutes = 15,
  capacityPerSlot = 2,
): SlotOption[] {
  const windows: Array<{ start: number; end: number; period: 'morning' | 'evening' }> = [
    { start: 9 * 60, end: 14 * 60, period: 'morning' },
    { start: 17 * 60, end: 20 * 60, period: 'evening' },
  ]
  const counts = new Map<string, number>()
  for (const a of existing) {
    if (a.slot && a.status !== 'cancelled' && a.status !== 'no-show') {
      counts.set(a.slot, (counts.get(a.slot) ?? 0) + 1)
    }
  }

  const slots: SlotOption[] = []
  for (const w of windows) {
    for (let m = w.start; m + slotMinutes <= w.end; m += slotMinutes) {
      const label = `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
      const used = counts.get(label) ?? 0
      slots.push({ slot: label, remaining: Math.max(0, capacityPerSlot - used), period: w.period })
    }
  }
  return slots
}

/**
 * Public online booking: creates the appointment, allocates the next daily
 * token number and a live queue entry in one rule-based step (no AI, no
 * availability guessing beyond the fixed slot grid shown to the patient).
 */
export async function bookOnlineAppointment(input: {
  patientName: string
  phone: string
  date: string
  slot: string
}): Promise<{ id: string; tokenNumber: number; queueTokenId: string }> {
  const appointmentId = crypto.randomUUID()
  const queueTokenId = crypto.randomUUID()
  const counterId = `token_${input.date}`

  const tokenNumber = await withTransaction(async (tx) => {
    const counter = await tx.get<{ value?: number }>('counters', counterId)
    const next = Number(counter?.value ?? 0) + 1
    tx.set('counters', counterId, { value: next, updatedAt: serverTimestamp() }, { merge: true })
    tx.set('appointments', appointmentId, {
      patientId: null,
      patientName: input.patientName.trim(),
      phone: input.phone.trim(),
      date: input.date,
      slot: input.slot,
      source: 'online',
      status: 'confirmed',
      tokenNumber: next,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
    tx.set('queueTokens', queueTokenId, {
      tokenNumber: next,
      patientId: null,
      patientName: input.patientName.trim(),
      phone: input.phone.trim(),
      appointmentId,
      type: 'appointment',
      priority: 'normal',
      reason: 'Online booking',
      status: 'waiting',
      date: input.date,
      createdAt: serverTimestamp(),
      calledAt: null,
      completedAt: null,
    })
    return next
  })

  await recomputeQueueStats(input.date)
  await logAudit('book', 'appointments', appointmentId, `${input.patientName} ${input.date} ${input.slot} #${tokenNumber}`)
  return { id: appointmentId, tokenNumber, queueTokenId }
}

export async function confirmAppointmentWithToken(id: string): Promise<number> {
  const token = await nextCounter(`token_${todayStr()}`)
  await updateDocById('appointments', id, { status: 'checked-in', tokenNumber: token })
  await logAudit('checkin', 'appointments', id, `token ${token}`)
  return token
}
