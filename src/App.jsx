import { useAuth } from './context/AuthContext'

function App() {
  const { session, profile, loading } = useAuth()

  if (loading) return <p>Loading...</p>

  return (
    <div style={{ padding: '2rem' }}>
      <h1>Library Directory System</h1>
      <p>
        {session
          ? `Logged in as ${session.user.email} (${profile?.role})`
          : 'Not logged in'}
      </p>
    </div>
  )
}

export default App