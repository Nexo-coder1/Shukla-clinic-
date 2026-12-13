import { useMemo, useState } from 'react'
import { Users, Plus, Camera, Phone, MapPin, FileText, Receipt, Stethoscope } from 'lucide-react'
import { useLanguage } from '@/i18n/LanguageProvider'
import { useCollection } from '@/hooks/useCollection'
import { useToast } from '@/components/ui/Toast'
import { PageHeader } from '@/components/ui/PageHeader'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Input, Label, Select } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { SearchInput } from '@/components/ui/SearchInput'
import { DataTable, type Column } from '@/components/ui/DataTable'
import { EmptyState } from '@/components/ui/EmptyState'
import { Modal } from '@/components/ui/Modal'
import { CameraCapture } from '@/components/ui/CameraCapture'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { formatTs } from '@/lib/firestore'
import { formatCurrency, formatDate } from '@/lib/utils'
import { uploadDataUrl } from '@/lib/storage'
import { createPatient } from '@/services/patients'
import type { Bill, Consultation, Patient, Prescription } from '@/types/models'

function PatientDetail({ patient, onClose }: { patient: Patient; onClose: () => void }) {
  const { t, locale } = useLanguage()
  const { data: consultations } = useCollection<Consultation>('consultations', {
    wheres: [['patientId', '==', patient.id]],
    orderBy: [['createdAt', 'desc']],
    limitTo: 20,
  })
  const { data: prescriptions } = useCollection<Prescription>('prescriptions', {
    wheres: [['patientId', '==', patient.id]],
    orderBy: [['createdAt', 'desc']],
    limitTo: 20,
  })
  const { data: bills } = useCollection<Bill>('bills', {
    wheres: [['patientId', '==', patient.id]],
    orderBy: [['createdAt', 'desc']],
    limitTo: 20,
  })

  return (
    <Modal open onClose={onClose} title={patient.fullName} description={patient.phone} className="sm:max-w-2xl">
      <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-4">
          {patient.photoUrl ? (
            <img src={patient.photoUrl} alt={patient.fullName} className="h-16 w-16 rounded-2xl object-cover" />
          ) : (
            <span className="grid h-16 w-16 place-items-center rounded-2xl bg-primary/10 text-xl font-semibold text-primary">
              {patient.fullName.slice(0, 1).toUpperCase()}
            </span>
          )}
          <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-sm">
            <span className="text-muted-foreground">{t.mod.age}</span>
            <span>{patient.age ?? '—'}</span>
            <span className="text-muted-foreground">{t.mod.gender}</span>
            <span>{patient.gender || '—'}</span>
            <span className="text-muted-foreground">{t.mod.address}</span>
            <span>{patient.address || '—'}</span>
          </div>
        </div>

        <section>
          <h4 className="mb-2 flex items-center gap-2 text-sm font-semibold">
            <Stethoscope className="h-4 w-4 text-primary" /> {t.mod.consultation}
          </h4>
          {consultations.length === 0 ? (
            <p className="text-sm text-muted-foreground">—</p>
          ) : (
            <ul className="space-y-2">
              {consultations.map((c) => (
                <li key={c.id} className="rounded-xl bg-muted/60 p-3 text-sm">
                  <div className="flex justify-between">
                    <span className="font-medium">{c.diagnosis || c.complaints || '—'}</span>
                    <StatusBadge status={c.status} />
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">{formatTs(c.createdAt, locale)}</p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section>
          <h4 className="mb-2 flex items-center gap-2 text-sm font-semibold">
            <FileText className="h-4 w-4 text-primary" /> {t.mod.prescription}
          </h4>
          {prescriptions.length === 0 ? (
            <p className="text-sm text-muted-foreground">—</p>
          ) : (
            <ul className="space-y-2">
              {prescriptions.map((p) => (
                <li key={p.id} className="rounded-xl bg-muted/60 p-3 text-sm">
                  <div className="flex justify-between">
                    <span className="font-medium">{p.number}</span>
                    <StatusBadge status={p.status} />
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {p.items.length} {t.mod.prescription} · {formatTs(p.createdAt, locale)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section>
          <h4 className="mb-2 flex items-center gap-2 text-sm font-semibold">
            <Receipt className="h-4 w-4 text-primary" /> {t.mod.billing}
          </h4>
          {bills.length === 0 ? (
            <p className="text-sm text-muted-foreground">—</p>
          ) : (
            <ul className="space-y-2">
              {bills.map((b) => (
                <li key={b.id} className="flex items-center justify-between rounded-xl bg-muted/60 p-3 text-sm">
                  <div>
                    <p className="font-medium">{b.number}</p>
                    <p className="text-xs text-muted-foreground">{formatDate(b.createdAt as never, locale)}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold">{formatCurrency(b.total, locale)}</p>
                    <StatusBadge status={b.status} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </Modal>
  )
}

export default function PatientsPage() {
  const { t, locale } = useLanguage()
  const { notify } = useToast()
  const [search, setSearch] = useState('')
  const [open, setOpen] = useState(false)
  const [camera, setCamera] = useState(false)
  const [saving, setSaving] = useState(false)
  const [selected, setSelected] = useState<Patient | null>(null)
  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    age: '',
    gender: '',
    address: '',
    notes: '',
    photoUrl: '',
  })

  const { data: patients, loading } = useCollection<Patient>('patients', {
    orderBy: [['createdAt', 'desc']],
    limitTo: 500,
  })

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return patients
    return patients.filter((p) => p.fullName.toLowerCase().includes(q) || p.phone.includes(q))
  }, [patients, search])

  async function save() {
    if (!form.fullName.trim() || !/^[6-9]\d{9}$/.test(form.phone)) {
      notify(t.mod.invalidPhone, 'warning')
      return
    }
    try {
      setSaving(true)
      const photoUrl = form.photoUrl ? await uploadDataUrl(form.photoUrl, 'patients') : ''
      await createPatient({
        fullName: form.fullName,
        phone: form.phone,
        age: form.age ? Number(form.age) : null,
        gender: form.gender as Patient['gender'],
        address: form.address,
        notes: form.notes,
        photoUrl,
      })
      notify(t.mod.saved, 'success')
      setOpen(false)
      setForm({ fullName: '', phone: '', age: '', gender: '', address: '', notes: '', photoUrl: '' })
    } catch (e) {
      notify(e instanceof Error ? e.message : t.mod.somethingWrong, 'error')
    } finally {
      setSaving(false)
    }
  }

  const columns: Column<Patient>[] = [
    {
      key: 'name',
      header: t.mod.patientName,
      render: (p) => (
        <div className="flex items-center gap-3">
          {p.photoUrl ? (
            <img src={p.photoUrl} alt="" className="h-9 w-9 rounded-lg object-cover" />
          ) : (
            <span className="grid h-9 w-9 place-items-center rounded-lg bg-primary/10 text-sm font-semibold text-primary">
              {p.fullName.slice(0, 1).toUpperCase()}
            </span>
          )}
          <div>
            <p className="font-medium">{p.fullName}</p>
            <p className="text-xs text-muted-foreground">
              {p.age ? `${p.age} · ` : ''}
              {p.gender || ''}
            </p>
          </div>
        </div>
      ),
    },
    { key: 'phone', header: t.mod.phone },
    { key: 'address', header: t.mod.address, render: (p) => p.address || '—' },
    { key: 'created', header: t.mod.date, render: (p) => formatDate(p.createdAt as never, locale) },
    {
      key: 'actions',
      header: t.mod.actions,
      align: 'right',
      render: (p) => (
        <Button size="sm" variant="secondary" onClick={() => setSelected(p)}>
          {t.mod.view}
        </Button>
      ),
    },
  ]

  return (
    <div>
      <PageHeader
        title={t.nav.patients}
        description={`${patients.length} ${t.nav.patients}`}
        actions={
          <Button onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" /> {t.mod.addPatient}
          </Button>
        }
      />

      <div className="mb-4">
        <SearchInput value={search} onChange={setSearch} placeholder={t.mod.searchPlaceholder} className="sm:w-80" />
      </div>

      <Card>
        <DataTable
          columns={columns}
          rows={filtered}
          loading={loading}
          empty={<EmptyState icon={Users} title={t.mod.noResults} description={t.dashboard.emptyDesc} tone="violet" />}
        />
      </Card>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={t.mod.addPatient}
        className="sm:max-w-xl"
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              {t.common.cancel}
            </Button>
            <Button onClick={save} loading={saving}>
              {t.mod.save}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="flex items-center gap-4">
            {form.photoUrl ? (
              <img src={form.photoUrl} alt="" className="h-20 w-20 rounded-2xl object-cover" />
            ) : (
              <span className="grid h-20 w-20 place-items-center rounded-2xl bg-muted text-muted-foreground">
                <Camera className="h-6 w-6" />
              </span>
            )}
            <div className="flex gap-2">
              <Button variant="secondary" size="sm" onClick={() => setCamera(true)}>
                <Camera className="h-4 w-4" /> {t.mod.capturePhoto}
              </Button>
              {form.photoUrl && (
                <Button variant="ghost" size="sm" onClick={() => setForm((f) => ({ ...f, photoUrl: '' }))}>
                  {t.common.delete}
                </Button>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Label>{t.mod.patientName}</Label>
              <Input value={form.fullName} onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))} />
            </div>
            <div>
              <Label>{t.mod.phone}</Label>
              <Input
                inputMode="numeric"
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                placeholder="9876543210"
              />
            </div>
            <div>
              <Label>{t.mod.age}</Label>
              <Input
                inputMode="numeric"
                value={form.age}
                onChange={(e) => setForm((f) => ({ ...f, age: e.target.value }))}
              />
            </div>
            <div>
              <Label>{t.mod.gender}</Label>
              <Select value={form.gender} onChange={(e) => setForm((f) => ({ ...f, gender: e.target.value }))}>
                <option value="">—</option>
                <option value="male">{t.mod.male}</option>
                <option value="female">{t.mod.female}</option>
                <option value="other">{t.mod.other}</option>
              </Select>
            </div>
            <div>
              <Label>{t.mod.address}</Label>
              <Input value={form.address} onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))} />
            </div>
            <div className="sm:col-span-2">
              <Label>{t.mod.notes}</Label>
              <Textarea rows={2} value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} />
            </div>
          </div>
        </div>
      </Modal>

      <CameraCapture
        open={camera}
        onClose={() => setCamera(false)}
        onCapture={(dataUrl) => setForm((f) => ({ ...f, photoUrl: dataUrl }))}
      />

      {selected && <PatientDetail patient={selected} onClose={() => setSelected(null)} />}

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <Phone className="h-4 w-4 text-primary" /> {t.mod.phone}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">{patients.length} {t.nav.patients}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <MapPin className="h-4 w-4 text-primary" /> {t.mod.address}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">{t.common.location}</p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
