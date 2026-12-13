export type Tone = 'neutral' | 'primary' | 'success' | 'warning' | 'danger'

const tones: Record<string, Tone> = {
  requested: 'warning',
  confirmed: 'primary',
  'checked-in': 'primary',
  completed: 'success',
  cancelled: 'danger',
  'no-show': 'danger',
  draft: 'neutral',
  sent: 'primary',
  preparing: 'warning',
  ready: 'success',
  dispensed: 'success',
  waiting: 'warning',
  'in-consultation': 'primary',
  skipped: 'neutral',
  unpaid: 'danger',
  partial: 'warning',
  paid: 'success',
  pending: 'warning',
  approved: 'success',
  rejected: 'danger',
  active: 'success',
  blocked: 'danger',
  available: 'success',
  break: 'warning',
  unavailable: 'danger',
  closed: 'neutral',
}

export function statusTone(status: string): Tone {
  return tones[status] ?? 'neutral'
}

const labels: Record<string, string> = {
  requested: 'pending',
  confirmed: 'confirm',
  'checked-in': 'checkIn',
  completed: 'done',
  cancelled: 'cancel',
  'no-show': 'markNoShow',
  draft: 'saveDraft',
  sent: 'sendToStore',
  preparing: 'prepare',
  ready: 'markReady',
  dispensed: 'dispensed',
  waiting: 'waiting',
  'in-consultation': 'inProgress',
  skipped: 'skip',
  unpaid: 'unpaid',
  partial: 'partial',
  paid: 'paidFull',
  pending: 'pending',
  approved: 'approved',
  rejected: 'rejected',
  active: 'active',
  blocked: 'blocked',
  available: 'available',
  break: 'onBreak',
  unavailable: 'unavailable',
  closed: 'closed',
}

export function statusLabel(status: string, mod: Record<string, string>): string {
  const key = labels[status]
  return key ? mod[key as string] ?? status : status
}
