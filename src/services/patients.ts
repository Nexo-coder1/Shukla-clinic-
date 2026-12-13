import { serverTimestamp } from 'firebase/firestore'
import { createDoc, updateDocById } from '@/lib/firestore'
import { logAudit } from './audit'
import type { Patient } from '@/types/models'

export interface PatientInput {
  fullName: string
  phone: string
  age?: number | null
  gender?: Patient['gender']
  address?: string
  notes?: string
  photoUrl?: string
}

export async function createPatient(input: PatientInput): Promise<string> {
  const id = await createDoc('patients', {
    fullName: input.fullName.trim(),
    phone: input.phone.trim(),
    age: input.age ?? null,
    gender: input.gender ?? '',
    address: input.address ?? '',
    notes: input.notes ?? '',
    photoUrl: input.photoUrl ?? '',
    updatedAt: serverTimestamp(),
  })
  await logAudit('create', 'patients', id, input.fullName)
  return id
}

export async function updatePatient(id: string, patch: Partial<PatientInput>) {
  await updateDocById('patients', id, patch)
  await logAudit('update', 'patients', id)
}
