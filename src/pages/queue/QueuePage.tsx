import { useMemo, useState } from 'react'
import { Activity, Plus, PhoneCall, SkipForward, Check, X, UserPlus, Link2 } from 'lucide-react'
import { useLanguage } from '@/i18n/LanguageProvider'
import { useCollection } from '@/hooks/useCollection'
import { useDoc } from '@/hooks/useDoc'
import { useToast } from '@/components/ui/Toast'
import { PageHeader } from '@/components/ui/PageHeader'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Input, Label, Select } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { DataTable, type Column } from '@/components/ui/DataTable'
import { EmptyState } from '@/components/ui/EmptyState'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { Modal } from '@/components/ui/Modal'
import { StatCard } from '@/components/ui/StatCard'
import { todayStr, formatTs } from '@/lib/firestore'
import {
  callNext,
  issueToken,
  setDoctorState,
  setTokenStatus,
  estimatedWaitMinutes,
} from '@/services/queue'
import type { DoctorState, DoctorStatus, QueueStats, QueueToken } from '@/types/models'

const doctorStates: DoctorState[] = ['available', 'in-consultation', 'break', 'unavailable', 'closed']

export default function QueuePage() {
  const { t, locale } = useLanguage()
  const { notify } = useToast()
  const date = todayStr()
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState<string | null>(null)
  const [form, setForm] = useState({
    patientName: '',
    phone: '',
    priority: 'normal' as 'normal' | 'emergency',
    reason: '',
  })

  const { data: tokens, loading } = useCollection<QueueToken>('queueTokens', {
    wheres: [['date', '==', date]],
    orderBy: [['tokenNumber', 'asc']],
    limitTo: 300,
  })
  const { data: stats } = useDoc<QueueStats>('queueStats', date)
  const { data: doctor } = useDoc<DoctorStatus>('doctorStatus', 'current')

  const waiting = useMemo(() => tokens.filter((x) => x.status === 'waiting'), [tokens])
  const current = useMemo(
    () => tokens.find((x) => x.status === 'in-consultation') ?? null,
    [tokens],
  )
  const estWait = estimatedWaitMinutes(waiting.length, stats?.avgMinutes ?? 12)

  async function createToken() {
    if (!form.patientName.trim()) {
      notify(t.mod.required, 'warning')
      return
    }
    try {
      setBusy('create')
      const token = await issueToken({
        patientName: form.patientName,
        phone: form.phone,
        type: 'walkin',
        priority: form.priority,
        reason: form.reason,
      })
      notify(`${t.mod.token} #${token}`, 'success')
      setOpen(false)
      setForm({ patientName: '', phone: '', priority: 'normal', reason: '' })
    } catch (e) {
      notify(e instanceof Error ? e.message : t.mod.somethingWrong, 'error')
    } finally {
      setBusy(null)
    }
  }

  async function copyTrack(id: string) {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/track/${id}`)
      notify(t.mod.saved, 'success')
    } catch {
      notify(t.mod.somethingWrong, 'error')
    }
  }

  async function run(key: string, fn: () => Promise<unknown>) {
    try {
      setBusy(key)
      await fn()
      notify(t.mod.saved, 'success')
    } catch (e) {
      notify(e instanceof Error ? e.message : t.mod.somethingWrong, 'error')
    } finally {
      setBusy(null)
    }
  }

  const columns: Column<QueueToken>[] = [
    { key: 'token', header: t.mod.token, render: (x) => <span className="font-semibold">#{x.tokenNumber}</span> },
    {
      key: 'patient',
      header: t.mod.patientName,
      render: (x) => (
        <div>
          <p className="font-medium">{x.patientName}</p>
          {x.phone && (
            <p className="flex items-center gap-1 text-xs text-muted-foreground">
              <PhoneCall className="h-3 w-3" /> {x.phone}
            </p>
          )}
        </div>
      ),
    },
    { key: 'type', header: t.mod.source, render: (x) => (x.type === 'appointment' ? t.mod.online : t.mod.walkIn) },
    {
      key: 'priority',
      header: t.mod.priority,
      render: (x) => (x.priority === 'emergency' ? <span className="font-medium text-danger">{t.mod.emergency}</span> : t.mod.normal),
    },
    { key: 'status', header: t.mod.status, render: (x) => <StatusBadge status={x.status} /> },
    { key: 'time', header: t.mod.date, render: (x) => formatTs(x.createdAt, locale) },
    {
      key: 'actions',
      header: t.mod.actions,
      align: 'right',
      render: (x) => (
        <div className="flex justify-end gap-1">
          <Button size="sm" variant="ghost" onClick={() => copyTrack(x.id)} aria-label="Copy tracking link">
            <Link2 className="h-3.5 w-3.5" />
          </Button>
          {x.status === 'waiting' && (
            <Button
              size="sm"
              variant="secondary"
              loading={busy === x.id}
              onClick={() => run(x.id, () => setTokenStatus(x.id, 'in-consultation'))}
            >
              <PhoneCall className="h-3.5 w-3.5" /> {t.mod.recall}
            </Button>
          )}
          {x.status === 'in-consultation' && (
            <Button size="sm" loading={busy === x.id} onClick={() => run(x.id, () => setTokenStatus(x.id, 'completed'))}>
              <Check className="h-3.5 w-3.5" /> {t.mod.complete}
            </Button>
          )}
          {(x.status === 'waiting' || x.status === 'in-consultation') && (
            <>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => run(x.id, () => setTokenStatus(x.id, 'skipped'))}
                aria-label={t.mod.skip}
              >
                <SkipForward className="h-3.5 w-3.5" />
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => run(x.id, () => setTokenStatus(x.id, 'cancelled'))}
                aria-label={t.mod.cancel}
              >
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
        title={t.nav.queue}
        description={t.mod.attendanceNote}
        actions={
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => run('next', callNext)} loading={busy === 'next'}>
              <PhoneCall className="h-4 w-4" /> {t.mod.callNext}
            </Button>
            <Button onClick={() => setOpen(true)}>
              <Plus className="h-4 w-4" /> {t.mod.token}
            </Button>
          </div>
        }
      />

      <div className="mb-5 grid gap-4 sm:grid-cols-3">
        <StatCard label={t.mod.waiting} value={waiting.length} icon={Activity} tone="teal" />
        <StatCard
          label={t.mod.currentToken}
          value={current ? `#${current.tokenNumber}` : '—'}
          icon={PhoneCall}
          tone="blue"
          hint={current?.patientName}
        />
        <StatCard
          label={t.mod.estWait}
          value={`${estWait} ${t.mod.minutes}`}
          icon={Activity}
          tone="amber"
        />
      </div>

      <Card className="mb-5">
        <CardHeader>
          <CardTitle>{t.mod.doctorStatus}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {doctorStates.map((state) => (
              <Button
                key={state}
                size="sm"
                variant={doctor?.state === state ? 'primary' : 'outline'}
                onClick={() => run(state, () => setDoctorState(state))}
              >
                {t.mod[state === 'break' ? 'onBreak' : state === 'in-consultation' ? 'inConsultation' : state === 'closed' ? 'closed' : state === 'unavailable' ? 'unavailable' : 'available']}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t.mod.queue}</CardTitle>
        </CardHeader>
        <DataTable
          columns={columns}
          rows={tokens}
          loading={loading}
          empty={<EmptyState icon={Activity} title={t.mod.noQueue} tone="teal" />}
        />
      </Card>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={t.mod.walkIn}
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              {t.common.cancel}
            </Button>
            <Button onClick={createToken} loading={busy === 'create'}>
              <UserPlus className="h-4 w-4" /> {t.mod.token}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <Label>{t.mod.patientName}</Label>
            <Input value={form.patientName} onChange={(e) => setForm((f) => ({ ...f, patientName: e.target.value }))} />
          </div>
          <div>
            <Label>{t.mod.phone}</Label>
            <Input
              inputMode="numeric"
              value={form.phone}
              onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
            />
          </div>
          <div>
            <Label>{t.mod.priority}</Label>
            <Select
              value={form.priority}
              onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value as 'normal' | 'emergency' }))}
            >
              <option value="normal">{t.mod.normal}</option>
              <option value="emergency">{t.mod.emergency}</option>
            </Select>
          </div>
          {form.priority === 'emergency' && (
            <div>
              <Label>{t.mod.reason}</Label>
              <Textarea rows={2} value={form.reason} onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))} />
            </div>
          )}
        </div>
      </Modal>
    </div>
  )
}
