import { useMemo } from 'react'
import { IndianRupee, Users, CalendarCheck, Wallet, AlertTriangle, Clock, TrendingUp } from 'lucide-react'
import { useLanguage } from '@/i18n/LanguageProvider'
import { useCollection } from '@/hooks/useCollection'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { StatCard } from '@/components/ui/StatCard'
import { formatCurrency } from '@/lib/utils'
import { todayStr, tsMillis } from '@/lib/firestore'
import { isExpired, isNearExpiry, totalStock } from '@/services/medicines'
import type { Appointment, Bill, Medicine, MedicineBatch, Payment, Patient, QueueToken } from '@/types/models'

export default function ReportsPage() {
  const { t, locale } = useLanguage()
  const today = todayStr()

  const { data: payments } = useCollection<Payment>('payments', { orderBy: [['createdAt', 'desc']], limitTo: 500 })
  const { data: bills } = useCollection<Bill>('bills', { orderBy: [['createdAt', 'desc']], limitTo: 500 })
  const { data: patients } = useCollection<Patient>('patients', { orderBy: [['createdAt', 'desc']], limitTo: 500 })
  const { data: appointments } = useCollection<Appointment>('appointments', { orderBy: [['createdAt', 'desc']], limitTo: 500 })
  const { data: tokens } = useCollection<QueueToken>('queueTokens', {
    wheres: [['date', '==', today]],
    limitTo: 300,
  })
  const { data: medicines } = useCollection<Medicine>('medicines', { limitTo: 1000 })
  const { data: batches } = useCollection<MedicineBatch>('medicineBatches', { limitTo: 2000 })

  const todayCollection = payments
    .filter((p) => todayStr(new Date(tsMillis(p.createdAt))) === today)
    .reduce((s, p) => s + Number(p.amount ?? 0), 0)
  const pendingTotal = bills.filter((b) => b.balance > 0).reduce((s, b) => s + Number(b.balance), 0)
  const patientsToday = patients.filter((p) => todayStr(new Date(tsMillis(p.createdAt))) === today).length
  const appointmentsToday = appointments.filter((a) => a.date === today).length

  const last7 = useMemo(() => {
    const days: { label: string; total: number }[] = []
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date()
      d.setDate(d.getDate() - i)
      const key = todayStr(d)
      const total = payments
        .filter((p) => todayStr(new Date(tsMillis(p.createdAt))) === key)
        .reduce((s, p) => s + Number(p.amount ?? 0), 0)
      days.push({ label: key.slice(5), total })
    }
    return days
  }, [payments])
  const maxDay = Math.max(1, ...last7.map((d) => d.total))

  const peak = useMemo(() => {
    const counts = new Array(24).fill(0) as number[]
    for (const tok of tokens) {
      const d = new Date(tsMillis(tok.createdAt))
      counts[d.getHours()] += 1
    }
    const max = Math.max(...counts, 1)
    return counts.map((c, h) => ({ hour: h, count: c, ratio: c / max })).filter((x) => x.count > 0).sort((a, b) => b.count - a.count).slice(0, 5)
  }, [tokens])

  const lowStock = medicines.filter((m) => totalStock(batches, m.id) <= m.reorderLevel)
  const expiring = batches.filter((b) => isNearExpiry(b.expiryDate) || isExpired(b.expiryDate))

  return (
    <div>
      <PageHeader title={t.nav.reports} description={t.dashboard.overview} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label={t.mod.dailyCollection} value={formatCurrency(todayCollection, locale)} icon={IndianRupee} tone="green" />
        <StatCard label={t.mod.patientsToday} value={patientsToday} icon={Users} tone="violet" />
        <StatCard label={t.mod.appointmentsToday} value={appointmentsToday} icon={CalendarCheck} tone="sky" />
        <StatCard label={t.mod.pendingPayments} value={formatCurrency(pendingTotal, locale)} icon={Wallet} tone="amber" />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-primary" /> {t.mod.dailyCollection} · 7d
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex h-40 items-end gap-2">
              {last7.map((d) => (
                <div key={d.label} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                  <div className="flex w-full flex-1 items-end">
                    <div
                      className="w-full rounded-t-md bg-primary/70 transition-all duration-300"
                      style={{ height: `${Math.max(4, (d.total / maxDay) * 100)}%` }}
                      title={formatCurrency(d.total, locale)}
                    />
                  </div>
                  <span className="text-[10px] text-muted-foreground">{d.label}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-primary" /> {t.mod.peakHours}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {peak.length === 0 ? (
              <p className="text-sm text-muted-foreground">—</p>
            ) : (
              <ul className="space-y-2">
                {peak.map((p) => (
                  <li key={p.hour} className="flex items-center gap-3">
                    <span className="w-12 text-sm tabular-nums">{String(p.hour).padStart(2, '0')}:00</span>
                    <div className="h-2 flex-1 rounded-full bg-muted">
                      <div className="h-2 rounded-full bg-primary" style={{ width: `${p.ratio * 100}%` }} />
                    </div>
                    <span className="w-6 text-right text-sm">{p.count}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-warning" /> {t.mod.lowStockAlerts}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {lowStock.length === 0 ? (
              <p className="text-sm text-muted-foreground">—</p>
            ) : (
              <ul className="space-y-1.5 text-sm">
                {lowStock.slice(0, 8).map((m) => (
                  <li key={m.id} className="flex justify-between">
                    <span>{m.name}</span>
                    <span className="text-danger">{totalStock(batches, m.id)} {m.unit}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-danger" /> {t.mod.expiryAlerts}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {expiring.length === 0 ? (
              <p className="text-sm text-muted-foreground">—</p>
            ) : (
              <ul className="space-y-1.5 text-sm">
                {expiring.slice(0, 8).map((b) => (
                  <li key={b.id} className="flex justify-between">
                    <span>{b.medicineName} · {b.batchNo}</span>
                    <span className={isExpired(b.expiryDate) ? 'text-danger' : 'text-warning'}>{b.expiryDate}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
