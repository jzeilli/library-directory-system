import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function AdminRoute({ children }) {
  const { session, profile, loading, isAdmin } = useAuth()

  if (loading) return <p>Loading...</p>
  if (!session) return <Navigate to="/login" replace />
  if (!profile) return <p>Loading...</p>
  if (!isAdmin) return <Navigate to="/" replace />
  return children
}