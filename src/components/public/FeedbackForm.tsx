import { useState } from 'react'
import { Star, Send } from 'lucide-react'
import { useLanguage } from '@/i18n/LanguageProvider'
import { useToast } from '@/components/ui/Toast'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Input, Label } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { cn } from '@/lib/utils'
import { createDoc } from '@/lib/firestore'
import { isFirebaseConfigured } from '@/lib/firebase'

export function FeedbackForm() {
  const { t } = useLanguage()
  const { notify } = useToast()
  const [name, setName] = useState('')
  const [message, setMessage] = useState('')
  const [rating, setRating] = useState(5)
  const [saving, setSaving] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim() || !message.trim()) {
      notify(t.mod.required, 'warning')
      return
    }
    if (!isFirebaseConfigured) {
      notify(t.common.notConfigured, 'warning')
      return
    }
    try {
      setSaving(true)
      await createDoc('feedback', { name: name.trim(), rating, message: message.trim(), status: 'pending' })
      notify(t.mod.feedbackThanks, 'success')
      setName('')
      setMessage('')
      setRating(5)
    } catch (err) {
      notify(err instanceof Error ? err.message : t.mod.somethingWrong, 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card className="p-6">
      <h2 className="text-lg font-semibold text-foreground">{t.mod.feedbackTitle}</h2>
      <form className="mt-4 space-y-4" onSubmit={submit} noValidate>
        <div className="flex items-center gap-1">
          {Array.from({ length: 5 }).map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setRating(i + 1)}
              aria-label={`${i + 1} star`}
              className="press"
            >
              <Star
                className={cn(
                  'h-6 w-6 transition-colors',
                  i < rating ? 'fill-amber-400 text-amber-400' : 'text-muted-foreground/40',
                )}
              />
            </button>
          ))}
        </div>
        <div>
          <Label>{t.mod.patientName}</Label>
          <Input value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div>
          <Label>{t.mod.feedbackMessage}</Label>
          <Textarea rows={3} value={message} onChange={(e) => setMessage(e.target.value)} />
        </div>
        <Button type="submit" loading={saving}>
          <Send className="h-4 w-4" /> {t.mod.submitFeedback}
        </Button>
      </form>
    </Card>
  )
}
