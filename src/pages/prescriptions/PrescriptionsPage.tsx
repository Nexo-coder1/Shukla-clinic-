import { useMemo, useState } from 'react'
import { FileText, Printer, Send, Pencil, CheckCircle2, XCircle } from 'lucide-react'
import { useLanguage } from '@/i18n/LanguageProvider'
import { useCollection } from '@/hooks/useCollection'
import { useAuth } from '@/auth/AuthProvider'
import { useClinicSettings } from '@/services/settings'
import { useToast } from '@/components/ui/Toast'
import { PageHeader } from '@/components/ui/PageHeader'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Tabs } from '@/components/ui/Tabs'
import { DataTable, type Column } from '@/components/ui/DataTable'
import { EmptyState } from '@/components/ui/EmptyState'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { Modal } from '@/components/ui/Modal'
import { Input, Label } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { formatTs } from '@/lib/firestore'
import { printPrescription } from '@/lib/printDocuments'
import { PrescriptionItemsEditor } from '@/components/prescriptions/PrescriptionItemsEditor'
import { resolveSubstitution, revisePrescription, setPrescriptionStatus } from '@/services/prescriptions'
import type { Prescription, PrescriptionItem, PrescriptionRevision } from '@/types/models'

function RevisionHistory({ prescriptionId }: { prescriptionId: string }) {
  const { t, locale } = useLanguage()
  const { data } = useCollection<PrescriptionRevision>('prescriptionRevisions', {
    wheres: [['prescriptionId', '==', prescriptionId]],
    orderBy: [['createdAt', 'desc']],
    limitTo: 50,
  })
  if (data.length === 0) return null
  return (
    <section>
      <h4 className="mb-2 text-sm font-semibold">{t.mod.revisions}</h4>
      <ul className="space-y-2">
        {data.map((r) => (
          <li key={r.id} className="rounded-xl bg-muted/60 p-3 text-sm">
            <p className="font-medium">{r.reason || '—'}</p>
            <p className="text-xs text-muted-foreground">
              {formatTs(r.createdAt, locale)} · {r.items.length} items
            </p>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default function PrescriptionsPage() {
  const { t, locale } = useLanguage()
  const { user } = useAuth()
  const { settings } = useClinicSettings()
  const { notify } = useToast()
  const [tab, setTab] = useState('all')
  const [selected, setSelected] = useState<Prescription | null>(null)
  const [revise, setRevise] = useState<{ items: PrescriptionItem[]; advice: string; followUpDate: string; reason: string } | null>(null)
  const [busy, setBusy] = useState(false)

  const { data: prescriptions, loading } = useCollection<Prescription>('prescriptions', {
    orderBy: [['createdAt', 'desc']],
    limitTo: 300,
  })

  const filtered = useMemo(
    () => prescriptions.filter((p) => (tab === 'all' ? true : p.status === tab)),
    [prescriptions, tab],
  )

  const canRevise = user?.role === 'doctor' || user?.role === 'owner'

  async function send(id: string) {
    try {
      setBusy(true)
      await setPrescriptionStatus(id, 'sent')
      notify(t.mod.saved, 'success')
    } catch (e) {
      notify(e instanceof Error ? e.message : t.mod.somethingWrong, 'error')
    } finally {
      setBusy(false)
    }
  }

  async function saveRevision() {
    if (!selected || !revise) return
    try {
      setBusy(true)
      await revisePrescription(selected.id, revise)
      notify(t.mod.saved, 'success')
      setRevise(null)
      setSelected(null)
    } catch (e) {
      notify(e instanceof Error ? e.message : t.mod.somethingWrong, 'error')
    } finally {
      setBusy(false)
    }
  }

  async function decide(id: string, approve: boolean) {
    try {
      setBusy(true)
      await resolveSubstitution(id, approve)
      notify(t.mod.saved, 'success')
      setSelected(null)
    } catch (e) {
      notify(e instanceof Error ? e.message : t.mod.somethingWrong, 'error')
    } finally {
      setBusy(false)
    }
  }

  const columns: Column<Prescription>[] = [
    { key: 'number', header: t.mod.prescription, render: (p) => <span className="font-medium">{p.number}</span> },
    { key: 'patient', header: t.mod.patientName, render: (p) => p.patientName },
    { key: 'items', header: t.mod.addMedicine, render: (p) => p.items.length, align: 'center' },
    { key: 'status', header: t.mod.status, render: (p) => <StatusBadge status={p.status} /> },
    { key: 'date', header: t.mod.date, render: (p) => formatTs(p.createdAt, locale) },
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
      <PageHeader title={t.nav.prescriptions} description={`${prescriptions.length} ${t.nav.prescriptions}`} />

      <div className="mb-4">
        <Tabs
          value={tab}
          onChange={setTab}
          items={[
            { key: 'all', label: t.mod.all },
            { key: 'sent', label: t.mod.inbox },
            { key: 'preparing', label: t.mod.prepare },
            { key: 'ready', label: t.mod.markReady },
            { key: 'dispensed', label: t.mod.dispensed },
          ]}
        />
      </div>

      <Card>
        <DataTable
          columns={columns}
          rows={filtered}
          loading={loading}
          empty={<EmptyState icon={FileText} title={t.mod.noPrescriptions} tone="amber" />}
        />
      </Card>

      {selected && (
        <Modal
          open
          onClose={() => setSelected(null)}
          title={`${t.mod.prescription} ${selected.number}`}
          description={selected.patientName}
          className="sm:max-w-2xl"
          footer={
            <div className="flex w-full flex-wrap justify-end gap-2">
              <Button variant="outline" onClick={() => printPrescription(selected, settings)}>
                <Printer className="h-4 w-4" /> {t.mod.print}
              </Button>
              {selected.status === 'draft' && (
                <Button onClick={() => send(selected.id)} loading={busy}>
                  <Send className="h-4 w-4" /> {t.mod.sendToStore}
                </Button>
              )}
              {canRevise && (
                <Button
                  variant="secondary"
                  onClick={() =>
                    setRevise({
                      items: selected.items.map((i) => ({ ...i })),
                      advice: selected.advice ?? '',
                      followUpDate: selected.followUpDate ?? '',
                      reason: '',
                    })
                  }
                >
                  <Pencil className="h-4 w-4" /> {t.mod.revisions}
                </Button>
              )}
            </div>
          }
        >
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <StatusBadge status={selected.status} />
              {selected.followUpDate && (
                <span className="text-xs text-muted-foreground">
                  {t.mod.followUp}: {selected.followUpDate}
                </span>
              )}
            </div>

            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs uppercase text-muted-foreground">
                  <th className="py-2">{t.mod.addMedicine}</th>
                  <th className="py-2">{t.mod.dosage}</th>
                  <th className="py-2">{t.mod.frequency}</th>
                  <th className="py-2">{t.mod.duration}</th>
                  <th className="py-2">{t.mod.quantity}</th>
                </tr>
              </thead>
              <tbody>
                {selected.items.map((i, idx) => (
                  <tr key={idx} className="border-b border-border/60">
                    <td className="py-2 font-medium">{i.name}</td>
                    <td className="py-2">{i.dosage || '—'}</td>
                    <td className="py-2">{i.frequency || '—'}</td>
                    <td className="py-2">{i.duration || '—'}</td>
                    <td className="py-2">{i.quantity ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {selected.advice && (
              <div>
                <p className="text-sm font-medium">{t.mod.advice}</p>
                <p className="text-sm text-muted-foreground">{selected.advice}</p>
              </div>
            )}

            {selected.substitutionRequest && (
              <div className="rounded-xl bg-warning/10 p-3">
                <p className="text-sm font-medium text-warning">{t.mod.substitution}</p>
                <p className="text-sm text-foreground">
                  {selected.substitutionRequest.medicineName} → {selected.substitutionRequest.alternative}
                </p>
                {canRevise && (
                  <div className="mt-2 flex gap-2">
                    <Button size="sm" onClick={() => decide(selected.id, true)} loading={busy}>
                      <CheckCircle2 className="h-3.5 w-3.5" /> {t.mod.approve}
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => decide(selected.id, false)} loading={busy}>
                      <XCircle className="h-3.5 w-3.5" /> {t.mod.reject}
                    </Button>
                  </div>
                )}
              </div>
            )}

            <RevisionHistory prescriptionId={selected.id} />
          </div>
        </Modal>
      )}

      {revise && (
        <Modal
          open
          onClose={() => setRevise(null)}
          title={t.mod.newPrescription}
          className="sm:max-w-2xl"
          footer={
            <>
              <Button variant="ghost" onClick={() => setRevise(null)}>
                {t.common.cancel}
              </Button>
              <Button onClick={saveRevision} loading={busy}>
                {t.mod.save}
              </Button>
            </>
          }
        >
          <div className="space-y-4">
            <PrescriptionItemsEditor items={revise.items} onChange={(items) => setRevise({ ...revise, items })} />
            <div>
              <Label>{t.mod.advice}</Label>
              <Textarea rows={2} value={revise.advice} onChange={(e) => setRevise({ ...revise, advice: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>{t.mod.followUp}</Label>
                <Input
                  type="date"
                  value={revise.followUpDate}
                  onChange={(e) => setRevise({ ...revise, followUpDate: e.target.value })}
                />
              </div>
              <div>
                <Label>{t.mod.reason}</Label>
                <Input value={revise.reason} onChange={(e) => setRevise({ ...revise, reason: e.target.value })} />
              </div>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
