import { useEffect, useState } from 'react'
import { serverTimestamp, setDocById, subscribeDoc } from '@/lib/firestore'
import type { ClinicSettings } from '@/types/models'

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
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const unsub = subscribeDoc<Partial<ClinicSettings>>(
      'clinicSettings',
      'clinic',
      (row) => {
        if (row) setSettings({ ...defaultClinicSettings, ...row, id: 'clinic' })
        setLoading(false)
      },
      () => setLoading(false),
    )
    return unsub
  }, [])

  return { settings, loading }
}

export async function saveClinicSettings(patch: Partial<ClinicSettings>) {
  await setDocById('clinicSettings', 'clinic', {
    ...patch,
    id: 'clinic',
    updatedAt: serverTimestamp(),
  })
}
