import { useMemo, useState } from 'react'
import { Pill, PackageCheck, FlaskConical, AlertTriangle, Check, Printer, Receipt } from 'lucide-react'
import { useLanguage } from '@/i18n/LanguageProvider'
import { useCollection } from '@/hooks/useCollection'
import { useClinicSettings } from '@/services/settings'
import { useToast } from '@/components/ui/Toast'
import { PageHeader } from '@/components/ui/PageHeader'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Tabs } from '@/components/ui/Tabs'
import { Input, Label } from '@/components/ui/Input'
import { EmptyState } from '@/components/ui/EmptyState'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { Modal } from '@/components/ui/Modal'
import { Badge } from '@/components/ui/Badge'
import { SearchInput } from '@/components/ui/SearchInput'
import { formatTs } from '@/lib/firestore'
import { formatCurrency } from '@/lib/utils'
import { printReceipt } from '@/lib/printDocuments'
import { deductFromBatch, sortBatchesFEFO, totalStock } from '@/services/medicines'
import { createBill } from '@/services/billing'
import { pushNotification } from '@/services/notifications'
import { requestSubstitution, setPrescriptionStatus } from '@/services/prescriptions'
import type { Bill, Medicine, MedicineBatch, Prescription } from '@/types/models'

export default function MedicalStorePage() {
  const { t, locale } = useLanguage()
  const { settings } = useClinicSettings()
  const { notify } = useToast()
  const [tab, setTab] = useState('sent')
  const [search, setSearch] = useState('')
  const [busy, setBusy] = useState<string | null>(null)
  const [substitute, setSubstitute] = useState<{ prescription: Prescription; itemIndex: number; alternative: string } | null>(null)
  const [lastBill, setLastBill] = useState<Bill | null>(null)

  const { data: prescriptions, loading } = useCollection<Prescription>('prescriptions', {
    orderBy: [['createdAt', 'desc']],
    limitTo: 300,
  })
  const { data: medicines } = useCollection<Medicine>('medicines', { orderBy: [['name', 'asc']], limitTo: 1000 })
  const { data: batches } = useCollection<MedicineBatch>('medicineBatches', { limitTo: 2000 })

  const inbox = useMemo(
    () =>
      prescriptions
        .filter((p) => ['sent', 'preparing', 'ready', 'dispensed'].includes(p.status))
        .filter((p) => (tab === 'all' ? true : p.status === tab))
        .filter((p) => !search.trim() || p.patientName.toLowerCase().includes(search.toLowerCase()) || p.number.includes(search)),
    [prescriptions, tab, search],
  )

  function stockFor(itemName: string, medicineId?: string): number {
    const med = medicines.find((m) => m.id === medicineId || m.name.toLowerCase() === itemName.toLowerCase())
    if (!med) return 0
    return totalStock(batches, med.id)
  }

  async function setStatus(p: Prescription, status: Prescription['status']) {
    try {
      setBusy(p.id)
      await setPrescriptionStatus(p.id, status)
      notify(t.mod.saved, 'success')
    } catch (e) {
      notify(e instanceof Error ? e.message : t.mod.somethingWrong, 'error')
    } finally {
      setBusy(null)
    }
  }

  async function dispense(p: Prescription) {
    try {
      setBusy(p.id)
      const billItems: Bill['items'] = []
      for (const item of p.items) {
        const med = medicines.find((m) => m.id === item.medicineId || m.name.toLowerCase() === item.name.toLowerCase())
        if (!med) throw new Error(`Medicine not found: ${item.name}`)
        let remaining = item.quantity && item.quantity > 0 ? item.quantity : 1
        const available = sortBatchesFEFO(batches.filter((b) => b.medicineId === med.id))
        if (available.length === 0) throw new Error(`No valid stock for ${item.name}`)
        let price = med.defaultPrice
        for (const batch of available) {
          if (remaining <= 0) break
          const take = Math.min(remaining, batch.quantity)
          if (take <= 0) continue
          await deductFromBatch(batch, take, 'dispense', p.id)
          price = batch.mrp || med.defaultPrice
          remaining -= take
        }
        if (remaining > 0) throw new Error(`Insufficient stock for ${item.name}`)
        billItems.push({ name: item.name, qty: item.quantity && item.quantity > 0 ? item.quantity : 1, price, medicineId: med.id })
      }

      await setPrescriptionStatus(p.id, 'dispensed')
      const bill = await createBill({
        patientId: p.patientId,
        customerName: p.patientName,
        phone: p.phone,
        items: billItems,
        discount: 0,
        taxPercent: settings.taxPercent,
      })
      await pushNotification('Prescription ready', `${p.patientName} · ${p.number}`, 'reception')
      notify(`${t.mod.dispensed} · ${bill.number}`, 'success')
      setLastBill({
        id: bill.id,
        number: bill.number,
        customerName: p.patientName,
        phone: p.phone,
        items: billItems,
        subtotal: bill.total,
        discount: 0,
        taxPercent: settings.taxPercent,
        tax: 0,
        total: bill.total,
        paid: 0,
        balance: bill.total,
        status: 'unpaid',
      })
    } catch (e) {
      notify(e instanceof Error ? e.message : t.mod.somethingWrong, 'error')
    } finally {
      setBusy(null)
    }
  }

  async function submitSubstitution() {
    if (!substitute || !substitute.alternative.trim()) return
    try {
      setBusy(substitute.prescription.id)
      const item = substitute.prescription.items[substitute.itemIndex]
      await requestSubstitution(substitute.prescription.id, item.name, substitute.alternative)
      notify(t.mod.requestApproval, 'success')
      setSubstitute(null)
    } catch (e) {
      notify(e instanceof Error ? e.message : t.mod.somethingWrong, 'error')
    } finally {
      setBusy(null)
    }
  }

  return (
    <div>
      <PageHeader title={t.nav.medicalStore} description={t.mod.inbox} />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs
          value={tab}
          onChange={setTab}
          items={[
            { key: 'sent', label: t.mod.inbox, count: prescriptions.filter((p) => p.status === 'sent').length },
            { key: 'preparing', label: t.mod.prepare },
            { key: 'ready', label: t.mod.markReady },
            { key: 'dispensed', label: t.mod.dispensed },
            { key: 'all', label: t.mod.all },
          ]}
        />
        <SearchInput value={search} onChange={setSearch} placeholder={t.mod.searchPlaceholder} className="sm:w-72" />
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {[1, 2].map((i) => (
            <div key={i} className="skeleton h-40 rounded-2xl" />
          ))}
        </div>
      ) : inbox.length === 0 ? (
        <Card>
          <EmptyState icon={Pill} title={t.mod.noPrescriptions} tone="rose" />
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {inbox.map((p) => (
            <Card key={p.id} className="animate-fade-up">
              <CardHeader>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <CardTitle>{p.patientName}</CardTitle>
                    <p className="text-xs text-muted-foreground">
                      {p.number} · {formatTs(p.createdAt, locale)}
                    </p>
                  </div>
                  <StatusBadge status={p.status} />
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <ul className="space-y-1.5">
                  {p.items.map((item, idx) => {
                    const stock = stockFor(item.name, item.medicineId)
                    return (
                      <li key={idx} className="flex items-center justify-between gap-2 rounded-lg bg-muted/60 px-3 py-2 text-sm">
                        <span>
                          {item.name} · {item.dosage} {item.frequency}
                        </span>
                        <span className="flex items-center gap-2">
                          <Badge tone={stock > 0 ? 'success' : 'danger'}>
                            {stock > 0 ? `${stock}` : t.mod.lowStock}
                          </Badge>
                          {stock === 0 && (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => setSubstitute({ prescription: p, itemIndex: idx, alternative: '' })}
                            >
                              <FlaskConical className="h-3.5 w-3.5" />
                            </Button>
                          )}
                        </span>
                      </li>
                    )
                  })}
                </ul>

                <div className="flex flex-wrap gap-2">
                  {p.status === 'sent' && (
                    <Button size="sm" variant="secondary" onClick={() => setStatus(p, 'preparing')} loading={busy === p.id}>
                      <PackageCheck className="h-3.5 w-3.5" /> {t.mod.prepare}
                    </Button>
                  )}
                  {p.status === 'preparing' && (
                    <Button size="sm" variant="secondary" onClick={() => setStatus(p, 'ready')} loading={busy === p.id}>
                      <Check className="h-3.5 w-3.5" /> {t.mod.markReady}
                    </Button>
                  )}
                  {(p.status === 'ready' || p.status === 'preparing') && (
                    <Button size="sm" onClick={() => dispense(p)} loading={busy === p.id}>
                      <Pill className="h-3.5 w-3.5" /> {t.mod.dispense}
                    </Button>
                  )}
                </div>

                {p.substitutionRequest && (
                  <div className="flex items-center gap-2 rounded-lg bg-warning/10 px-3 py-2 text-xs text-warning">
                    <AlertTriangle className="h-3.5 w-3.5" /> {t.mod.approvalPending}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {substitute && (
        <Modal
          open
          onClose={() => setSubstitute(null)}
          title={t.mod.substitution}
          description={substitute.prescription.items[substitute.itemIndex]?.name}
          footer={
            <>
              <Button variant="ghost" onClick={() => setSubstitute(null)}>
                {t.common.cancel}
              </Button>
              <Button onClick={submitSubstitution} loading={busy === substitute.prescription.id}>
                {t.mod.requestApproval}
              </Button>
            </>
          }
        >
          <div className="space-y-4">
            <div>
              <Label>{t.mod.addMedicine}</Label>
              <Input
                list="substitute-medicines"
                value={substitute.alternative}
                onChange={(e) => setSubstitute({ ...substitute, alternative: e.target.value })}
              />
              <datalist id="substitute-medicines">
                {medicines.map((m) => (
                  <option key={m.id} value={m.name} />
                ))}
              </datalist>
            </div>
            <p className="text-xs text-muted-foreground">{t.mod.approvalPending}</p>
          </div>
        </Modal>
      )}

      {lastBill && (
        <Modal
          open
          onClose={() => setLastBill(null)}
          title={t.mod.bill}
          description={lastBill.number}
          footer={
            <>
              <Button variant="outline" onClick={() => printReceipt(lastBill, settings)}>
                <Printer className="h-4 w-4" /> {t.mod.printReceipt}
              </Button>
              <Button onClick={() => setLastBill(null)}>
                <Receipt className="h-4 w-4" /> {t.mod.close}
              </Button>
            </>
          }
        >
          <div className="space-y-1 text-sm">
            {lastBill.items.map((i, idx) => (
              <div key={idx} className="flex justify-between">
                <span>{i.name} × {i.qty}</span>
                <span>{formatCurrency(i.qty * i.price, locale)}</span>
              </div>
            ))}
            <div className="mt-2 flex justify-between border-t border-border pt-2 font-semibold">
              <span>{t.mod.total}</span>
              <span>{formatCurrency(lastBill.total, locale)}</span>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
