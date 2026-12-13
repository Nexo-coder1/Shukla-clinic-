import { doc, runTransaction, serverTimestamp } from 'firebase/firestore'
import { createDoc, requireDb, updateDocById } from '@/lib/firestore'
import { logAudit } from './audit'
import type { PrescriptionItem, PrescriptionRevision, PrescriptionStatus } from '@/types/models'

export interface CreatePrescriptionInput {
  consultationId?: string
  patientId: string
  patientName: string
  phone?: string
  items: PrescriptionItem[]
  advice?: string
  followUpDate?: string
  finalize: boolean
}

/** Generates a unique prescription number atomically, then writes the record. */
export async function createPrescription(input: CreatePrescriptionInput): Promise<{ id: string; number: string }> {
  const database = requireDb()
  const year = new Date().getFullYear()
  const counterRef = doc(database, 'counters', `prescription_${year}`)
  const prescRef = doc(database, 'prescriptions', crypto.randomUUID())

  const number = await runTransaction(database, async (tx) => {
    const snap = await tx.get(counterRef)
    const next = (snap.exists() ? Number(snap.data().value ?? 0) : 0) + 1
    tx.set(counterRef, { value: next, updatedAt: serverTimestamp() }, { merge: true })
    const rxNumber = `RX-${year}-${String(next).padStart(4, '0')}`
    tx.set(prescRef, {
      number: rxNumber,
      consultationId: input.consultationId ?? null,
      patientId: input.patientId,
      patientName: input.patientName,
      phone: input.phone ?? '',
      items: input.items,
      advice: input.advice ?? '',
      followUpDate: input.followUpDate ?? '',
      status: input.finalize ? 'sent' : 'draft',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
    return rxNumber
  })

  await logAudit('create', 'prescriptions', prescRef.id, number)
  return { id: prescRef.id, number }
}

export async function setPrescriptionStatus(id: string, status: PrescriptionStatus) {
  await updateDocById('prescriptions', id, { status })
  await logAudit('status', 'prescriptions', id, status)
}

/** Adds an append-only revision and updates the live prescription. */
export async function revisePrescription(
  id: string,
  data: { items: PrescriptionItem[]; advice?: string; followUpDate?: string; reason?: string },
) {
  await createDoc('prescriptionRevisions', {
    prescriptionId: id,
    items: data.items,
    advice: data.advice ?? '',
    followUpDate: data.followUpDate ?? '',
    reason: data.reason ?? '',
    revisedBy: 'staff',
  } as Omit<PrescriptionRevision, 'id'>)
  await updateDocById('prescriptions', id, {
    items: data.items,
    advice: data.advice ?? '',
    followUpDate: data.followUpDate ?? '',
    status: 'sent',
  })
  await logAudit('revise', 'prescriptions', id, data.reason)
}

export async function requestSubstitution(id: string, medicineName: string, alternative: string, note?: string) {
  await updateDocById('prescriptions', id, {
    substitutionRequest: { medicineName, alternative, note: note ?? '', requestedBy: 'medical' },
    status: 'draft',
  })
  await logAudit('substitution-request', 'prescriptions', id, `${medicineName} → ${alternative}`)
}

export async function resolveSubstitution(id: string, approve: boolean) {
  await updateDocById('prescriptions', id, {
    substitutionRequest: null,
    status: approve ? 'sent' : 'sent',
  })
  await logAudit('substitution-decision', 'prescriptions', id, approve ? 'approved' : 'rejected')
}
