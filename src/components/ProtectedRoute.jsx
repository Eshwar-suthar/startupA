import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { FullPageSpinner } from './Spinner.jsx'

export default function ProtectedRoute({ role, children }) {
  const { user, initialising, loading } = useAuth()
  const location = useLocation()

  if (initialising || (loading && !user)) {
    return <FullPageSpinner />
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />
  }

  if (role === 'admin' && user.role !== 'admin') {
    return <Navigate to="/dashboard" replace />
  }

  return children
}