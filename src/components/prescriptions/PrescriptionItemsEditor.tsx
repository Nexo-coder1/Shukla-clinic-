import { useMemo } from 'react'
import { Plus, Trash2, Mic, Square } from 'lucide-react'
import { useLanguage } from '@/i18n/LanguageProvider'
import { useCollection } from '@/hooks/useCollection'
import { useSpeech } from '@/hooks/useSpeech'
import { Button } from '@/components/ui/Button'
import { Input, Select } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { medicineLabel } from '@/services/medicines'
import type { Medicine, PrescriptionItem } from '@/types/models'

const frequencies = ['1-0-0', '0-0-1', '1-0-1', '1-1-1', '1-1-0', 'SOS']

export function PrescriptionItemsEditor({
  items,
  onChange,
  onDictate,
}: {
  items: PrescriptionItem[]
  onChange: (items: PrescriptionItem[]) => void
  onDictate?: (text: string) => void
}) {
  const { t, locale } = useLanguage()
  const { data: medicines } = useCollection<Medicine>('medicines', {
    orderBy: [['name', 'asc']],
    limitTo: 1000,
  })

  const options = useMemo(() => medicines.map((m) => ({ id: m.id, label: medicineLabel(m), price: m.defaultPrice })), [medicines])

  const speech = useSpeech(locale === 'hi-IN' ? 'hi-IN' : 'en-IN', (text) => onDictate?.(text))

  function update(index: number, patch: Partial<PrescriptionItem>) {
    onChange(items.map((it, i) => (i === index ? { ...it, ...patch } : it)))
  }

  function add() {
    onChange([...items, { name: '', dosage: '', frequency: '', duration: '', beforeFood: '', quantity: 1 }])
  }

  function remove(index: number) {
    onChange(items.filter((_, i) => i !== index))
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium">{t.mod.addMedicine}</p>
        <div className="flex gap-2">
          {speech.supported && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => (speech.listening ? speech.stop() : speech.start())}
            >
              {speech.listening ? <Square className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
              {speech.listening ? t.mod.stop : t.mod.listen}
            </Button>
          )}
          <Button type="button" size="sm" variant="secondary" onClick={add}>
            <Plus className="h-3.5 w-3.5" /> {t.mod.addMedicine}
          </Button>
        </div>
      </div>

      {items.length === 0 && <p className="rounded-xl bg-muted/60 p-3 text-sm text-muted-foreground">—</p>}

      {items.map((item, index) => (
        <div key={index} className="rounded-xl border border-border p-3">
          <div className="mb-2 flex gap-2">
            <div className="flex-1">
              <Input
                list="medicine-options"
                value={item.name}
                placeholder={t.mod.itemName}
                onChange={(e) => {
                  const match = options.find((o) => o.label === e.target.value)
                  update(index, {
                    name: e.target.value,
                    medicineId: match?.id,
                    price: match ? match.price : item.price,
                  })
                }}
              />
            </div>
            <Button type="button" variant="ghost" size="icon" onClick={() => remove(index)} aria-label={t.common.delete}>
              <Trash2 className="h-4 w-4 text-danger" />
            </Button>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            <Input
              value={item.dosage}
              placeholder={t.mod.dosage}
              onChange={(e) => update(index, { dosage: e.target.value })}
            />
            <Input
              list="frequency-options"
              value={item.frequency}
              placeholder={t.mod.frequency}
              onChange={(e) => update(index, { frequency: e.target.value })}
            />
            <Input
              value={item.duration}
              placeholder={t.mod.duration}
              onChange={(e) => update(index, { duration: e.target.value })}
            />
            <Select
              value={item.beforeFood ?? ''}
              onChange={(e) => update(index, { beforeFood: e.target.value as PrescriptionItem['beforeFood'] })}
            >
              <option value="">—</option>
              <option value="before">{t.mod.beforeFood}</option>
              <option value="after">{t.mod.afterFood}</option>
            </Select>
            <Input
              inputMode="numeric"
              value={item.quantity ?? ''}
              placeholder={t.mod.quantity}
              onChange={(e) => update(index, { quantity: Number(e.target.value) || 0 })}
            />
          </div>
        </div>
      ))}

      <datalist id="medicine-options">
        {options.map((o) => (
          <option key={o.id} value={o.label} />
        ))}
      </datalist>
      <datalist id="frequency-options">
        {frequencies.map((f) => (
          <option key={f} value={f} />
        ))}
      </datalist>
      {speech.supported && <p className="text-xs text-muted-foreground">{t.mod.voiceHint}</p>}
    </div>
  )
}

export function DictationTextarea({
  value,
  onChange,
  rows = 3,
  placeholder,
}: {
  value: string
  onChange: (v: string) => void
  rows?: number
  placeholder?: string
}) {
  const { t, locale } = useLanguage()
  const speech = useSpeech(locale === 'hi-IN' ? 'hi-IN' : 'en-IN', (text) =>
    onChange(value ? `${value} ${text}` : text),
  )
  return (
    <div>
      <Textarea rows={rows} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      {speech.supported && (
        <div className="mt-1.5 flex items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => (speech.listening ? speech.stop() : speech.start())}
          >
            {speech.listening ? <Square className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
            {speech.listening ? t.mod.stop : t.mod.listen}
          </Button>
          <span className="text-xs text-muted-foreground">{t.mod.voiceHint}</span>
        </div>
      )}
    </div>
  )
}
