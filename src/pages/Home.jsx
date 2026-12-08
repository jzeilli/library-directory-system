import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabase'

export default function Home() {
  const { session, profile, signOut } = useAuth()
  const [bookCount, setBookCount] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadBooks() {
      const { data, error } = await supabase.from('books').select('id')
      if (error) {
        setError(error.message)
      } else {
        setBookCount(data.length)
      }
    }
    loadBooks()
  }, [])

  return (
    <div style={{ padding: '2rem' }}>
      <h1>Library Directory System</h1>
      <p>
        Logged in as {session.user.email} ({profile?.role})
      </p>
      {error && <p style={{ color: 'red' }}>Error: {error}</p>}
      {bookCount !== null && <p>Books visible to you: {bookCount}</p>}
      <button onClick={signOut}>Logout</button>
    </div>
  )
}