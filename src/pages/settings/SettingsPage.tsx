import { useEffect, useMemo, useState } from 'react'
import { Settings as SettingsIcon, Save, Star, MessageSquare, Download, Plus, Trash2, Image as ImageIcon, History } from 'lucide-react'
import { useLanguage } from '@/i18n/LanguageProvider'
import { useCollection } from '@/hooks/useCollection'
import { useDoc } from '@/hooks/useDoc'
import { useToast } from '@/components/ui/Toast'
import { PageHeader } from '@/components/ui/PageHeader'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Input, Label } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { Tabs } from '@/components/ui/Tabs'
import { EmptyState } from '@/components/ui/EmptyState'
import { Badge } from '@/components/ui/Badge'
import { useClinicSettings, saveClinicSettings } from '@/services/settings'
import { listCollection, setDocById, updateDocById, formatTs } from '@/lib/firestore'
import type { AuditLog, ClinicSettings, Feedback, WhatsappTemplate } from '@/types/models'

const empty: Partial<ClinicSettings> = {}

export default function SettingsPage() {
  const { t, locale } = useLanguage()
  const { notify } = useToast()
  const { settings } = useClinicSettings()
  const [tab, setTab] = useState('clinic')
  const [form, setForm] = useState<Partial<ClinicSettings>>(empty)
  const [saving, setSaving] = useState(false)
  const [galleryInput, setGalleryInput] = useState('')

  useEffect(() => {
    setForm(settings)
  }, [settings])

  const { data: feedback } = useCollection<Feedback>('feedback', { orderBy: [['createdAt', 'desc']], limitTo: 200 })
  const { data: audits } = useCollection<AuditLog>('auditLogs', { orderBy: [['createdAt', 'desc']], limitTo: 100 })
  const { data: template } = useDoc<WhatsappTemplate>('whatsappTemplates', 'payment')
  const [templateBody, setTemplateBody] = useState('')

  useEffect(() => {
    if (template) setTemplateBody(template.body)
  }, [template])

  const pendingFeedback = useMemo(() => feedback.filter((f) => f.status === 'pending'), [feedback])

  async function save() {
    try {
      setSaving(true)
      await saveClinicSettings(form)
      notify(t.mod.saved, 'success')
    } catch (e) {
      notify(e instanceof Error ? e.message : t.mod.somethingWrong, 'error')
    } finally {
      setSaving(false)
    }
  }

  async function moderate(id: string, status: Feedback['status']) {
    try {
      await updateDocById('feedback', id, { status })
      notify(t.mod.saved, 'success')
    } catch (e) {
      notify(e instanceof Error ? e.message : t.mod.somethingWrong, 'error')
    }
  }

  async function saveTemplate() {
    try {
      setSaving(true)
      await setDocById('whatsappTemplates', 'payment', { key: 'payment', body: templateBody, updatedAt: new Date() })
      notify(t.mod.saved, 'success')
    } catch (e) {
      notify(e instanceof Error ? e.message : t.mod.somethingWrong, 'error')
    } finally {
      setSaving(false)
    }
  }

  async function exportBackup() {
    try {
      const collections = ['patients', 'appointments', 'bills', 'payments', 'medicines', 'medicineBatches', 'prescriptions', 'customerLedgers']
      const data: Record<string, unknown> = {}
      for (const c of collections) data[c] = await listCollection(c)
      const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), data }, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `shukla-clinic-backup-${new Date().toISOString().slice(0, 10)}.json`
      a.click()
      URL.revokeObjectURL(url)
      notify(t.mod.saved, 'success')
    } catch (e) {
      notify(e instanceof Error ? e.message : t.mod.somethingWrong, 'error')
    }
  }

  const gallery = form.gallery ?? []

  return (
    <div>
      <PageHeader title={t.nav.settings} description={t.mod.clinicInfo} />

      <div className="mb-4">
        <Tabs
          value={tab}
          onChange={setTab}
          items={[
            { key: 'clinic', label: t.mod.clinicInfo },
            { key: 'gallery', label: t.mod.gallery },
            { key: 'feedback', label: t.mod.feedback, count: pendingFeedback.length },
            { key: 'templates', label: t.mod.whatsappReminder },
            { key: 'audit', label: t.mod.reports },
          ]}
        />
      </div>

      {tab === 'clinic' && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <SettingsIcon className="h-4 w-4 text-primary" /> {t.mod.clinicInfo}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label>{t.mod.clinicInfo}</Label>
                <Input value={form.name ?? ''} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
              </div>
              <div>
                <Label>{t.mod.doctorProfile}</Label>
                <Input value={form.doctorName ?? ''} onChange={(e) => setForm((f) => ({ ...f, doctorName: e.target.value }))} />
              </div>
              <div className="sm:col-span-2">
                <Label>{t.mod.address}</Label>
                <Input value={form.location ?? ''} onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))} />
              </div>
              <div>
                <Label>{t.mod.phone}</Label>
                <Input value={form.phone ?? ''} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} />
              </div>
              <div>
                <Label>{t.mod.email}</Label>
                <Input value={form.email ?? ''} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} />
              </div>
              <div>
                <Label>{t.mod.timings} (morning)</Label>
                <Input
                  value={form.timings?.morning ?? ''}
                  onChange={(e) => setForm((f) => ({ ...f, timings: { ...f.timings, morning: e.target.value } }))}
                />
              </div>
              <div>
                <Label>{t.mod.timings} (evening)</Label>
                <Input
                  value={form.timings?.evening ?? ''}
                  onChange={(e) => setForm((f) => ({ ...f, timings: { ...f.timings, evening: e.target.value } }))}
                />
              </div>
              <div>
                <Label>{t.mod.price}</Label>
                <Input
                  inputMode="numeric"
                  value={String(form.consultationFee ?? '')}
                  onChange={(e) => setForm((f) => ({ ...f, consultationFee: Number(e.target.value) || 0 }))}
                />
              </div>
              <div>
                <Label>{t.mod.taxPercent}</Label>
                <Input
                  inputMode="numeric"
                  value={String(form.taxPercent ?? 0)}
                  onChange={(e) => setForm((f) => ({ ...f, taxPercent: Number(e.target.value) || 0 }))}
                />
              </div>
              <div>
                <Label>Qualifications</Label>
                <Input value={form.qualifications ?? ''} onChange={(e) => setForm((f) => ({ ...f, qualifications: e.target.value }))} />
              </div>
              <div>
                <Label>Registration no.</Label>
                <Input value={form.registrationNo ?? ''} onChange={(e) => setForm((f) => ({ ...f, registrationNo: e.target.value }))} />
              </div>
              <div className="sm:col-span-2">
                <Label>{t.mod.aboutDoctor}</Label>
                <Textarea rows={3} value={form.about ?? ''} onChange={(e) => setForm((f) => ({ ...f, about: e.target.value }))} />
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button onClick={save} loading={saving}>
                <Save className="h-4 w-4" /> {t.mod.saveSettings}
              </Button>
              <Button variant="outline" onClick={exportBackup}>
                <Download className="h-4 w-4" /> Backup
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {tab === 'gallery' && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ImageIcon className="h-4 w-4 text-primary" /> {t.mod.gallery}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="mb-3 flex gap-2">
              <Input
                placeholder="https://…"
                value={galleryInput}
                onChange={(e) => setGalleryInput(e.target.value)}
              />
              <Button
                variant="secondary"
                onClick={() => {
                  if (!galleryInput.trim()) return
                  setForm((f) => ({ ...f, gallery: [...(f.gallery ?? []), galleryInput.trim()] }))
                  setGalleryInput('')
                }}
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {gallery.map((url, idx) => (
                <div key={idx} className="group relative overflow-hidden rounded-xl border border-border">
                  <img src={url} alt="" className="h-28 w-full object-cover" />
                  <button
                    onClick={() => setForm((f) => ({ ...f, gallery: (f.gallery ?? []).filter((_, i) => i !== idx) }))}
                    className="absolute right-1 top-1 rounded-lg bg-card/90 p-1.5 text-danger"
                    aria-label={t.common.delete}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
            <Button className="mt-4" onClick={save} loading={saving}>
              <Save className="h-4 w-4" /> {t.mod.saveSettings}
            </Button>
          </CardContent>
        </Card>
      )}

      {tab === 'feedback' && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-primary" /> {t.mod.moderation}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {feedback.length === 0 ? (
              <EmptyState icon={Star} title={t.mod.noResults} tone="amber" />
            ) : (
              <ul className="space-y-2">
                {feedback.map((f) => (
                  <li key={f.id} className="rounded-xl border border-border p-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className={i < f.rating ? 'h-3.5 w-3.5 fill-amber-400 text-amber-400' : 'h-3.5 w-3.5 text-muted-foreground/40'}
                          />
                        ))}
                        <span className="ml-1 text-sm font-medium">{f.name}</span>
                      </div>
                      <Badge tone={f.status === 'approved' ? 'success' : f.status === 'rejected' ? 'danger' : 'warning'}>
                        {f.status}
                      </Badge>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">{f.message}</p>
                    <div className="mt-2 flex gap-2">
                      <Button size="sm" variant="secondary" onClick={() => moderate(f.id, 'approved')}>
                        {t.mod.approve}
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => moderate(f.id, 'rejected')}>
                        {t.mod.reject}
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}

      {tab === 'templates' && (
        <Card>
          <CardHeader>
            <CardTitle>{t.mod.whatsappReminder}</CardTitle>
          </CardHeader>
          <CardContent>
            <Textarea rows={5} value={templateBody} onChange={(e) => setTemplateBody(e.target.value)} />
            <p className="mt-2 text-xs text-muted-foreground">
              {'Use {name}, {amount}, {clinic} as placeholders. WhatsApp opens an editable prefilled message.'}
            </p>
            <Button className="mt-3" onClick={saveTemplate} loading={saving}>
              <Save className="h-4 w-4" /> {t.mod.save}
            </Button>
          </CardContent>
        </Card>
      )}

      {tab === 'audit' && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <History className="h-4 w-4 text-primary" /> {t.mod.reports}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {audits.length === 0 ? (
              <EmptyState icon={History} title={t.mod.noResults} tone="navy" />
            ) : (
              <ul className="space-y-1.5 text-sm">
                {audits.map((a) => (
                  <li key={a.id} className="flex items-center justify-between rounded-lg bg-muted/60 px-3 py-2">
                    <span>
                      <span className="font-medium">{a.action}</span> · {a.entity}
                      {a.details ? ` · ${a.details}` : ''}
                    </span>
                    <span className="text-xs text-muted-foreground">{formatTs(a.createdAt, locale)}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
