import { useMemo, useState } from 'react'
import { Banknote, IndianRupee } from 'lucide-react'
import { useLanguage } from '@/i18n/LanguageProvider'
import { useCollection } from '@/hooks/useCollection'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card } from '@/components/ui/Card'
import { Tabs } from '@/components/ui/Tabs'
import { DataTable, type Column } from '@/components/ui/DataTable'
import { EmptyState } from '@/components/ui/EmptyState'
import { StatCard } from '@/components/ui/StatCard'
import { SearchInput } from '@/components/ui/SearchInput'
import { formatTs, todayStr, tsMillis } from '@/lib/firestore'
import { formatCurrency } from '@/lib/utils'
import type { Payment } from '@/types/models'

export default function PaymentsPage() {
  const { t, locale } = useLanguage()
  const [tab, setTab] = useState('all')
  const [search, setSearch] = useState('')

  const { data: payments, loading } = useCollection<Payment>('payments', {
    orderBy: [['createdAt', 'desc']],
    limitTo: 500,
  })

  const today = todayStr()
  const todaysPayments = useMemo(
    () => payments.filter((p) => todayStr(new Date(tsMillis(p.createdAt))) === today),
    [payments, today],
  )
  const todayTotal = todaysPayments.reduce((sum, p) => sum + Number(p.amount ?? 0), 0)
  const cashTotal = todaysPayments.filter((p) => p.method === 'cash').reduce((s, p) => s + Number(p.amount), 0)
  const upiTotal = todaysPayments.filter((p) => p.method === 'upi').reduce((s, p) => s + Number(p.amount), 0)

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return payments
      .filter((p) => (tab === 'all' ? true : p.method === tab))
      .filter((p) => !q || (p.customerName ?? '').toLowerCase().includes(q) || (p.billNumber ?? '').includes(q))
  }, [payments, tab, search])

  const columns: Column<Payment>[] = [
    { key: 'date', header: t.mod.date, render: (p) => formatTs(p.createdAt, locale) },
    { key: 'bill', header: t.mod.bill, render: (p) => p.billNumber ?? '—' },
    { key: 'customer', header: t.mod.customer, render: (p) => p.customerName ?? '—' },
    { key: 'method', header: t.mod.status, render: (p) => (p.method === 'cash' ? t.mod.cash : t.mod.upi) },
    { key: 'reference', header: t.mod.reference, render: (p) => p.reference || '—' },
    {
      key: 'amount',
      header: t.mod.amount,
      align: 'right',
      render: (p) => <span className="font-medium">{formatCurrency(p.amount, locale)}</span>,
    },
  ]

  return (
    <div>
      <PageHeader title={t.nav.payments} description={t.mod.paymentHistory} />

      <div className="mb-5 grid gap-4 sm:grid-cols-3">
        <StatCard label={t.mod.dailyCollection} value={formatCurrency(todayTotal, locale)} icon={IndianRupee} tone="green" />
        <StatCard label={t.mod.cash} value={formatCurrency(cashTotal, locale)} icon={Banknote} tone="blue" />
        <StatCard label={t.mod.upi} value={formatCurrency(upiTotal, locale)} icon={Banknote} tone="violet" />
      </div>

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs
          value={tab}
          onChange={setTab}
          items={[
            { key: 'all', label: t.mod.all },
            { key: 'cash', label: t.mod.cash },
            { key: 'upi', label: t.mod.upi },
          ]}
        />
        <SearchInput value={search} onChange={setSearch} placeholder={t.mod.searchPlaceholder} className="sm:w-72" />
      </div>

      <Card>
        <DataTable
          columns={columns}
          rows={filtered}
          loading={loading}
          empty={<EmptyState icon={Banknote} title={t.mod.noBills} tone="green" />}
        />
      </Card>
    </div>
  )
}
