import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth()

  // Wait for auth context to finish loading
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-foreground">Loading...</div>
      </div>
    )
  }

  // After loading is complete, check if user is authenticated
  if (!user) {
    return <Navigate to="/signin" replace />
  }

  return children
}

export default ProtectedRoute

