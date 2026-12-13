import { useMemo, useState } from 'react'
import { Users, Plus, ShieldCheck } from 'lucide-react'
import { useLanguage } from '@/i18n/LanguageProvider'
import { useCollection } from '@/hooks/useCollection'
import { useToast } from '@/components/ui/Toast'
import { PageHeader } from '@/components/ui/PageHeader'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Input, Label, Select } from '@/components/ui/Input'
import { DataTable, type Column } from '@/components/ui/DataTable'
import { EmptyState } from '@/components/ui/EmptyState'
import { Modal } from '@/components/ui/Modal'
import { Badge } from '@/components/ui/Badge'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { setStaffActive, upsertStaffProfile } from '@/services/staff'
import type { Role, StaffMember } from '@/types/models'

const roles: Role[] = ['doctor', 'reception', 'medical', 'owner', 'superadmin']

export default function StaffPage() {
  const { t } = useLanguage()
  const { notify } = useToast()
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({ uid: '', name: '', email: '', role: 'reception' as Role, active: true })

  const { data: staff, loading } = useCollection<StaffMember>('staff', { orderBy: [['createdAt', 'desc']], limitTo: 200 })

  const roleLabel = useMemo(() => t.roles, [t])

  async function save() {
    if (!form.name.trim() || !form.email.trim()) {
      notify(t.mod.required, 'warning')
      return
    }
    try {
      setSaving(true)
      await upsertStaffProfile(form)
      notify(t.mod.saved, 'success')
      setOpen(false)
      setForm({ uid: '', name: '', email: '', role: 'reception', active: true })
    } catch (e) {
      notify(e instanceof Error ? e.message : t.mod.somethingWrong, 'error')
    } finally {
      setSaving(false)
    }
  }

  async function toggle(member: StaffMember) {
    try {
      await setStaffActive(member.id, !member.active)
      notify(t.mod.saved, 'success')
    } catch (e) {
      notify(e instanceof Error ? e.message : t.mod.somethingWrong, 'error')
    }
  }

  const columns: Column<StaffMember>[] = [
    {
      key: 'name',
      header: t.mod.patientName,
      render: (s) => (
        <div className="flex items-center gap-3">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
            {s.name.slice(0, 1).toUpperCase()}
          </span>
          <div>
            <p className="font-medium">{s.name}</p>
            <p className="text-xs text-muted-foreground">{s.email}</p>
          </div>
        </div>
      ),
    },
    { key: 'role', header: t.mod.role, render: (s) => <Badge tone="primary">{roleLabel[s.role]}</Badge> },
    { key: 'active', header: t.mod.status, render: (s) => <StatusBadge status={s.active ? 'active' : 'blocked'} /> },
    {
      key: 'actions',
      header: t.mod.actions,
      align: 'right',
      render: (s) => (
        <div className="flex justify-end gap-1">
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setForm({ uid: s.id, name: s.name, email: s.email, role: s.role, active: s.active })
              setOpen(true)
            }}
          >
            {t.common.edit}
          </Button>
          <Button size="sm" variant={s.active ? 'ghost' : 'secondary'} onClick={() => toggle(s)}>
            {s.active ? t.mod.block : t.mod.activate}
          </Button>
        </div>
      ),
    },
  ]

  return (
    <div>
      <PageHeader
        title={t.nav.staff}
        description={`${staff.length} ${t.nav.staff}`}
        actions={
          <Button onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" /> {t.mod.addStaff}
          </Button>
        }
      />

      <div className="mb-4 flex items-start gap-3 rounded-xl bg-primary/10 p-4 text-sm text-foreground">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
        <p>{t.mod.inviteNote}</p>
      </div>

      <Card>
        <DataTable
          columns={columns}
          rows={staff}
          loading={loading}
          empty={<EmptyState icon={Users} title={t.mod.noStaff} tone="sky" />}
        />
      </Card>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={t.mod.addStaff}
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>{t.common.cancel}</Button>
            <Button onClick={save} loading={saving}>{t.mod.save}</Button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <Label>{t.mod.patientName}</Label>
            <Input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
          </div>
          <div>
            <Label>{t.mod.email}</Label>
            <Input type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} />
          </div>
          <div>
            <Label>{t.mod.role}</Label>
            <Select value={form.role} onChange={(e) => setForm((f) => ({ ...f, role: e.target.value as Role }))}>
              {roles.map((r) => (
                <option key={r} value={r}>{roleLabel[r]}</option>
              ))}
            </Select>
          </div>
          <div className="flex items-center gap-2">
            <input
              id="active"
              type="checkbox"
              checked={form.active}
              onChange={(e) => setForm((f) => ({ ...f, active: e.target.checked }))}
              className="h-4 w-4 rounded border-border"
            />
            <Label htmlFor="active" className="mb-0">{t.mod.active}</Label>
          </div>
        </div>
      </Modal>
    </div>
  )
}
