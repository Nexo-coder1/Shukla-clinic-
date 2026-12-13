import { createDoc, updateDocById } from '@/lib/firestore'
import type { Role } from '@/types/models'

export async function pushNotification(
  title: string,
  body: string,
  audienceRole: Role | 'all' = 'all',
) {
  try {
    await createDoc('notifications', { title, body, audienceRole, read: false })
  } catch {
    // Notifications are best-effort; never block the primary action.
  }
}

export async function markNotificationRead(id: string) {
  await updateDocById('notifications', id, { read: true })
}

/** Opens WhatsApp with an editable, prefilled reminder — no automatic sending. */
export function openWhatsappReminder(phone: string, message: string) {
  const digits = phone.replace(/\D/g, '')
  const withCountry = digits.length === 10 ? `91${digits}` : digits
  const url = `https://wa.me/${withCountry}?text=${encodeURIComponent(message)}`
  window.open(url, '_blank', 'noopener,noreferrer')
}

export function buildPaymentReminder(name: string, amount: number, clinicName = 'Shukla Clinic') {
  return `Namaste ${name}, this is a payment reminder from ${clinicName}. Outstanding balance: ₹${amount}. Kindly clear the due amount at your convenience. Thank you.`
}
