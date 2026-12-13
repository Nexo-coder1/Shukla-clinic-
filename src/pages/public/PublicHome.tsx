import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  CalendarCheck,
  Clock,
  MapPin,
  Phone,
  Pill,
  ShieldCheck,
  Stethoscope,
  Activity,
  Star,
  ArrowRight,
  DoorClosed,
  CheckCircle2,
  Ticket,
} from 'lucide-react'
import { z } from 'zod'
import { useLanguage } from '@/i18n/LanguageProvider'
import { useClinicSettings } from '@/services/settings'
import { useCollection } from '@/hooks/useCollection'
import { useDoc } from '@/hooks/useDoc'
import { bookOnlineAppointment, suggestSlots } from '@/services/appointments'
import { todayStr } from '@/lib/firestore'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Input, Label, FieldError } from '@/components/ui/Input'
import { IconTile } from '@/components/ui/IconTile'
import { LanguageToggle, ThemeToggle } from '@/components/layout/Toggles'
import { Logo } from '@/components/layout/Logo'
import { useToast } from '@/components/ui/Toast'
import { FeedbackForm } from '@/components/public/FeedbackForm'
import { formatDate } from '@/lib/utils'
import type { Appointment, DoctorStatus, Feedback, QueueStats } from '@/types/models'

const bookingSchema = z.object({
  name: z.string().trim().min(2),
  phone: z.string().trim().regex(/^[6-9]\d{9}$/),
  date: z.string().min(1),
  slot: z.string().min(1),
})

type Booked = { tokenNumber: number; date: string; slot: string; name: string; queueTokenId: string }

export default function PublicHome() {
  const { t, locale } = useLanguage()
  const { notify } = useToast()
  const { settings } = useClinicSettings()
  const today = todayStr()

  const [form, setForm] = useState({ name: '', phone: '', date: today })
  const [slot, setSlot] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState(false)
  const [booked, setBooked] = useState<Booked | null>(null)

  const { data: reviews } = useCollection<Feedback>('feedback', {
    wheres: [['status', '==', 'approved']],
    orderBy: [['createdAt', 'desc']],
    limitTo: 6,
  })

  const { data: doctorStatus } = useDoc<DoctorStatus>('doctorStatus', 'current')
  const { data: stats } = useDoc<QueueStats>('queueStats', today)

  const { data: dayAppointments } = useCollection<Appointment>('appointments', {
    wheres: [['date', '==', form.date]],
  })
  const slots = useMemo(() => suggestSlots(dayAppointments), [dayAppointments])
  const morningSlots = slots.filter((s) => s.period === 'morning')
  const eveningSlots = slots.filter((s) => s.period === 'evening')

  const state = doctorStatus?.state ?? 'closed'
  const running = state === 'available' || state === 'in-consultation'
  const headline = running
    ? t.public.doctorNowRunning
    : state === 'closed'
      ? t.public.doctorNowClosed
      : t.public.doctorNowPaused
  const StatusIcon = running ? CheckCircle2 : state === 'closed' ? DoorClosed : Clock
  const statusTone = running
    ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
    : state === 'closed'
      ? 'bg-muted text-muted-foreground'
      : 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
  const dotTone = running ? 'bg-emerald-500' : state === 'closed' ? 'bg-muted-foreground' : 'bg-amber-500'
  const stateLabel =
    state === 'available'
      ? t.mod.available
      : state === 'in-consultation'
        ? t.mod.inConsultation
        : state === 'break'
          ? t.mod.onBreak
          : state === 'unavailable'
            ? t.mod.unavailable
            : t.mod.closed

  async function handleBook(e: React.FormEvent) {
    e.preventDefault()
    const parsed = bookingSchema.safeParse({ ...form, slot })
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {}
      for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0])] = issue.message
      if (fieldErrors.slot) fieldErrors.slot = t.public.selectSlot
      setErrors(fieldErrors)
      return
    }
    setErrors({})
    setSubmitting(true)
    try {
      const result = await bookOnlineAppointment({
        patientName: parsed.data.name,
        phone: parsed.data.phone,
        date: parsed.data.date,
        slot: parsed.data.slot,
      })
      setBooked({
        tokenNumber: result.tokenNumber,
        date: parsed.data.date,
        slot: parsed.data.slot,
        name: parsed.data.name,
        queueTokenId: result.queueTokenId,
      })
      notify(t.public.tokenBooked, 'success')
      setForm({ name: '', phone: '', date: today })
      setSlot('')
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
  const doctorPhoto = settings.doctorPhotoUrl || '/demo-doctor.svg'

  return (
    <div className="min-h-dvh bg-background">
      <header className="sticky top-0 z-20 border-b border-border bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Logo />
          <div className="flex items-center gap-1.5 sm:gap-2">
            <LanguageToggle />
            <ThemeToggle />
            <Link to="/staff-access">
              <Button variant="secondary" size="sm">
                <span className="hidden sm:inline">{t.public.staffAccess}</span>
                <span className="sm:hidden">Staff</span>
              </Button>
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

            {/* Big, bold doctor status card */}
            <Card className="animate-fade-up relative overflow-hidden rounded-[2rem] p-6 [animation-delay:80ms] sm:p-8">
              <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-primary/10 blur-2xl" />
              <div className="pointer-events-none absolute -bottom-20 -left-10 h-44 w-44 rounded-full bg-accent/20 blur-2xl" />
              <div className="relative">
                <div className="flex items-center gap-4">
                  <img
                    src={doctorPhoto}
                    alt={settings.doctorName}
                    className="h-24 w-24 shrink-0 rounded-[1.5rem] border-4 border-card object-cover shadow-soft sm:h-28 sm:w-28"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-xl font-semibold text-foreground sm:text-2xl">{settings.doctorName}</p>
                    {settings.qualifications && (
                      <p className="truncate text-sm text-muted-foreground">{settings.qualifications}</p>
                    )}
                    <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-primary">
                      <span className={`h-2 w-2 animate-pulse rounded-full ${dotTone}`} /> {t.public.liveNow}
                    </p>
                  </div>
                </div>

                <div className={`mt-5 flex items-center gap-3 rounded-2xl p-4 ${statusTone}`}>
                  <StatusIcon className="h-8 w-8 shrink-0" strokeWidth={2.2} />
                  <div className="min-w-0">
                    <p className="text-lg font-bold leading-tight sm:text-xl">{headline}</p>
                    <p className="text-xs opacity-80">{stateLabel} · {t.public.doctorStatusSub}</p>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-2xl bg-muted/60 p-3">
                    <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{t.mod.currentToken}</p>
                    <p className="mt-1 text-lg font-bold text-foreground">{stats?.currentToken ? `#${stats.currentToken}` : '—'}</p>
                  </div>
                  <div className="rounded-2xl bg-muted/60 p-3">
                    <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{t.mod.patientsAhead}</p>
                    <p className="mt-1 text-lg font-bold text-foreground">{stats?.waiting ?? 0}</p>
                  </div>
                  <div className="rounded-2xl bg-muted/60 p-3">
                    <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{t.public.timings}</p>
                    <p className="mt-1 text-sm font-semibold leading-tight text-foreground">{settings.timings?.morning || '—'}</p>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5"><MapPin className="h-4 w-4" /> {settings.location}</span>
                  {settings.phone && (
                    <span className="inline-flex items-center gap-1.5"><Phone className="h-4 w-4" /> {settings.phone}</span>
                  )}
                </div>
              </div>
            </Card>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-14 sm:px-6">
          <h2 className="mb-5 text-xl font-semibold text-foreground">{t.public.services}</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            {services.map((s) => (
              <Card key={s.title} className="hover-lift rounded-[1.75rem] p-6">
                <IconTile icon={s.icon} tone={s.tone} size="lg" />
                <h3 className="mt-4 text-base font-semibold text-foreground">{s.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{s.desc}</p>
              </Card>
            ))}
          </div>
        </section>

        {(settings.qualifications || settings.about || settings.experience) && (
          <section className="mx-auto max-w-6xl px-4 pb-14 sm:px-6">
            <Card className="rounded-[1.75rem] p-6 sm:p-8">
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
                <img key={idx} src={url} alt="" className="h-36 w-full rounded-2xl object-cover" loading="lazy" />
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
          <Card className="flex flex-col items-start justify-between gap-4 rounded-[1.75rem] p-5 sm:flex-row sm:items-center">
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
                <Card key={r.id} className="rounded-[1.5rem] p-5">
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
          {booked ? (
            <div className="animate-fade-up overflow-hidden rounded-[2rem] border border-primary/20 bg-gradient-to-br from-primary/10 via-card to-accent/15 p-6 text-center sm:p-10">
              <img
                src={doctorPhoto}
                alt={settings.doctorName}
                className="mx-auto h-20 w-20 rounded-3xl border-4 border-card object-cover shadow-soft"
              />
              <div className="mx-auto mt-4 inline-flex items-center gap-2 rounded-full bg-emerald-500/10 px-4 py-1.5 text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="h-4 w-4" /> {t.public.tokenBooked}
              </div>
              <p className="mt-4 text-sm font-medium text-muted-foreground">{t.public.yourTokenNumber}</p>
              <p className="text-6xl font-black tracking-tight text-primary sm:text-7xl">#{booked.tokenNumber}</p>
              <p className="mt-1 text-lg font-semibold text-foreground">{booked.name}</p>
              <div className="mx-auto mt-4 flex max-w-sm flex-wrap items-center justify-center gap-2 text-sm">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-card px-3 py-1.5 font-medium text-foreground shadow-soft">
                  <CalendarCheck className="h-4 w-4 text-primary" /> {formatDate(booked.date, locale)}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-card px-3 py-1.5 font-medium text-foreground shadow-soft">
                  <Clock className="h-4 w-4 text-primary" /> {booked.slot}
                </span>
              </div>
              <p className="mx-auto mt-4 max-w-sm text-sm text-muted-foreground">{t.public.tokenBookedDesc}</p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
                <Link to={`/track/${booked.queueTokenId}`}>
                  <Button>
                    <Activity className="h-4 w-4" /> {t.mod.liveQueue}
                  </Button>
                </Link>
                <Button variant="secondary" onClick={() => setBooked(null)}>
                  <Ticket className="h-4 w-4" /> {t.public.bookAnother}
                </Button>
              </div>
            </div>
          ) : (
            <Card className="rounded-[2rem] p-6 sm:p-8">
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
                  <Input
                    id="date"
                    type="date"
                    min={today}
                    value={form.date}
                    onChange={(e) => {
                      setForm((f) => ({ ...f, date: e.target.value }))
                      setSlot('')
                    }}
                  />
                  <FieldError>{errors.date}</FieldError>
                </div>

                <div className="sm:col-span-2">
                  <Label>{t.public.chooseTime}</Label>
                  {(['morning', 'evening'] as const).map((period) => {
                    const group = period === 'morning' ? morningSlots : eveningSlots
                    return (
                      <div key={period} className="mt-3">
                        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                          {period === 'morning' ? t.public.morning : t.public.evening}
                        </p>
                        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                          {group.map((s) => {
                            const full = s.remaining === 0
                            const selected = slot === s.slot
                            return (
                              <button
                                key={s.slot}
                                type="button"
                                disabled={full}
                                onClick={() => setSlot(s.slot)}
                                className={`rounded-xl border px-2 py-2 text-sm font-semibold transition-all ${
                                  selected
                                    ? 'border-primary-strong bg-primary-strong text-primary-foreground shadow-soft'
                                    : full
                                      ? 'cursor-not-allowed border-border bg-muted/40 text-muted-foreground/50 line-through'
                                      : 'border-border bg-card text-foreground hover:border-primary/50 hover:bg-primary/5'
                                }`}
                              >
                                {s.slot}
                                {full && <span className="block text-[10px] font-medium no-underline">{t.public.slotFull}</span>}
                              </button>
                            )
                          })}
                        </div>
                      </div>
                    )
                  })}
                  <FieldError>{errors.slot}</FieldError>
                </div>

                <div className="sm:col-span-2">
                  <Button type="submit" size="lg" fullWidth loading={submitting}>
                    <Ticket className="h-4 w-4" /> {t.public.bookGetToken}
                  </Button>
                  <p className="mt-2 text-center text-xs text-muted-foreground">{t.public.walkInNote}</p>
                </div>
              </form>
            </Card>
          )}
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
