import { createDoc, updateDocById } from '@/lib/firestore'
import { logAudit } from './audit'
import type { Role } from '@/types/models'

export interface StaffInput {
  uid?: string
  name: string
  email: string
  role: Role
  active: boolean
}

/**
 * Creates or updates a staff profile document.
 * Firebase Auth accounts themselves must be provisioned by an administrator in
 * the Firebase Console (or via a Cloud Function using the Admin SDK) — the
 * client SDK cannot create other users' credentials securely.
 */
export async function upsertStaffProfile(input: StaffInput): Promise<string> {
  if (input.uid) {
    await updateDocById('staff', input.uid, {
      name: input.name,
      email: input.email,
      role: input.role,
      active: input.active,
    })
    await updateDocById('users', input.uid, {
      displayName: input.name,
      role: input.role,
      active: input.active,
    })
    await logAudit('update', 'staff', input.uid, `${input.role} ${input.active ? 'active' : 'blocked'}`)
    return input.uid
  }
  const id = await createDoc('staff', {
    name: input.name,
    email: input.email,
    role: input.role,
    active: input.active,
  })
  await logAudit('create', 'staff', id, input.email)
  return id
}

export async function setStaffActive(id: string, active: boolean) {
  await updateDocById('staff', id, { active })
  await updateDocById('users', id, { active })
  await logAudit('toggle', 'staff', id, active ? 'activated' : 'blocked')
}
