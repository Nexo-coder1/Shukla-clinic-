import { serverTimestamp, updateDocById, withTransaction } from '@/lib/firestore'
import { createDoc } from '@/lib/firestore'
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
  const year = new Date().getFullYear()
  const counterId = `prescription_${year}`
  const prescId = crypto.randomUUID()

  const number = await withTransaction(async (tx) => {
    const counter = await tx.get<{ value?: number }>('counters', counterId)
    const next = Number(counter?.value ?? 0) + 1
    tx.set('counters', counterId, { value: next, updatedAt: serverTimestamp() }, { merge: true })
    const rxNumber = `RX-${year}-${String(next).padStart(4, '0')}`
    tx.set('prescriptions', prescId, {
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

  await logAudit('create', 'prescriptions', prescId, number)
  return { id: prescId, number }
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
    status: 'sent',
  })
  await logAudit('substitution-decision', 'prescriptions', id, approve ? 'approved' : 'rejected')
}
