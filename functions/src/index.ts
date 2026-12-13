/**
 * Optional Firebase Cloud Functions (requires the Blaze plan).
 *
 * The web app is fully functional without these: numbering, stock deduction,
 * payments and queue tokens run inside atomic Firestore transactions on the
 * client. These functions add server-side scheduled reports and notification
 * fan-out for production deployments.
 */
import { initializeApp } from 'firebase-admin/app'
import { FieldValue, getFirestore, Timestamp } from 'firebase-admin/firestore'
import { onDocumentCreated } from 'firebase-functions/v2/firestore'
import { onSchedule } from 'firebase-functions/v2/scheduler'

initializeApp()
const db = getFirestore()

function dayRange(dateStr: string) {
  const start = new Date(`${dateStr}T00:00:00.000Z`)
  const end = new Date(start)
  end.setDate(end.getDate() + 1)
  return { start: Timestamp.fromDate(start), end: Timestamp.fromDate(end) }
}

/** Writes a daily collection summary for the owner dashboard. */
export const dailySummary = onSchedule('every day 22:00', async () => {
  const dateStr = new Date().toISOString().slice(0, 10)
  const { start, end } = dayRange(dateStr)
  const payments = await db
    .collection('payments')
    .where('createdAt', '>=', start)
    .where('createdAt', '<', end)
    .get()
  const total = payments.docs.reduce((sum, d) => sum + Number(d.data().amount ?? 0), 0)
  await db.collection('dailyReports').doc(dateStr).set(
    {
      date: dateStr,
      total,
      transactions: payments.size,
      generatedAt: FieldValue.serverTimestamp(),
    },
    { merge: true },
  )
})

/** Creates an in-app notification when a prescription is sent to the store. */
export const onPrescriptionSent = onDocumentCreated('prescriptions/{id}', async (event) => {
  const data = event.data?.data()
  if (!data || data.status !== 'sent') return
  await db.collection('notifications').add({
    title: 'New prescription',
    body: `${data.patientName ?? 'Patient'} · ${data.number ?? ''}`,
    audienceRole: 'medical',
    read: false,
    createdAt: FieldValue.serverTimestamp(),
  })
})
