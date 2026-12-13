import { doc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore'
import { db, isFirebaseConfigured } from '@/lib/firebase'
import type { ClinicSettings } from '@/types/models'
import { useEffect, useState } from 'react'

export const defaultClinicSettings: ClinicSettings = {
  id: 'clinic',
  name: 'Shukla Clinic',
  doctorName: 'Dr. Ravi Shukla',
  location: 'Sahpau, in front of Hathras Block, Uttar Pradesh, India',
  phone: '',
  email: '',
  about: 'Clinic and medical store management.',
  timings: { morning: '09:00 – 14:00', evening: '17:00 – 20:00' },
  consultationFee: 0,
  taxPercent: 0,
  currency: 'INR',
  gallery: [],
  doctorPhotoUrl: '',
  qualifications: '',
  registrationNo: '',
  experience: '',
}

export function useClinicSettings() {
  const [settings, setSettings] = useState<ClinicSettings>(defaultClinicSettings)
  const [loading, setLoading] = useState(isFirebaseConfigured)

  useEffect(() => {
    if (!isFirebaseConfigured || !db) {
      setLoading(false)
      return
    }
    const unsub = onSnapshot(
      doc(db, 'clinicSettings', 'clinic'),
      (snap) => {
        if (snap.exists()) {
          setSettings({ ...defaultClinicSettings, ...(snap.data() as Partial<ClinicSettings>), id: 'clinic' })
        }
        setLoading(false)
      },
      () => setLoading(false),
    )
    return unsub
  }, [])

  return { settings, loading }
}

export async function saveClinicSettings(patch: Partial<ClinicSettings>) {
  if (!db) throw new Error('Firebase is not configured')
  await setDoc(
    doc(db, 'clinicSettings', 'clinic'),
    { ...patch, id: 'clinic', updatedAt: serverTimestamp() },
    { merge: true },
  )
}
