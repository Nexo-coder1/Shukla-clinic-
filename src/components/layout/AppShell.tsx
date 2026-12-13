import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { LogOut, Menu, X, ChevronRight } from 'lucide-react'
import { useAuth } from '@/auth/AuthProvider'
import { useLanguage } from '@/i18n/LanguageProvider'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/Button'
import { IconTile } from '@/components/ui/IconTile'
import { Logo } from './Logo'
import { LanguageToggle, ThemeToggle } from './Toggles'
import { groupTitle, navGroups } from './navConfig'
import { DemoBanner } from './DemoBanner'

export function AppShell({ basePath }: { basePath: string }) {
  const { user, signOut } = useAuth()
  const { t, language } = useLanguage()
  const location = useLocation()
  const navigate = useNavigate()
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => {
    setMobileOpen(false)
  }, [location.pathname])

  const role = user?.role
  const groups = navGroups
    .map((g) => ({ ...g, items: g.items.filter((i) => (role ? i.roles.includes(role) : false)) }))
    .filter((g) => g.items.length > 0)

  const roleLabel = role ? t.roles[role] : ''

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between px-5">
        <Logo />
        <button
          className="press rounded-lg p-1.5 text-muted-foreground hover:bg-muted lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-label={t.common.close}
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-3 pb-4">
        {groups.map((group) => (
          <div key={group.titleKey}>
            <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/70">
              {groupTitle[group.titleKey][language]}
            </p>
            <ul className="space-y-0.5">
              {group.items.map((item) => (
                <li key={item.key}>
                  <NavLink
                    to={`${basePath}/${item.path}`.replace(/\/$/, '') || basePath}
                    end={item.path === ''}
                    className={({ isActive }) =>
                      cn(
                        'group flex items-center gap-3 rounded-xl px-2.5 py-2 text-sm font-medium transition-all duration-200 ease-smooth',
                        isActive
                          ? 'bg-primary/10 text-primary'
                          : 'text-foreground/80 hover:bg-muted hover:text-foreground',
                      )
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <IconTile icon={item.icon} tone={item.tone} size="sm" />
                        <span className="flex-1 truncate">{t.nav[item.key as keyof typeof t.nav]}</span>
                        <ChevronRight
                          className={cn(
                            'h-4 w-4 text-muted-foreground transition-transform duration-200',
                            isActive ? 'opacity-100' : 'opacity-0 group-hover:opacity-60',
                          )}
                        />
                      </>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-border p-3">
        <div className="flex items-center gap-2.5 rounded-xl bg-muted/60 p-2.5">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary/15 text-sm font-semibold text-primary">
            {(user?.displayName || user?.email || 'U').slice(0, 1).toUpperCase()}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-foreground">
              {user?.displayName || user?.email || '—'}
            </p>
            <p className="truncate text-xs text-muted-foreground">{roleLabel}</p>
          </div>
          <button
            onClick={async () => {
              await signOut()
              navigate('/staff-access')
            }}
            className="press rounded-lg p-1.5 text-muted-foreground hover:bg-surface hover:text-danger"
            aria-label={t.common.signOut}
            title={t.common.signOut}
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  )

  return (
    <div className="min-h-dvh bg-background">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-border bg-surface lg:block">
        {sidebar}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="absolute inset-0 animate-fade-in bg-overlay/60 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="absolute inset-y-0 left-0 w-72 animate-slide-in border-r border-border bg-surface">
            {sidebar}
          </aside>
        </div>
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-border bg-background/85 px-4 backdrop-blur-md sm:px-6">
          <button
            className="press rounded-lg p-2 text-foreground hover:bg-muted lg:hidden"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="flex-1" />
          <LanguageToggle />
          <ThemeToggle />
          <Button variant="ghost" size="sm" className="hidden sm:inline-flex" onClick={() => navigate('/')}>
            {t.public.staffAccess}
          </Button>
        </header>
        <DemoBanner />
        <main className="mx-auto w-full max-w-7xl animate-fade-up p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
