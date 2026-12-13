import { auth } from '@/lib/firebase'
import { createDoc } from '@/lib/firestore'

export async function logAudit(action: string, entity: string, entityId?: string, details?: string) {
  try {
    await createDoc('auditLogs', {
      action,
      entity,
      entityId: entityId ?? null,
      actorUid: auth?.currentUser?.uid ?? null,
      actorEmail: auth?.currentUser?.email ?? null,
      details: details ?? null,
      createdAt: new Date(),
    })
  } catch {
    // Audit logging must never break the primary action.
  }
}
