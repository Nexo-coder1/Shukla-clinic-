import { useMemo, useState } from 'react'
import { Package, Plus, Boxes, ArrowDownToLine, ArrowUpFromLine, AlertTriangle, Clock } from 'lucide-react'
import { useLanguage } from '@/i18n/LanguageProvider'
import { useCollection } from '@/hooks/useCollection'
import { useToast } from '@/components/ui/Toast'
import { PageHeader } from '@/components/ui/PageHeader'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Input, Label, Select } from '@/components/ui/Input'
import { Tabs } from '@/components/ui/Tabs'
import { DataTable, type Column } from '@/components/ui/DataTable'
import { EmptyState } from '@/components/ui/EmptyState'
import { Modal } from '@/components/ui/Modal'
import { StatCard } from '@/components/ui/StatCard'
import { SearchInput } from '@/components/ui/SearchInput'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { formatTs, todayStr } from '@/lib/firestore'
import { formatCurrency } from '@/lib/utils'
import {
  addBatch,
  createMedicine,
  deductFromBatch,
  isExpired,
  isNearExpiry,
  totalStock,
} from '@/services/medicines'
import type { Medicine, MedicineBatch, StockMovement } from '@/types/models'

const emptyMed = { name: '', genericName: '', brand: '', composition: '', strength: '', unit: 'tablet', reorderLevel: '0', defaultPrice: '0' }

export default function InventoryPage() {
  const { t, locale } = useLanguage()
  const { notify } = useToast()
  const [tab, setTab] = useState('medicines')
  const [search, setSearch] = useState('')
  const [medOpen, setMedOpen] = useState(false)
  const [batchOpen, setBatchOpen] = useState(false)
  const [outOpen, setOutOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [medForm, setMedForm] = useState(emptyMed)
  const [batchForm, setBatchForm] = useState({ medicineId: '', batchNo: '', expiryDate: '', quantity: '0', mrp: '0' })
  const [outForm, setOutForm] = useState({ medicineId: '', batchId: '', quantity: '1', reason: '' })

  const { data: medicines, loading: medLoading } = useCollection<Medicine>('medicines', {
    orderBy: [['name', 'asc']],
    limitTo: 1000,
  })
  const { data: batches, loading: batchLoading } = useCollection<MedicineBatch>('medicineBatches', {
    orderBy: [['expiryDate', 'asc']],
    limitTo: 2000,
  })
  const { data: movements, loading: moveLoading } = useCollection<StockMovement>('stockMovements', {
    orderBy: [['createdAt', 'desc']],
    limitTo: 300,
  })

  const lowStock = useMemo(
    () => medicines.filter((m) => totalStock(batches, m.id) <= m.reorderLevel),
    [medicines, batches],
  )
  const nearExpiry = useMemo(() => batches.filter((b) => isNearExpiry(b.expiryDate)), [batches])
  const expired = useMemo(() => batches.filter((b) => isExpired(b.expiryDate)), [batches])

  const filteredMeds = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return medicines
    return medicines.filter(
      (m) => m.name.toLowerCase().includes(q) || (m.genericName ?? '').toLowerCase().includes(q) || (m.brand ?? '').toLowerCase().includes(q),
    )
  }, [medicines, search])

  async function saveMedicine() {
    if (!medForm.name.trim()) {
      notify(t.mod.required, 'warning')
      return
    }
    try {
      setSaving(true)
      await createMedicine({
        name: medForm.name,
        genericName: medForm.genericName,
        brand: medForm.brand,
        composition: medForm.composition,
        strength: medForm.strength,
        unit: medForm.unit,
        reorderLevel: Number(medForm.reorderLevel) || 0,
        defaultPrice: Number(medForm.defaultPrice) || 0,
      })
      notify(t.mod.saved, 'success')
      setMedOpen(false)
      setMedForm(emptyMed)
    } catch (e) {
      notify(e instanceof Error ? e.message : t.mod.somethingWrong, 'error')
    } finally {
      setSaving(false)
    }
  }

  async function saveBatch() {
    const med = medicines.find((m) => m.id === batchForm.medicineId)
    if (!med || !batchForm.batchNo || !batchForm.expiryDate || Number(batchForm.quantity) <= 0) {
      notify(t.mod.required, 'warning')
      return
    }
    try {
      setSaving(true)
      await addBatch({
        medicineId: med.id,
        medicineName: med.name,
        batchNo: batchForm.batchNo,
        expiryDate: batchForm.expiryDate,
        quantity: Number(batchForm.quantity),
        mrp: Number(batchForm.mrp) || med.defaultPrice,
      })
      notify(t.mod.saved, 'success')
      setBatchOpen(false)
      setBatchForm({ medicineId: '', batchNo: '', expiryDate: '', quantity: '0', mrp: '0' })
    } catch (e) {
      notify(e instanceof Error ? e.message : t.mod.somethingWrong, 'error')
    } finally {
      setSaving(false)
    }
  }

  async function stockOut() {
    const batch = batches.find((b) => b.id === outForm.batchId)
    if (!batch || Number(outForm.quantity) <= 0) {
      notify(t.mod.required, 'warning')
      return
    }
    try {
      setSaving(true)
      await deductFromBatch(batch, Number(outForm.quantity), outForm.reason || 'manual-out')
      notify(t.mod.saved, 'success')
      setOutOpen(false)
      setOutForm({ medicineId: '', batchId: '', quantity: '1', reason: '' })
    } catch (e) {
      notify(e instanceof Error ? e.message : t.mod.somethingWrong, 'error')
    } finally {
      setSaving(false)
    }
  }

  const medColumns: Column<Medicine>[] = [
    {
      key: 'name',
      header: t.mod.itemName,
      render: (m) => (
        <div>
          <p className="font-medium">{m.name} {m.strength}</p>
          <p className="text-xs text-muted-foreground">{m.genericName || m.brand || '—'}</p>
        </div>
      ),
    },
    { key: 'stock', header: t.mod.stock, render: (m) => {
      const s = totalStock(batches, m.id)
      return <span className={s <= m.reorderLevel ? 'font-semibold text-danger' : ''}>{s} {m.unit}</span>
    } },
    { key: 'reorder', header: t.mod.reorderLevel, render: (m) => m.reorderLevel, align: 'center' },
    { key: 'price', header: t.mod.price, render: (m) => formatCurrency(m.defaultPrice, locale), align: 'right' },
    { key: 'status', header: t.mod.status, render: (m) => (
      totalStock(batches, m.id) <= m.reorderLevel ? <StatusBadge status="unpaid" /> : <StatusBadge status="active" />
    ) },
  ]

  const batchColumns: Column<MedicineBatch>[] = [
    { key: 'medicine', header: t.mod.itemName, render: (b) => b.medicineName },
    { key: 'batchNo', header: t.mod.batchNo, render: (b) => b.batchNo },
    {
      key: 'expiry',
      header: t.mod.expiry,
      render: (b) => (
        <span className={isExpired(b.expiryDate) ? 'font-semibold text-danger' : isNearExpiry(b.expiryDate) ? 'font-medium text-warning' : ''}>
          {b.expiryDate}
        </span>
      ),
    },
    { key: 'quantity', header: t.mod.quantity, render: (b) => b.quantity, align: 'center' },
    { key: 'mrp', header: t.mod.mrp, render: (b) => formatCurrency(b.mrp, locale), align: 'right' },
  ]

  const moveColumns: Column<StockMovement>[] = [
    { key: 'medicine', header: t.mod.itemName, render: (m) => m.medicineName },
    {
      key: 'type',
      header: t.mod.status,
      render: (m) => (
        <span className={m.type === 'in' ? 'text-success' : 'text-danger'}>
          {m.type === 'in' ? t.mod.stockIn : t.mod.stockOut}
        </span>
      ),
    },
    { key: 'quantity', header: t.mod.quantity, render: (m) => m.quantity, align: 'center' },
    { key: 'reason', header: t.mod.reason, render: (m) => m.reason || '—' },
    { key: 'date', header: t.mod.date, render: (m) => formatTs(m.createdAt, locale) },
  ]

  const batchOptions = batches.filter((b) => b.medicineId === outForm.medicineId && b.quantity > 0 && !isExpired(b.expiryDate))

  return (
    <div>
      <PageHeader
        title={t.nav.inventory}
        description={`${medicines.length} ${t.mod.addMedicineMaster}`}
        actions={
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => setOutOpen(true)}>
              <ArrowUpFromLine className="h-4 w-4" /> {t.mod.stockOut}
            </Button>
            <Button variant="secondary" onClick={() => setBatchOpen(true)}>
              <ArrowDownToLine className="h-4 w-4" /> {t.mod.addBatch}
            </Button>
            <Button onClick={() => setMedOpen(true)}>
              <Plus className="h-4 w-4" /> {t.mod.addMedicineMaster}
            </Button>
          </div>
        }
      />

      <div className="mb-5 grid gap-4 sm:grid-cols-3">
        <StatCard label={t.mod.lowStockAlerts} value={lowStock.length} icon={AlertTriangle} tone="amber" />
        <StatCard label={t.mod.nearExpiry} value={nearExpiry.length} icon={Clock} tone="rose" />
        <StatCard label={t.mod.expired} value={expired.length} icon={Package} tone="navy" />
      </div>

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs
          value={tab}
          onChange={setTab}
          items={[
            { key: 'medicines', label: t.mod.inventory },
            { key: 'batches', label: t.mod.addBatch },
            { key: 'movements', label: t.mod.stock },
          ]}
        />
        {tab === 'medicines' && (
          <SearchInput value={search} onChange={setSearch} placeholder={t.mod.searchPlaceholder} className="sm:w-72" />
        )}
      </div>

      <Card>
        {tab === 'medicines' && (
          <DataTable
            columns={medColumns}
            rows={filteredMeds}
            loading={medLoading}
            empty={<EmptyState icon={Boxes} title={t.mod.noMedicines} tone="navy" />}
          />
        )}
        {tab === 'batches' && (
          <DataTable
            columns={batchColumns}
            rows={batches}
            loading={batchLoading}
            empty={<EmptyState icon={Package} title={t.mod.noMedicines} tone="rose" />}
          />
        )}
        {tab === 'movements' && (
          <DataTable
            columns={moveColumns}
            rows={movements}
            loading={moveLoading}
            empty={<EmptyState icon={Package} title={t.mod.noResults} tone="navy" />}
          />
        )}
      </Card>

      {/* Add medicine */}
      <Modal
        open={medOpen}
        onClose={() => setMedOpen(false)}
        title={t.mod.addMedicineMaster}
        className="sm:max-w-xl"
        footer={
          <>
            <Button variant="ghost" onClick={() => setMedOpen(false)}>{t.common.cancel}</Button>
            <Button onClick={saveMedicine} loading={saving}>{t.mod.save}</Button>
          </>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Label>{t.mod.itemName}</Label>
            <Input value={medForm.name} onChange={(e) => setMedForm((f) => ({ ...f, name: e.target.value }))} />
          </div>
          <div>
            <Label>Generic</Label>
            <Input value={medForm.genericName} onChange={(e) => setMedForm((f) => ({ ...f, genericName: e.target.value }))} />
          </div>
          <div>
            <Label>Brand</Label>
            <Input value={medForm.brand} onChange={(e) => setMedForm((f) => ({ ...f, brand: e.target.value }))} />
          </div>
          <div>
            <Label>Composition</Label>
            <Input value={medForm.composition} onChange={(e) => setMedForm((f) => ({ ...f, composition: e.target.value }))} />
          </div>
          <div>
            <Label>Strength</Label>
            <Input value={medForm.strength} onChange={(e) => setMedForm((f) => ({ ...f, strength: e.target.value }))} />
          </div>
          <div>
            <Label>{t.mod.unit}</Label>
            <Select value={medForm.unit} onChange={(e) => setMedForm((f) => ({ ...f, unit: e.target.value }))}>
              <option value="tablet">tablet</option>
              <option value="capsule">capsule</option>
              <option value="syrup">syrup</option>
              <option value="injection">injection</option>
              <option value="tube">tube</option>
            </Select>
          </div>
          <div>
            <Label>{t.mod.reorderLevel}</Label>
            <Input inputMode="numeric" value={medForm.reorderLevel} onChange={(e) => setMedForm((f) => ({ ...f, reorderLevel: e.target.value }))} />
          </div>
          <div>
            <Label>{t.mod.price}</Label>
            <Input inputMode="numeric" value={medForm.defaultPrice} onChange={(e) => setMedForm((f) => ({ ...f, defaultPrice: e.target.value }))} />
          </div>
        </div>
      </Modal>

      {/* Add batch */}
      <Modal
        open={batchOpen}
        onClose={() => setBatchOpen(false)}
        title={t.mod.addBatch}
        footer={
          <>
            <Button variant="ghost" onClick={() => setBatchOpen(false)}>{t.common.cancel}</Button>
            <Button onClick={saveBatch} loading={saving}>{t.mod.save}</Button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <Label>{t.mod.itemName}</Label>
            <Select value={batchForm.medicineId} onChange={(e) => setBatchForm((f) => ({ ...f, medicineId: e.target.value }))}>
              <option value="">—</option>
              {medicines.map((m) => (
                <option key={m.id} value={m.id}>{m.name} {m.strength}</option>
              ))}
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>{t.mod.batchNo}</Label>
              <Input value={batchForm.batchNo} onChange={(e) => setBatchForm((f) => ({ ...f, batchNo: e.target.value }))} />
            </div>
            <div>
              <Label>{t.mod.expiry}</Label>
              <Input type="date" min={todayStr()} value={batchForm.expiryDate} onChange={(e) => setBatchForm((f) => ({ ...f, expiryDate: e.target.value }))} />
            </div>
            <div>
              <Label>{t.mod.quantity}</Label>
              <Input inputMode="numeric" value={batchForm.quantity} onChange={(e) => setBatchForm((f) => ({ ...f, quantity: e.target.value }))} />
            </div>
            <div>
              <Label>{t.mod.mrp}</Label>
              <Input inputMode="numeric" value={batchForm.mrp} onChange={(e) => setBatchForm((f) => ({ ...f, mrp: e.target.value }))} />
            </div>
          </div>
        </div>
      </Modal>

      {/* Stock out */}
      <Modal
        open={outOpen}
        onClose={() => setOutOpen(false)}
        title={t.mod.stockOut}
        footer={
          <>
            <Button variant="ghost" onClick={() => setOutOpen(false)}>{t.common.cancel}</Button>
            <Button onClick={stockOut} loading={saving}>{t.mod.save}</Button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <Label>{t.mod.itemName}</Label>
            <Select value={outForm.medicineId} onChange={(e) => setOutForm((f) => ({ ...f, medicineId: e.target.value, batchId: '' }))}>
              <option value="">—</option>
              {medicines.map((m) => (
                <option key={m.id} value={m.id}>{m.name}</option>
              ))}
            </Select>
          </div>
          <div>
            <Label>{t.mod.batchNo}</Label>
            <Select value={outForm.batchId} onChange={(e) => setOutForm((f) => ({ ...f, batchId: e.target.value }))}>
              <option value="">—</option>
              {batchOptions.map((b) => (
                <option key={b.id} value={b.id}>{b.batchNo} · {b.quantity} · {b.expiryDate}</option>
              ))}
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>{t.mod.quantity}</Label>
              <Input inputMode="numeric" value={outForm.quantity} onChange={(e) => setOutForm((f) => ({ ...f, quantity: e.target.value }))} />
            </div>
            <div>
              <Label>{t.mod.reason}</Label>
              <Input value={outForm.reason} onChange={(e) => setOutForm((f) => ({ ...f, reason: e.target.value }))} />
            </div>
          </div>
        </div>
      </Modal>
    </div>
  )
}
