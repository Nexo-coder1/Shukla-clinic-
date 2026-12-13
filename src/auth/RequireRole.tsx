import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth, type Role } from '@/auth/AuthProvider'
import { Spinner } from '@/components/ui/Spinner'

export function RequireRole({ roles, children }: { roles: Role[]; children: ReactNode }) {
  const { user, status } = useAuth()
  const location = useLocation()

  if (status === 'loading') {
    return (
      <div className="grid min-h-[60vh] place-items-center">
        <Spinner label="Loading" />
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/staff-access" replace state={{ from: location.pathname }} />
  }

  if (!user.role || !roles.includes(user.role)) {
    return <Navigate to="/no-access" replace />
  }

  return <>{children}</>
}
