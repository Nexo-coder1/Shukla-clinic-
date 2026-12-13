import { useState } from 'react'
import { Link } from 'react-router-dom'
import { addDoc, collection, serverTimestamp } from 'firebase/firestore'
import { CalendarCheck, Clock, MapPin, Phone, Pill, ShieldCheck, Stethoscope, Activity } from 'lucide-react'
import { z } from 'zod'
import { db, isFirebaseConfigured } from '@/lib/firebase'
import { useLanguage } from '@/i18n/LanguageProvider'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Input, Label, FieldError } from '@/components/ui/Input'
import { IconTile } from '@/components/ui/IconTile'
import { LanguageToggle, ThemeToggle } from '@/components/layout/Toggles'
import { Logo } from '@/components/layout/Logo'
import { useToast } from '@/components/ui/Toast'

const bookingSchema = z.object({
  name: z.string().trim().min(2),
  phone: z.string().trim().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit mobile number'),
  date: z.string().min(1),
})

export default function PublicHome() {
  const { t } = useLanguage()
  const { notify } = useToast()
  const [form, setForm] = useState({ name: '', phone: '', date: '' })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState(false)

  async function handleBook(e: React.FormEvent) {
    e.preventDefault()
    const parsed = bookingSchema.safeParse(form)
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {}
      for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0])] = issue.message
      setErrors(fieldErrors)
      return
    }
    setErrors({})
    if (!isFirebaseConfigured || !db) {
      notify(t.common.notConfigured, 'warning')
      return
    }
    setSubmitting(true)
    try {
      await addDoc(collection(db, 'appointments'), {
        patientName: parsed.data.name,
        phone: parsed.data.phone,
        requestedDate: parsed.data.date,
        source: 'online',
        status: 'requested',
        createdAt: serverTimestamp(),
      })
      notify(t.public.requestSent, 'success')
      setForm({ name: '', phone: '', date: '' })
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to submit', 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const services = [
    { icon: Stethoscope, tone: 'green' as const, title: t.public.consultation, desc: t.public.consultationDesc },
    { icon: Pill, tone: 'rose' as const, title: t.public.pharmacy, desc: t.public.pharmacyDesc },
    { icon: ShieldCheck, tone: 'violet' as const, title: t.public.records, desc: t.public.recordsDesc },
  ]

  return (
    <div className="min-h-dvh bg-background">
      <header className="sticky top-0 z-20 border-b border-border bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Logo />
          <div className="flex items-center gap-2">
            <LanguageToggle />
            <ThemeToggle />
            <Link to="/staff-access">
              <Button variant="secondary" size="sm">
                {t.public.staffAccess}
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
          <div className="grid items-center gap-10 lg:grid-cols-2">
            <div className="animate-fade-up">
              <span className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
                <Activity className="h-3.5 w-3.5" />
                {t.common.doctor}
              </span>
              <h1 className="mt-4 text-3xl font-semibold leading-tight tracking-tight text-foreground sm:text-4xl lg:text-5xl">
                {t.public.heroTitle}
              </h1>
              <p className="mt-4 max-w-lg text-base leading-relaxed text-muted-foreground">
                {t.public.heroSubtitle}
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <a href="#book">
                  <Button size="lg">
                    <CalendarCheck className="h-4 w-4" />
                    {t.public.bookAppointment}
                  </Button>
                </a>
                <Link to="/patient-access">
                  <Button size="lg" variant="outline">
                    {t.nav.prescriptions}
                  </Button>
                </Link>
              </div>
            </div>

            <Card className="animate-fade-up p-6 [animation-delay:80ms]">
              <div className="flex items-center gap-3">
                <IconTile icon={MapPin} tone="blue" size="lg" />
                <div>
                  <p className="text-sm font-medium text-foreground">{t.common.doctor}</p>
                  <p className="text-sm text-muted-foreground">{t.common.location}</p>
                </div>
              </div>
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl bg-muted/60 p-3">
                  <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                    <Clock className="h-3.5 w-3.5" /> {t.public.timings}
                  </p>
                  <p className="mt-1 text-sm font-medium text-foreground">09:00 – 14:00</p>
                  <p className="text-sm font-medium text-foreground">17:00 – 20:00</p>
                </div>
                <div className="rounded-xl bg-muted/60 p-3">
                  <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                    <Phone className="h-3.5 w-3.5" /> {t.public.contact}
                  </p>
                  <p className="mt-1 text-sm font-medium text-foreground">—</p>
                  <p className="text-xs text-muted-foreground">{t.public.address}</p>
                </div>
              </div>
            </Card>
          </div>
        </section>

        {/* Services */}
        <section className="mx-auto max-w-6xl px-4 pb-14 sm:px-6">
          <h2 className="mb-5 text-xl font-semibold text-foreground">{t.public.services}</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            {services.map((s) => (
              <Card key={s.title} className="hover-lift p-5">
                <IconTile icon={s.icon} tone={s.tone} size="lg" />
                <h3 className="mt-4 text-base font-semibold text-foreground">{s.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{s.desc}</p>
              </Card>
            ))}
          </div>
        </section>

        {/* Booking */}
        <section id="book" className="mx-auto max-w-3xl px-4 pb-20 sm:px-6">
          <Card className="p-6 sm:p-8">
            <h2 className="text-xl font-semibold text-foreground">{t.public.bookOnline}</h2>
            <form className="mt-5 grid gap-4 sm:grid-cols-2" onSubmit={handleBook} noValidate>
              <div className="sm:col-span-2">
                <Label htmlFor="name">{t.public.yourName}</Label>
                <Input
                  id="name"
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder={t.public.yourName}
                />
                <FieldError>{errors.name}</FieldError>
              </div>
              <div>
                <Label htmlFor="phone">{t.public.yourPhone}</Label>
                <Input
                  id="phone"
                  inputMode="numeric"
                  value={form.phone}
                  onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                  placeholder="9876543210"
                />
                <FieldError>{errors.phone}</FieldError>
              </div>
              <div>
                <Label htmlFor="date">{t.public.preferredDate}</Label>
                <Input
                  id="date"
                  type="date"
                  value={form.date}
                  onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
                />
                <FieldError>{errors.date}</FieldError>
              </div>
              <div className="sm:col-span-2">
                <Button type="submit" fullWidth loading={submitting}>
                  {t.public.requestSlot}
                </Button>
              </div>
            </form>
          </Card>
        </section>
      </main>

      <footer className="border-t border-border py-6">
        <div className="mx-auto max-w-6xl px-4 text-center text-xs text-muted-foreground sm:px-6">
          {t.common.appName} · {t.common.location}
        </div>
      </footer>
    </div>
  )
}
