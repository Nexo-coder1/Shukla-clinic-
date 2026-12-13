import { useMemo, useState } from 'react'
import { Receipt, Plus, Printer, Wallet, Trash2, MessageCircle } from 'lucide-react'
import { useLanguage } from '@/i18n/LanguageProvider'
import { useCollection } from '@/hooks/useCollection'
import { useClinicSettings } from '@/services/settings'
import { useToast } from '@/components/ui/Toast'
import { PageHeader } from '@/components/ui/PageHeader'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Input, Label } from '@/components/ui/Input'
import { Tabs } from '@/components/ui/Tabs'
import { DataTable, type Column } from '@/components/ui/DataTable'
import { EmptyState } from '@/components/ui/EmptyState'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { Modal } from '@/components/ui/Modal'
import { SearchInput } from '@/components/ui/SearchInput'
import { formatTs } from '@/lib/firestore'
import { formatCurrency } from '@/lib/utils'
import { printReceipt } from '@/lib/printDocuments'
import { buildPaymentReminder, openWhatsappReminder } from '@/services/notifications'
import { computeTotals, createBill } from '@/services/billing'
import { PaymentModal } from '@/components/billing/PaymentModal'
import type { Bill, BillItem, Medicine, Payment } from '@/types/models'

function BillDetail({ bill, onClose }: { bill: Bill; onClose: () => void }) {
  const { t, locale } = useLanguage()
  const { settings } = useClinicSettings()
  const [payOpen, setPayOpen] = useState(false)
  const { data: payments } = useCollection<Payment>('payments', {
    wheres: [['billId', '==', bill.id]],
    orderBy: [['createdAt', 'desc']],
    limitTo: 100,
  })

  return (
    <Modal open onClose={onClose} title={`${t.mod.bill} ${bill.number}`} description={bill.customerName} className="sm:max-w-xl">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <StatusBadge status={bill.status} />
          <span className="text-xs text-muted-foreground">{formatTs(bill.createdAt, locale)}</span>
        </div>

        <div className="space-y-1 text-sm">
          {bill.items.map((i, idx) => (
            <div key={idx} className="flex justify-between">
              <span>{i.name} × {i.qty}</span>
              <span>{formatCurrency(i.qty * i.price, locale)}</span>
            </div>
          ))}
        </div>

        <div className="space-y-1 border-t border-border pt-2 text-sm">
          <div className="flex justify-between"><span>{t.mod.subtotal}</span><span>{formatCurrency(bill.subtotal, locale)}</span></div>
          <div className="flex justify-between"><span>{t.mod.discount}</span><span>-{formatCurrency(bill.discount, locale)}</span></div>
          <div className="flex justify-between"><span>{t.mod.tax} ({bill.taxPercent}%)</span><span>{formatCurrency(bill.tax, locale)}</span></div>
          <div className="flex justify-between font-semibold"><span>{t.mod.total}</span><span>{formatCurrency(bill.total, locale)}</span></div>
          <div className="flex justify-between text-success"><span>{t.mod.paid}</span><span>{formatCurrency(bill.paid, locale)}</span></div>
          <div className="flex justify-between font-semibold text-danger"><span>{t.mod.balance}</span><span>{formatCurrency(bill.balance, locale)}</span></div>
        </div>

        <section>
          <h4 className="mb-2 text-sm font-semibold">{t.mod.paymentHistory}</h4>
          {payments.length === 0 ? (
            <p className="text-sm text-muted-foreground">—</p>
          ) : (
            <ul className="space-y-1.5">
              {payments.map((p) => (
                <li key={p.id} className="flex items-center justify-between rounded-lg bg-muted/60 px-3 py-2 text-sm">
                  <span>{p.method === 'cash' ? t.mod.cash : t.mod.upi} {p.reference ? `· ${p.reference}` : ''}</span>
                  <span className="font-medium">{formatCurrency(p.amount, locale)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="flex flex-wrap gap-2">
          {bill.balance > 0 && (
            <Button size="sm" onClick={() => setPayOpen(true)}>
              <Wallet className="h-3.5 w-3.5" /> {t.mod.recordPayment}
            </Button>
          )}
          <Button size="sm" variant="outline" onClick={() => printReceipt(bill, settings)}>
            <Printer className="h-3.5 w-3.5" /> {t.mod.printReceipt}
          </Button>
          {bill.balance > 0 && bill.phone && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => openWhatsappReminder(bill.phone ?? '', buildPaymentReminder(bill.customerName, bill.balance, settings.name))}
            >
              <MessageCircle className="h-3.5 w-3.5" /> {t.mod.whatsappReminder}
            </Button>
          )}
        </div>
      </div>
      {payOpen && <PaymentModal bill={bill} open onClose={() => setPayOpen(false)} />}
    </Modal>
  )
}

export default function BillingPage() {
  const { t, locale } = useLanguage()
  const { settings } = useClinicSettings()
  const { notify } = useToast()
  const [tab, setTab] = useState('all')
  const [search, setSearch] = useState('')
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [selected, setSelected] = useState<Bill | null>(null)

  const [form, setForm] = useState({
    customerName: '',
    phone: '',
    discount: '0',
    taxPercent: String(settings.taxPercent ?? 0),
    items: [{ name: '', qty: '1', price: '0' }],
  })

  const { data: bills, loading } = useCollection<Bill>('bills', {
    orderBy: [['createdAt', 'desc']],
    limitTo: 300,
  })
  const { data: medicines } = useCollection<Medicine>('medicines', { orderBy: [['name', 'asc']], limitTo: 1000 })

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return bills
      .filter((b) => (tab === 'all' ? true : b.status === tab))
      .filter((b) => !q || b.customerName.toLowerCase().includes(q) || b.number.includes(q) || (b.phone ?? '').includes(q))
  }, [bills, tab, search])

  const parsedItems: BillItem[] = form.items
    .filter((i) => i.name.trim())
    .map((i) => ({ name: i.name, qty: Number(i.qty) || 0, price: Number(i.price) || 0 }))
  const totals = computeTotals(parsedItems, Number(form.discount) || 0, Number(form.taxPercent) || 0)

  async function save() {
    if (!form.customerName.trim() || parsedItems.length === 0) {
      notify(t.mod.required, 'warning')
      return
    }
    try {
      setSaving(true)
      const bill = await createBill({
        customerName: form.customerName,
        phone: form.phone,
        items: parsedItems,
        discount: Number(form.discount) || 0,
        taxPercent: Number(form.taxPercent) || 0,
      })
      notify(`${bill.number} · ${formatCurrency(bill.total, locale)}`, 'success')
      setOpen(false)
      setForm({ customerName: '', phone: '', discount: '0', taxPercent: String(settings.taxPercent ?? 0), items: [{ name: '', qty: '1', price: '0' }] })
    } catch (e) {
      notify(e instanceof Error ? e.message : t.mod.somethingWrong, 'error')
    } finally {
      setSaving(false)
    }
  }

  const columns: Column<Bill>[] = [
    { key: 'number', header: t.mod.bill, render: (b) => <span className="font-medium">{b.number}</span> },
    {
      key: 'customer',
      header: t.mod.customer,
      render: (b) => (
        <div>
          <p>{b.customerName}</p>
          {b.phone && <p className="text-xs text-muted-foreground">{b.phone}</p>}
        </div>
      ),
    },
    { key: 'total', header: t.mod.total, render: (b) => formatCurrency(b.total, locale), align: 'right' },
    { key: 'paid', header: t.mod.paid, render: (b) => formatCurrency(b.paid, locale), align: 'right' },
    {
      key: 'balance',
      header: t.mod.balance,
      render: (b) => <span className={b.balance > 0 ? 'font-medium text-danger' : 'text-success'}>{formatCurrency(b.balance, locale)}</span>,
      align: 'right',
    },
    { key: 'status', header: t.mod.status, render: (b) => <StatusBadge status={b.status} /> },
    {
      key: 'actions',
      header: t.mod.actions,
      align: 'right',
      render: (b) => (
        <Button size="sm" variant="secondary" onClick={() => setSelected(b)}>
          {t.mod.view}
        </Button>
      ),
    },
  ]

  return (
    <div>
      <PageHeader
        title={t.nav.billing}
        description={`${bills.length} ${t.mod.bill}`}
        actions={
          <Button onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" /> {t.mod.newBill}
          </Button>
        }
      />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs
          value={tab}
          onChange={setTab}
          items={[
            { key: 'all', label: t.mod.all },
            { key: 'unpaid', label: t.mod.unpaid },
            { key: 'partial', label: t.mod.partial },
            { key: 'paid', label: t.mod.paidFull },
          ]}
        />
        <SearchInput value={search} onChange={setSearch} placeholder={t.mod.searchPlaceholder} className="sm:w-72" />
      </div>

      <Card>
        <DataTable
          columns={columns}
          rows={filtered}
          loading={loading}
          empty={<EmptyState icon={Receipt} title={t.mod.noBills} tone="blue" />}
        />
      </Card>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={t.mod.newBill}
        className="sm:max-w-2xl"
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>{t.common.cancel}</Button>
            <Button onClick={save} loading={saving}>{t.mod.save}</Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label>{t.mod.customer}</Label>
              <Input value={form.customerName} onChange={(e) => setForm((f) => ({ ...f, customerName: e.target.value }))} />
            </div>
            <div>
              <Label>{t.mod.phone}</Label>
              <Input inputMode="numeric" value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="mb-0">{t.mod.addItem}</Label>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setForm((f) => ({ ...f, items: [...f.items, { name: '', qty: '1', price: '0' }] }))}
              >
                <Plus className="h-3.5 w-3.5" />
              </Button>
            </div>
            {form.items.map((item, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2">
                <div className="col-span-6">
                  <Input
                    list="bill-medicines"
                    placeholder={t.mod.itemName}
                    value={item.name}
                    onChange={(e) => {
                      const med = medicines.find((m) => m.name === e.target.value)
                      setForm((f) => ({
                        ...f,
                        items: f.items.map((it, i) =>
                          i === idx ? { ...it, name: e.target.value, price: med ? String(med.defaultPrice) : it.price } : it,
                        ),
                      }))
                    }}
                  />
                </div>
                <div className="col-span-2">
                  <Input
                    inputMode="numeric"
                    value={item.qty}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, items: f.items.map((it, i) => (i === idx ? { ...it, qty: e.target.value } : it)) }))
                    }
                  />
                </div>
                <div className="col-span-3">
                  <Input
                    inputMode="numeric"
                    value={item.price}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, items: f.items.map((it, i) => (i === idx ? { ...it, price: e.target.value } : it)) }))
                    }
                  />
                </div>
                <div className="col-span-1 flex items-center">
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => setForm((f) => ({ ...f, items: f.items.filter((_, i) => i !== idx) }))}
                    aria-label={t.common.delete}
                  >
                    <Trash2 className="h-4 w-4 text-danger" />
                  </Button>
                </div>
              </div>
            ))}
            <datalist id="bill-medicines">
              {medicines.map((m) => (
                <option key={m.id} value={m.name} />
              ))}
            </datalist>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label>{t.mod.discount}</Label>
              <Input inputMode="numeric" value={form.discount} onChange={(e) => setForm((f) => ({ ...f, discount: e.target.value }))} />
            </div>
            <div>
              <Label>{t.mod.taxPercent}</Label>
              <Input inputMode="numeric" value={form.taxPercent} onChange={(e) => setForm((f) => ({ ...f, taxPercent: e.target.value }))} />
            </div>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm">{t.mod.total}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1 text-sm">
              <div className="flex justify-between"><span>{t.mod.subtotal}</span><span>{formatCurrency(totals.subtotal, locale)}</span></div>
              <div className="flex justify-between"><span>{t.mod.tax}</span><span>{formatCurrency(totals.tax, locale)}</span></div>
              <div className="flex justify-between font-semibold"><span>{t.mod.total}</span><span>{formatCurrency(totals.total, locale)}</span></div>
            </CardContent>
          </Card>
        </div>
      </Modal>

      {selected && <BillDetail bill={selected} onClose={() => setSelected(null)} />}
    </div>
  )
}
