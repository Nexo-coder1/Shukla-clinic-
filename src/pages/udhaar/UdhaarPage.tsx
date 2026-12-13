import { useMemo, useState } from 'react'
import { Wallet, MessageCircle, Receipt } from 'lucide-react'
import { useLanguage } from '@/i18n/LanguageProvider'
import { useCollection } from '@/hooks/useCollection'
import { useClinicSettings } from '@/services/settings'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { DataTable, type Column } from '@/components/ui/DataTable'
import { EmptyState } from '@/components/ui/EmptyState'
import { StatCard } from '@/components/ui/StatCard'
import { SearchInput } from '@/components/ui/SearchInput'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { formatTs } from '@/lib/firestore'
import { formatCurrency } from '@/lib/utils'
import { buildPaymentReminder, openWhatsappReminder } from '@/services/notifications'
import type { Bill, CustomerLedger, LedgerEntry } from '@/types/models'

function LedgerDetail({ ledger, onClose }: { ledger: CustomerLedger; onClose: () => void }) {
  const { t, locale } = useLanguage()
  const { settings } = useClinicSettings()
  const { data: entries } = useCollection<LedgerEntry>('ledgerEntries', {
    wheres: [['ledgerId', '==', ledger.id]],
    orderBy: [['createdAt', 'desc']],
    limitTo: 100,
  })
  const { data: bills } = useCollection<Bill>('bills', {
    wheres: [['phone', '==', ledger.phone]],
    orderBy: [['createdAt', 'desc']],
    limitTo: 50,
  })

  return (
    <Modal open onClose={onClose} title={ledger.name} description={ledger.phone} className="sm:max-w-xl">
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-3 text-center">
          <div className="rounded-xl bg-muted/60 p-3">
            <p className="text-xs text-muted-foreground">{t.mod.total}</p>
            <p className="font-semibold">{formatCurrency(ledger.totalBilled, locale)}</p>
          </div>
          <div className="rounded-xl bg-muted/60 p-3">
            <p className="text-xs text-muted-foreground">{t.mod.paid}</p>
            <p className="font-semibold text-success">{formatCurrency(ledger.totalPaid, locale)}</p>
          </div>
          <div className="rounded-xl bg-danger/10 p-3">
            <p className="text-xs text-muted-foreground">{t.mod.outstanding}</p>
            <p className="font-semibold text-danger">{formatCurrency(ledger.balance, locale)}</p>
          </div>
        </div>

        <section>
          <h4 className="mb-2 text-sm font-semibold">{t.mod.ledger}</h4>
          {entries.length === 0 ? (
            <p className="text-sm text-muted-foreground">—</p>
          ) : (
            <ul className="space-y-1.5">
              {entries.map((e) => (
                <li key={e.id} className="flex items-center justify-between rounded-lg bg-muted/60 px-3 py-2 text-sm">
                  <div>
                    <p className="font-medium">{e.type === 'payment' ? t.mod.paid : t.mod.bill}</p>
                    <p className="text-xs text-muted-foreground">{formatTs(e.createdAt, locale)} · {e.note || '—'}</p>
                  </div>
                  <span className={e.type === 'payment' ? 'text-success' : ''}>
                    {e.type === 'payment' ? '-' : '+'}{formatCurrency(e.amount, locale)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {bills.length > 0 && (
          <section>
            <h4 className="mb-2 text-sm font-semibold">{t.mod.billing}</h4>
            <ul className="space-y-1.5">
              {bills.map((b) => (
                <li key={b.id} className="flex items-center justify-between rounded-lg bg-muted/60 px-3 py-2 text-sm">
                  <span>{b.number}</span>
                  <span className="flex items-center gap-2">
                    {formatCurrency(b.balance, locale)}
                    <StatusBadge status={b.status} />
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {ledger.balance > 0 && ledger.phone && (
          <Button
            variant="secondary"
            onClick={() => openWhatsappReminder(ledger.phone, buildPaymentReminder(ledger.name, ledger.balance, settings.name))}
          >
            <MessageCircle className="h-4 w-4" /> {t.mod.whatsappReminder}
          </Button>
        )}
      </div>
    </Modal>
  )
}

export default function UdhaarPage() {
  const { t, locale } = useLanguage()
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<CustomerLedger | null>(null)

  const { data: ledgers, loading } = useCollection<CustomerLedger>('customerLedgers', {
    orderBy: [['balance', 'desc']],
    limitTo: 500,
  })

  const outstanding = useMemo(() => ledgers.reduce((sum, l) => sum + Number(l.balance ?? 0), 0), [ledgers])
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return ledgers
    return ledgers.filter((l) => l.name.toLowerCase().includes(q) || l.phone.includes(q))
  }, [ledgers, search])

  const columns: Column<CustomerLedger>[] = [
    { key: 'name', header: t.mod.customer, render: (l) => <span className="font-medium">{l.name}</span> },
    { key: 'phone', header: t.mod.phone },
    { key: 'billed', header: t.mod.total, render: (l) => formatCurrency(l.totalBilled, locale), align: 'right' },
    { key: 'paid', header: t.mod.paid, render: (l) => formatCurrency(l.totalPaid, locale), align: 'right' },
    {
      key: 'balance',
      header: t.mod.outstanding,
      align: 'right',
      render: (l) => <span className="font-semibold text-danger">{formatCurrency(l.balance, locale)}</span>,
    },
    {
      key: 'actions',
      header: t.mod.actions,
      align: 'right',
      render: (l) => (
        <Button size="sm" variant="secondary" onClick={() => setSelected(l)}>
          {t.mod.view}
        </Button>
      ),
    },
  ]

  return (
    <div>
      <PageHeader title={t.nav.udhaar} description={t.mod.ledger} />

      <div className="mb-5 grid gap-4 sm:grid-cols-2">
        <StatCard label={t.mod.outstanding} value={formatCurrency(outstanding, locale)} icon={Wallet} tone="amber" />
        <StatCard label={t.mod.customer} value={ledgers.length} icon={Receipt} tone="blue" />
      </div>

      <div className="mb-4">
        <SearchInput value={search} onChange={setSearch} placeholder={t.mod.searchPlaceholder} className="sm:w-80" />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{t.mod.ledger}</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <DataTable
            columns={columns}
            rows={filtered}
            loading={loading}
            empty={<EmptyState icon={Wallet} title={t.mod.noResults} tone="amber" />}
          />
        </CardContent>
      </Card>

      {selected && <LedgerDetail ledger={selected} onClose={() => setSelected(null)} />}
    </div>
  )
}
