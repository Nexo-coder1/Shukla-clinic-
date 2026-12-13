import { useMemo, useState } from 'react'
import { Stethoscope, Plus, Printer, Save, Send, CalendarClock } from 'lucide-react'
import { useLanguage } from '@/i18n/LanguageProvider'
import { useCollection } from '@/hooks/useCollection'
import { useClinicSettings } from '@/services/settings'
import { useToast } from '@/components/ui/Toast'
import { PageHeader } from '@/components/ui/PageHeader'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Input, Label, Select } from '@/components/ui/Input'
import { DataTable, type Column } from '@/components/ui/DataTable'
import { EmptyState } from '@/components/ui/EmptyState'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { Modal } from '@/components/ui/Modal'
import { StatCard } from '@/components/ui/StatCard'
import { formatTs } from '@/lib/firestore'
import { formatDate } from '@/lib/utils'
import { printPrescription } from '@/lib/printDocuments'
import { DictationTextarea, PrescriptionItemsEditor } from '@/components/prescriptions/PrescriptionItemsEditor'
import { createConsultation, suggestFollowUp } from '@/services/consultations'
import { createPrescription } from '@/services/prescriptions'
import { setTokenStatus } from '@/services/queue'
import { pushNotification } from '@/services/notifications'
import type { Consultation, Patient, PrescriptionItem, QueueToken } from '@/types/models'

const emptyForm = {
  patientId: '',
  patientName: '',
  complaints: '',
  symptoms: '',
  diagnosis: '',
  notes: '',
  advice: '',
  followUpDate: '',
  queueTokenId: '',
  appointmentId: '',
}

export default function ConsultationsPage() {
  const { t, locale } = useLanguage()
  const { settings } = useClinicSettings()
  const { notify } = useToast()
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState<string | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [items, setItems] = useState<PrescriptionItem[]>([])

  const { data: consultations, loading } = useCollection<Consultation>('consultations', {
    orderBy: [['createdAt', 'desc']],
    limitTo: 200,
  })
  const { data: patients } = useCollection<Patient>('patients', { orderBy: [['fullName', 'asc']], limitTo: 500 })
  const { data: tokens } = useCollection<QueueToken>('queueTokens', {
    wheres: [['status', '==', 'in-consultation']],
    orderBy: [['calledAt', 'desc']],
    limitTo: 20,
  })

  const drafts = useMemo(() => consultations.filter((c) => c.status === 'draft'), [consultations])
  const completed = useMemo(() => consultations.filter((c) => c.status === 'completed'), [consultations])

  function startFromToken(token: QueueToken) {
    setForm({
      ...emptyForm,
      patientId: token.patientId ?? '',
      patientName: token.patientName,
      queueTokenId: token.id,
      appointmentId: token.appointmentId ?? '',
    })
    setItems([])
    setOpen(true)
  }

  function reset() {
    setForm(emptyForm)
    setItems([])
    setOpen(false)
  }

  async function save(finalize: boolean) {
    if (!form.patientName.trim() || !form.diagnosis.trim()) {
      notify(`${t.mod.patientName} / ${t.mod.diagnosis}`, 'warning')
      return
    }
    try {
      setSaving(finalize ? 'finalize' : 'draft')
      const consultationId = await createConsultation(
        {
          patientId: form.patientId,
          patientName: form.patientName,
          queueTokenId: form.queueTokenId || undefined,
          appointmentId: form.appointmentId || undefined,
          complaints: form.complaints,
          symptoms: form.symptoms,
          diagnosis: form.diagnosis,
          notes: form.notes,
          advice: form.advice,
          followUpDate: form.followUpDate,
        },
        finalize,
      )

      if (finalize && items.length > 0) {
        const { id } = await createPrescription({
          consultationId,
          patientId: form.patientId,
          patientName: form.patientName,
          items,
          advice: form.advice,
          followUpDate: form.followUpDate,
          finalize: true,
        })
        await pushNotification('New prescription', `${form.patientName} · ${items.length} medicines`, 'medical')
        notify(`${t.mod.prescription} ${id.slice(0, 6)}`, 'success')
      } else {
        notify(t.mod.saved, 'success')
      }

      if (finalize && form.queueTokenId) {
        await setTokenStatus(form.queueTokenId, 'completed')
      }
      reset()
    } catch (e) {
      notify(e instanceof Error ? e.message : t.mod.somethingWrong, 'error')
    } finally {
      setSaving(null)
    }
  }

  const columns: Column<Consultation>[] = [
    { key: 'patient', header: t.mod.patientName, render: (c) => <span className="font-medium">{c.patientName}</span> },
    { key: 'diagnosis', header: t.mod.diagnosis, render: (c) => c.diagnosis || c.complaints || '—' },
    { key: 'followUp', header: t.mod.followUp, render: (c) => (c.followUpDate ? formatDate(c.followUpDate, locale) : '—') },
    { key: 'status', header: t.mod.status, render: (c) => <StatusBadge status={c.status} /> },
    { key: 'date', header: t.mod.date, render: (c) => formatTs(c.createdAt, locale) },
    {
      key: 'actions',
      header: t.mod.actions,
      align: 'right',
      render: (c) => (
        <Button
          size="sm"
          variant="ghost"
          onClick={() =>
            printPrescription(
              {
                id: c.id,
                number: `CONS-${c.id.slice(0, 6)}`,
                patientId: c.patientId,
                patientName: c.patientName,
                items: [],
                advice: c.advice,
                followUpDate: c.followUpDate,
                status: 'dispensed',
              },
              settings,
            )
          }
        >
          <Printer className="h-3.5 w-3.5" />
        </Button>
      ),
    },
  ]

  return (
    <div>
      <PageHeader
        title={t.nav.consultations}
        description={`${completed.length} ${t.mod.done}`}
        actions={
          <Button
            onClick={() => {
              setForm(emptyForm)
              setItems([])
              setOpen(true)
            }}
          >
            <Plus className="h-4 w-4" /> {t.mod.consultation}
          </Button>
        }
      />

      <div className="mb-5 grid gap-4 sm:grid-cols-3">
        <StatCard label={t.mod.inProgress} value={tokens.length} icon={Stethoscope} tone="green" />
        <StatCard label={t.mod.saveDraft} value={drafts.length} icon={Save} tone="amber" />
        <StatCard label={t.mod.done} value={completed.length} icon={Stethoscope} tone="blue" />
      </div>

      {tokens.length > 0 && (
        <Card className="mb-5 p-4">
          <p className="mb-2 text-sm font-medium">{t.mod.currentToken}</p>
          <div className="flex flex-wrap gap-2">
            {tokens.map((tok) => (
              <Button key={tok.id} size="sm" variant="secondary" onClick={() => startFromToken(tok)}>
                #{tok.tokenNumber} {tok.patientName}
              </Button>
            ))}
          </div>
        </Card>
      )}

      <Card>
        <DataTable
          columns={columns}
          rows={consultations}
          loading={loading}
          empty={<EmptyState icon={Stethoscope} title={t.mod.noResults} tone="green" />}
        />
      </Card>

      <Modal
        open={open}
        onClose={reset}
        title={t.mod.consultation}
        className="sm:max-w-3xl"
        footer={
          <div className="flex w-full flex-wrap justify-end gap-2">
            <Button variant="ghost" onClick={reset}>
              {t.common.cancel}
            </Button>
            <Button variant="outline" onClick={() => save(false)} loading={saving === 'draft'}>
              <Save className="h-4 w-4" /> {t.mod.saveDraft}
            </Button>
            <Button onClick={() => save(true)} loading={saving === 'finalize'}>
              <Send className="h-4 w-4" /> {t.mod.finalize}
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label>{t.mod.selectPatient}</Label>
              <Select
                value={form.patientId}
                onChange={(e) => {
                  const p = patients.find((x) => x.id === e.target.value)
                  setForm((f) => ({ ...f, patientId: e.target.value, patientName: p?.fullName ?? f.patientName }))
                }}
              >
                <option value="">—</option>
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.fullName} · {p.phone}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label>{t.mod.patientName}</Label>
              <Input value={form.patientName} onChange={(e) => setForm((f) => ({ ...f, patientName: e.target.value }))} />
            </div>
          </div>

          <div>
            <Label>{t.mod.complaints}</Label>
            <DictationTextarea value={form.complaints} onChange={(v) => setForm((f) => ({ ...f, complaints: v }))} rows={2} />
          </div>
          <div>
            <Label>{t.mod.symptoms}</Label>
            <DictationTextarea value={form.symptoms} onChange={(v) => setForm((f) => ({ ...f, symptoms: v }))} rows={2} />
          </div>
          <div>
            <Label>{t.mod.diagnosis}</Label>
            <DictationTextarea value={form.diagnosis} onChange={(v) => setForm((f) => ({ ...f, diagnosis: v }))} rows={2} />
          </div>
          <div>
            <Label>{t.mod.notes}</Label>
            <DictationTextarea value={form.notes} onChange={(v) => setForm((f) => ({ ...f, notes: v }))} rows={2} />
          </div>
          <div>
            <Label>{t.mod.advice}</Label>
            <DictationTextarea value={form.advice} onChange={(v) => setForm((f) => ({ ...f, advice: v }))} rows={2} />
          </div>

          <div>
            <Label>{t.mod.followUp}</Label>
            <div className="flex flex-wrap items-center gap-2">
              <Input
                type="date"
                className="w-auto"
                value={form.followUpDate}
                onChange={(e) => setForm((f) => ({ ...f, followUpDate: e.target.value }))}
              />
              {[3, 7, 15].map((d) => (
                <Button
                  key={d}
                  size="sm"
                  variant="ghost"
                  onClick={() => setForm((f) => ({ ...f, followUpDate: suggestFollowUp(d) }))}
                >
                  <CalendarClock className="h-3.5 w-3.5" /> {d}d
                </Button>
              ))}
            </div>
          </div>

          <div className="border-t border-border pt-4">
            <PrescriptionItemsEditor items={items} onChange={setItems} onDictate={(text) => setForm((f) => ({ ...f, notes: f.notes ? `${f.notes} ${text}` : text }))} />
          </div>
        </div>
      </Modal>
    </div>
  )
}
