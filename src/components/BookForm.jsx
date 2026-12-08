import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Navbar() {
  const { session, profile, isAdmin, signOut } = useAuth()

  return (
    <nav
      style={{
        display: 'flex',
        gap: '1rem',
        alignItems: 'center',
        flexWrap: 'wrap',
        padding: '1rem',
        borderBottom: '1px solid #ccc',
      }}
    >
      <strong>Library Directory</strong>
      {isAdmin && <Link to="/dashboard">Dashboard</Link>}
      <Link to="/">Books</Link>
      {isAdmin && <Link to="/authors">Authors</Link>}
      {isAdmin && <Link to="/loans">Loans</Link>}
      {!isAdmin && <Link to="/my-loans">My Loans</Link>}
      <span style={{ marginLeft: 'auto' }}>
        {profile?.full_name || session.user.email} ({profile?.role})
      </span>
      <button onClick={signOut}>Logout</button>
    </nav>
  )
}