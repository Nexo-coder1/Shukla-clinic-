import { serverTimestamp } from 'firebase/firestore'
import { createDoc, todayStr, updateDocById } from '@/lib/firestore'
import { logAudit } from './audit'

export interface ConsultationInput {
  patientId: string
  patientName: string
  appointmentId?: string
  queueTokenId?: string
  complaints: string
  symptoms?: string
  diagnosis: string
  notes?: string
  advice?: string
  followUpDate?: string
}

export async function createConsultation(input: ConsultationInput, finalize: boolean): Promise<string> {
  const id = await createDoc('consultations', {
    patientId: input.patientId,
    patientName: input.patientName,
    appointmentId: input.appointmentId ?? null,
    queueTokenId: input.queueTokenId ?? null,
    complaints: input.complaints,
    symptoms: input.symptoms ?? '',
    diagnosis: input.diagnosis,
    notes: input.notes ?? '',
    advice: input.advice ?? '',
    followUpDate: input.followUpDate ?? '',
    status: finalize ? 'completed' : 'draft',
    doctorId: 'doctor',
    updatedAt: serverTimestamp(),
  })
  await logAudit(finalize ? 'complete' : 'draft', 'consultations', id, input.patientName)
  return id
}

export async function updateConsultation(id: string, patch: Partial<ConsultationInput>, finalize?: boolean) {
  await updateDocById('consultations', id, {
    ...patch,
    ...(finalize !== undefined ? { status: finalize ? 'completed' : 'draft' } : {}),
  })
}

/** Rule-based follow-up date suggestion (days from today). */
export function suggestFollowUp(days: number): string {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return todayStr(d)
}
