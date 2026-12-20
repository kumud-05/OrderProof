import { Navigate, Outlet, useLocation } from 'react-router-dom'
import LoadingSpinner from '../ui/LoadingSpinner'
import useAuth from '../../hooks/useAuth'
import { getDashboardPath } from '../../utils/auth'

function ProtectedRoute({ allowedRoles }) {
  const { user, isLoading } = useAuth()
  const location = useLocation()

  if (isLoading) {
    return (
      <main className="container py-5">
        <LoadingSpinner label="Checking your session" />
      </main>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  if (!allowedRoles.includes(user.role)) {
    return <Navigate to={getDashboardPath(user.role)} replace />
  }

  return <Outlet />
}

export default ProtectedRoute
