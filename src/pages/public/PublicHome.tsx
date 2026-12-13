import { useState } from 'react'
import { Link } from 'react-router-dom'
import { addDoc, collection, serverTimestamp } from 'firebase/firestore'
import { CalendarCheck, Clock, MapPin, Phone, Pill, ShieldCheck, Stethoscope, Activity, Star, ArrowRight } from 'lucide-react'
import { z } from 'zod'
import { db, isFirebaseConfigured } from '@/lib/firebase'
import { useLanguage } from '@/i18n/LanguageProvider'
import { useClinicSettings } from '@/services/settings'
import { useCollection } from '@/hooks/useCollection'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Input, Label, FieldError } from '@/components/ui/Input'
import { IconTile } from '@/components/ui/IconTile'
import { LanguageToggle, ThemeToggle } from '@/components/layout/Toggles'
import { Logo } from '@/components/layout/Logo'
import { useToast } from '@/components/ui/Toast'
import { FeedbackForm } from '@/components/public/FeedbackForm'
import { formatDate } from '@/lib/utils'
import type { Feedback } from '@/types/models'

const bookingSchema = z.object({
  name: z.string().trim().min(2),
  phone: z.string().trim().regex(/^[6-9]\d{9}$/),
  date: z.string().min(1),
})

export default function PublicHome() {
  const { t, locale } = useLanguage()
  const { notify } = useToast()
  const { settings } = useClinicSettings()
  const [form, setForm] = useState({ name: '', phone: '', date: '' })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState(false)

  const { data: reviews } = useCollection<Feedback>('feedback', {
    wheres: [['status', '==', 'approved']],
    orderBy: [['createdAt', 'desc']],
    limitTo: 6,
  })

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
        date: parsed.data.date,
        source: 'online',
        status: 'requested',
        createdAt: serverTimestamp(),
      })
      notify(t.public.requestSent, 'success')
      setForm({ name: '', phone: '', date: '' })
    } catch (err) {
      notify(err instanceof Error ? err.message : t.mod.somethingWrong, 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const services = [
    { icon: Stethoscope, tone: 'green' as const, title: t.public.consultation, desc: t.public.consultationDesc },
    { icon: Pill, tone: 'rose' as const, title: t.public.pharmacy, desc: t.public.pharmacyDesc },
    { icon: ShieldCheck, tone: 'violet' as const, title: t.public.records, desc: t.public.recordsDesc },
  ]

  const gallery = settings.gallery ?? []

  return (
    <div className="min-h-dvh bg-background">
      <header className="sticky top-0 z-20 border-b border-border bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Logo />
          <div className="flex items-center gap-2">
            <LanguageToggle />
            <ThemeToggle />
            <Link to="/staff-access">
              <Button variant="secondary" size="sm">{t.public.staffAccess}</Button>
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
          <div className="grid items-center gap-10 lg:grid-cols-2">
            <div className="animate-fade-up">
              <span className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
                <Activity className="h-3.5 w-3.5" /> {settings.doctorName}
              </span>
              <h1 className="mt-4 text-3xl font-semibold leading-tight tracking-tight text-foreground sm:text-4xl lg:text-5xl">
                {t.public.heroTitle}
              </h1>
              <p className="mt-4 max-w-lg text-base leading-relaxed text-muted-foreground">{t.public.heroSubtitle}</p>
              <div className="mt-7 flex flex-wrap gap-3">
                <a href="#book">
                  <Button size="lg">
                    <CalendarCheck className="h-4 w-4" /> {t.public.bookAppointment}
                  </Button>
                </a>
                <Link to="/live-queue">
                  <Button size="lg" variant="outline">
                    <Activity className="h-4 w-4" /> {t.mod.liveQueue}
                  </Button>
                </Link>
              </div>
            </div>

            <Card className="animate-fade-up p-6 [animation-delay:80ms]">
              <div className="flex items-center gap-3">
                {settings.doctorPhotoUrl ? (
                  <img src={settings.doctorPhotoUrl} alt={settings.doctorName} className="h-14 w-14 rounded-2xl object-cover" />
                ) : (
                  <IconTile icon={MapPin} tone="blue" size="lg" />
                )}
                <div>
                  <p className="text-sm font-medium text-foreground">{settings.doctorName}</p>
                  <p className="text-sm text-muted-foreground">{settings.location}</p>
                </div>
              </div>
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl bg-muted/60 p-3">
                  <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                    <Clock className="h-3.5 w-3.5" /> {t.public.timings}
                  </p>
                  <p className="mt-1 text-sm font-medium text-foreground">{settings.timings?.morning || '—'}</p>
                  <p className="text-sm font-medium text-foreground">{settings.timings?.evening || '—'}</p>
                </div>
                <div className="rounded-xl bg-muted/60 p-3">
                  <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                    <Phone className="h-3.5 w-3.5" /> {t.public.contact}
                  </p>
                  <p className="mt-1 text-sm font-medium text-foreground">{settings.phone || '—'}</p>
                  <p className="text-xs text-muted-foreground">{t.public.address}</p>
                </div>
              </div>
            </Card>
          </div>
        </section>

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

        {(settings.qualifications || settings.about || settings.experience) && (
          <section className="mx-auto max-w-6xl px-4 pb-14 sm:px-6">
            <Card className="p-6 sm:p-8">
              <h2 className="text-xl font-semibold text-foreground">{t.mod.aboutDoctor}</h2>
              <p className="mt-2 text-sm text-muted-foreground">{settings.about}</p>
              <div className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
                {settings.qualifications && (
                  <div><p className="text-xs text-muted-foreground">Qualifications</p><p className="font-medium">{settings.qualifications}</p></div>
                )}
                {settings.registrationNo && (
                  <div><p className="text-xs text-muted-foreground">Registration</p><p className="font-medium">{settings.registrationNo}</p></div>
                )}
                {settings.experience && (
                  <div><p className="text-xs text-muted-foreground">Experience</p><p className="font-medium">{settings.experience}</p></div>
                )}
              </div>
            </Card>
          </section>
        )}

        {gallery.length > 0 && (
          <section className="mx-auto max-w-6xl px-4 pb-14 sm:px-6">
            <h2 className="mb-5 text-xl font-semibold text-foreground">{t.mod.galleryTitle}</h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {gallery.map((url, idx) => (
                <img key={idx} src={url} alt="" className="h-36 w-full rounded-xl object-cover" loading="lazy" />
              ))}
            </div>
          </section>
        )}

        <section className="mx-auto max-w-6xl px-4 pb-14 sm:px-6">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-xl font-semibold text-foreground">{t.mod.liveQueueTitle}</h2>
            <Link to="/live-queue" className="inline-flex items-center gap-1 text-sm font-medium text-primary">
              {t.mod.view} <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <Card className="flex flex-col items-start justify-between gap-4 p-5 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <IconTile icon={Activity} tone="teal" size="lg" />
              <div>
                <p className="font-medium text-foreground">{t.mod.liveQueueTitle}</p>
                <p className="text-sm text-muted-foreground">{t.mod.queueUpdated}</p>
              </div>
            </div>
            <Link to="/live-queue">
              <Button variant="secondary">{t.mod.liveQueue}</Button>
            </Link>
          </Card>
        </section>

        {reviews.length > 0 && (
          <section className="mx-auto max-w-6xl px-4 pb-14 sm:px-6">
            <h2 className="mb-5 text-xl font-semibold text-foreground">{t.mod.feedback}</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {reviews.map((r) => (
                <Card key={r.id} className="p-5">
                  <div className="flex items-center gap-1">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star key={i} className={i < r.rating ? 'h-3.5 w-3.5 fill-amber-400 text-amber-400' : 'h-3.5 w-3.5 text-muted-foreground/40'} />
                    ))}
                  </div>
                  <p className="mt-2 text-sm text-foreground">{r.message}</p>
                  <p className="mt-2 text-xs text-muted-foreground">— {r.name}</p>
                </Card>
              ))}
            </div>
          </section>
        )}

        <section id="book" className="mx-auto max-w-3xl px-4 pb-14 sm:px-6">
          <Card className="p-6 sm:p-8">
            <h2 className="text-xl font-semibold text-foreground">{t.public.bookOnline}</h2>
            <form className="mt-5 grid gap-4 sm:grid-cols-2" onSubmit={handleBook} noValidate>
              <div className="sm:col-span-2">
                <Label htmlFor="name">{t.public.yourName}</Label>
                <Input id="name" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
                <FieldError>{errors.name}</FieldError>
              </div>
              <div>
                <Label htmlFor="phone">{t.public.yourPhone}</Label>
                <Input id="phone" inputMode="numeric" value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} placeholder="9876543210" />
                <FieldError>{errors.phone}</FieldError>
              </div>
              <div>
                <Label htmlFor="date">{t.public.preferredDate}</Label>
                <Input id="date" type="date" value={form.date} onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))} />
                <FieldError>{errors.date}</FieldError>
              </div>
              <div className="sm:col-span-2">
                <Button type="submit" fullWidth loading={submitting}>{t.public.requestSlot}</Button>
              </div>
            </form>
          </Card>
        </section>

        <section className="mx-auto max-w-3xl px-4 pb-20 sm:px-6">
          <FeedbackForm />
        </section>
      </main>

      <footer className="border-t border-border py-6">
        <div className="mx-auto max-w-6xl px-4 text-center text-xs text-muted-foreground sm:px-6">
          {settings.name} · {settings.location} · {formatDate(new Date(), locale)}
        </div>
      </footer>
    </div>
  )
}
