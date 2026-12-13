import { useState } from 'react'
import { useLanguage } from '@/i18n/LanguageProvider'
import { useToast } from '@/components/ui/Toast'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Input, Label, Select } from '@/components/ui/Input'
import { formatCurrency } from '@/lib/utils'
import { recordPayment } from '@/services/billing'
import type { Bill } from '@/types/models'

export function PaymentModal({
  bill,
  open,
  onClose,
  onPaid,
}: {
  bill: Bill
  open: boolean
  onClose: () => void
  onPaid?: () => void
}) {
  const { t, locale } = useLanguage()
  const { notify } = useToast()
  const [amount, setAmount] = useState(String(bill.balance))
  const [method, setMethod] = useState<'cash' | 'upi'>('cash')
  const [reference, setReference] = useState('')
  const [saving, setSaving] = useState(false)

  async function submit() {
    try {
      setSaving(true)
      await recordPayment({ billId: bill.id, amount: Number(amount), method, reference })
      notify(t.mod.saved, 'success')
      onPaid?.()
      onClose()
    } catch (e) {
      notify(e instanceof Error ? e.message : t.mod.somethingWrong, 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t.mod.recordPayment}
      description={`${bill.number} · ${formatCurrency(bill.balance, locale)}`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>{t.common.cancel}</Button>
          <Button onClick={submit} loading={saving}>{t.mod.save}</Button>
        </>
      }
    >
      <div className="space-y-4">
        <div>
          <Label>{t.mod.amount}</Label>
          <Input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} />
        </div>
        <div>
          <Label>{t.mod.status}</Label>
          <Select value={method} onChange={(e) => setMethod(e.target.value as 'cash' | 'upi')}>
            <option value="cash">{t.mod.cash}</option>
            <option value="upi">{t.mod.upi}</option>
          </Select>
        </div>
        <div>
          <Label>{t.mod.reference}</Label>
          <Input value={reference} onChange={(e) => setReference(e.target.value)} placeholder="UTR / note" />
        </div>
      </div>
    </Modal>
  )
}
