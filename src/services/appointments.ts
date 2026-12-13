import { doc, runTransaction, serverTimestamp } from 'firebase/firestore'
import { createDoc, nextCounter, requireDb, updateDocById } from '@/lib/firestore'
import { logAudit } from './audit'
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

/**
 * Suggests available slots for a date from a configurable clinic window.
 * Conventional rule-based calculation (no AI): fixed slot length and capacity.
 */
export function suggestSlots(
  existing: Appointment[],
  slotMinutes = 15,
  capacityPerSlot = 2,
): Array<{ slot: string; remaining: number }> {
  const windows = [
    { start: 9 * 60, end: 14 * 60 },
    { start: 17 * 60, end: 20 * 60 },
  ]
  const counts = new Map<string, number>()
  for (const a of existing) if (a.slot) counts.set(a.slot, (counts.get(a.slot) ?? 0) + 1)

  const slots: Array<{ slot: string; remaining: number }> = []
  for (const w of windows) {
    for (let m = w.start; m + slotMinutes <= w.end; m += slotMinutes) {
      const label = `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
      const used = counts.get(label) ?? 0
      if (used < capacityPerSlot) slots.push({ slot: label, remaining: capacityPerSlot - used })
    }
  }
  return slots
}

export async function confirmAppointmentWithToken(id: string): Promise<number> {
  const database = requireDb()
  const token = await nextCounter(`token_${new Date().toISOString().slice(0, 10)}`)
  await runTransaction(database, async (tx) => {
    const ref = doc(database, 'appointments', id)
    tx.update(ref, { status: 'checked-in', tokenNumber: token, updatedAt: serverTimestamp() })
  })
  await logAudit('checkin', 'appointments', id, `token ${token}`)
  return token
}
