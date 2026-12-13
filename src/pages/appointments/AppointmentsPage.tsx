import { useMemo, useState } from 'react'
import { CalendarCheck, Plus, Phone, Check, X, UserX } from 'lucide-react'
import { useLanguage } from '@/i18n/LanguageProvider'
import { useCollection } from '@/hooks/useCollection'
import { useToast } from '@/components/ui/Toast'
import { PageHeader } from '@/components/ui/PageHeader'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Input, Label } from '@/components/ui/Input'
import { SearchInput } from '@/components/ui/SearchInput'
import { Select } from '@/components/ui/Input'
import { Tabs } from '@/components/ui/Tabs'
import { DataTable, type Column } from '@/components/ui/DataTable'
import { EmptyState } from '@/components/ui/EmptyState'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { Modal } from '@/components/ui/Modal'
import { todayStr } from '@/lib/firestore'
import { formatDate } from '@/lib/utils'
import { createAppointment, suggestSlots, updateAppointmentStatus } from '@/services/appointments'
import { issueToken } from '@/services/queue'
import type { Appointment, Patient } from '@/types/models'

export default function AppointmentsPage() {
  const { t, locale } = useLanguage()
  const { notify } = useToast()
  const [tab, setTab] = useState('all')
  const [search, setSearch] = useState('')
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState<string | null>(null)

  const { data: appointments, loading } = useCollection<Appointment>('appointments', {
    orderBy: [['createdAt', 'desc']],
    limitTo: 300,
  })
  const { data: patients } = useCollection<Patient>('patients', { orderBy: [['fullName', 'asc']], limitTo: 500 })

  const [form, setForm] = useState({ name: '', phone: '', date: todayStr(), slot: '', source: 'walkin' as 'walkin' | 'online' })

  const todaysAppointments = useMemo(
    () => appointments.filter((a) => a.date === todayStr()),
    [appointments],
  )
  const slots = useMemo(
    () => suggestSlots(appointments.filter((a) => a.date === form.date)),
    [appointments, form.date],
  )

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return appointments
      .filter((a) => (tab === 'all' ? true : a.status === tab))
      .filter((a) => !q || a.patientName.toLowerCase().includes(q) || a.phone.includes(q))
  }, [appointments, tab, search])

  async function handleCreate() {
    if (!form.name.trim() || !/^[6-9]\d{9}$/.test(form.phone)) {
      notify(t.mod.invalidPhone, 'warning')
      return
    }
    try {
      setBusy('create')
      await createAppointment({
        patientName: form.name,
        phone: form.phone,
        date: form.date,
        slot: form.slot,
        source: form.source,
      })
      notify(t.mod.saved, 'success')
      setOpen(false)
      setForm({ name: '', phone: '', date: todayStr(), slot: '', source: 'walkin' })
    } catch (e) {
      notify(e instanceof Error ? e.message : t.mod.somethingWrong, 'error')
    } finally {
      setBusy(null)
    }
  }

  async function checkIn(a: Appointment) {
    try {
      setBusy(a.id)
      const token = await issueToken({
        patientId: a.patientId,
        patientName: a.patientName,
        phone: a.phone,
        appointmentId: a.id,
        type: 'appointment',
        priority: 'normal',
      })
      notify(`${t.mod.token} #${token}`, 'success')
    } catch (e) {
      notify(e instanceof Error ? e.message : t.mod.somethingWrong, 'error')
    } finally {
      setBusy(null)
    }
  }

  async function setStatus(a: Appointment, status: Appointment['status']) {
    try {
      setBusy(a.id)
      await updateAppointmentStatus(a.id, status)
      notify(t.mod.saved, 'success')
    } catch (e) {
      notify(e instanceof Error ? e.message : t.mod.somethingWrong, 'error')
    } finally {
      setBusy(null)
    }
  }

  const columns: Column<Appointment>[] = [
    { key: 'token', header: t.mod.token, render: (a) => a.tokenNumber ?? '—' },
    {
      key: 'patient',
      header: t.mod.patientName,
      render: (a) => (
        <div>
          <p className="font-medium">{a.patientName}</p>
          <p className="flex items-center gap-1 text-xs text-muted-foreground">
            <Phone className="h-3 w-3" /> {a.phone}
          </p>
        </div>
      ),
    },
    { key: 'date', header: t.mod.date, render: (a) => formatDate(a.date, locale) },
    { key: 'slot', header: t.mod.slot, render: (a) => a.slot || '—' },
    { key: 'source', header: t.mod.source, render: (a) => (a.source === 'online' ? t.mod.online : t.mod.walkIn) },
    { key: 'status', header: t.mod.status, render: (a) => <StatusBadge status={a.status} /> },
    {
      key: 'actions',
      header: t.mod.actions,
      align: 'right',
      render: (a) => (
        <div className="flex justify-end gap-1">
          {(a.status === 'requested' || a.status === 'confirmed') && (
            <Button size="sm" variant="secondary" loading={busy === a.id} onClick={() => checkIn(a)}>
              <Check className="h-3.5 w-3.5" /> {t.mod.checkIn}
            </Button>
          )}
          {a.status === 'requested' && (
            <Button size="sm" variant="ghost" onClick={() => setStatus(a, 'confirmed')}>
              {t.mod.confirm}
            </Button>
          )}
          {(a.status === 'requested' || a.status === 'confirmed') && (
            <>
              <Button size="sm" variant="ghost" onClick={() => setStatus(a, 'no-show')} aria-label={t.mod.markNoShow}>
                <UserX className="h-3.5 w-3.5" />
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setStatus(a, 'cancelled')} aria-label={t.mod.cancel}>
                <X className="h-3.5 w-3.5" />
              </Button>
            </>
          )}
        </div>
      ),
    },
  ]

  return (
    <div>
      <PageHeader
        title={t.nav.appointments}
        description={`${t.mod.appointmentsToday}: ${todaysAppointments.length}`}
        actions={
          <Button onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" /> {t.mod.newAppointment}
          </Button>
        }
      />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs
          value={tab}
          onChange={setTab}
          items={[
            { key: 'all', label: t.mod.all },
            { key: 'requested', label: t.mod.pending },
            { key: 'confirmed', label: t.mod.confirm },
            { key: 'checked-in', label: t.mod.checkIn },
            { key: 'completed', label: t.mod.done },
          ]}
        />
        <SearchInput value={search} onChange={setSearch} placeholder={t.mod.searchPlaceholder} className="sm:w-72" />
      </div>

      <Card>
        <DataTable
          columns={columns}
          rows={filtered}
          loading={loading}
          empty={<EmptyState icon={CalendarCheck} title={t.mod.noResults} tone="sky" />}
        />
      </Card>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={t.mod.newAppointment}
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              {t.common.cancel}
            </Button>
            <Button onClick={handleCreate} loading={busy === 'create'}>
              {t.mod.save}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <Label>{t.mod.patientName}</Label>
            <Input
              list="patient-names"
              value={form.name}
              onChange={(e) => {
                const p = patients.find((x) => x.fullName === e.target.value)
                setForm((f) => ({ ...f, name: e.target.value, phone: p?.phone ?? f.phone }))
              }}
              placeholder={t.mod.patientName}
            />
            <datalist id="patient-names">
              {patients.map((p) => (
                <option key={p.id} value={p.fullName}>{p.phone}</option>
              ))}
            </datalist>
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
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>{t.mod.date}</Label>
              <Input type="date" value={form.date} onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))} />
            </div>
            <div>
              <Label>{t.mod.slot}</Label>
              <Select value={form.slot} onChange={(e) => setForm((f) => ({ ...f, slot: e.target.value }))}>
                <option value="">—</option>
                {slots.map((s) => (
                  <option key={s.slot} value={s.slot}>
                    {s.slot} ({s.remaining})
                  </option>
                ))}
              </Select>
            </div>
          </div>
          <div>
            <Label>{t.mod.source}</Label>
            <Select
              value={form.source}
              onChange={(e) => setForm((f) => ({ ...f, source: e.target.value as 'walkin' | 'online' }))}
            >
              <option value="walkin">{t.mod.walkIn}</option>
              <option value="online">{t.mod.online}</option>
            </Select>
          </div>
        </div>
      </Modal>
    </div>
  )
}
