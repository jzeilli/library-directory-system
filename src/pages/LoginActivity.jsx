import { useEffect, useState } from 'react'
import { Users, LogIn } from 'lucide-react'
import { supabase } from '../lib/supabase'

function timeAgo(iso) {
  const seconds = Math.floor((Date.now() - new Date(iso).getTime()) / 1000)
  if (seconds < 60) return 'just now'
  if (seconds < 3600) return `${Math.floor(seconds / 60)} min ago`
  if (seconds < 86400) return `${Math.floor(seconds / 3600)} hr ago`
  return `${Math.floor(seconds / 86400)} day(s) ago`
}

export default function LoginActivity() {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function load() {
    const { data, error } = await supabase
      .from('login_activity')
      .select('*')
      .order('logged_in_at', { ascending: false })
      .limit(300)
    if (error) {
      setError(error.message)
    } else {
      setRows(data)
      setError('')
    }
    setLoading(false)
  }

  useEffect(() => {
    load()
    const channel = supabase
      .channel('login-activity-page')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'login_activity' },
        () => load()
      )
      .subscribe()
    return () => {
      supabase.removeChannel(channel)
    }
  }, [])

  // One line per person: latest login and how many times they signed in
  const people = []
  const seen = new Map()
  for (const r of rows) {
    if (!seen.has(r.user_id)) {
      const person = { ...r, count: 1 }
      seen.set(r.user_id, person)
      people.push(person)
    } else {
      seen.get(r.user_id).count += 1
    }
  }

  const today = new Date().toDateString()
  const todayCount = new Set(
    rows.filter((r) => new Date(r.logged_in_at).toDateString() === today).map((r) => r.user_id)
  ).size

  return (
    <div className="loans-page">
      <h1 className="page-title">Users and Sign-ins</h1>

      {error && <div className="alert alert-error">Error: {error}</div>}
      {loading && <p>Loading...</p>}

      {!loading && !error && (
        <>
          <div className="user-stats">
            <div className="user-stat">
              <Users size={20} />
              <strong>{people.length}</strong>
              <span>people have signed in</span>
            </div>
            <div className="user-stat">
              <LogIn size={20} />
              <strong>{todayCount}</strong>
              <span>signed in today</span>
            </div>
          </div>

          <h2>People</h2>
          {people.length === 0 ? (
            <div className="empty-state">No sign-ins recorded yet.</div>
          ) : (
            <div className="table-scroll">
              <table className="loans-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Last sign-in</th>
                    <th>Times</th>
                  </tr>
                </thead>
                <tbody>
                  {people.map((p) => (
                    <tr key={p.user_id} className="loan-row">
                      <td>{p.full_name || '-'}</td>
                      <td>{p.email}</td>
                      <td>
                        {timeAgo(p.logged_in_at)}
                        <br />
                        <small>{new Date(p.logged_in_at).toLocaleString()}</small>
                      </td>
                      <td>{p.count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <h2 style={{ marginTop: '2rem' }}>Recent sign-ins</h2>
          <div className="table-scroll">
            <table className="loans-table">
              <thead>
                <tr>
                  <th>Email</th>
                  <th>When</th>
                </tr>
              </thead>
              <tbody>
                {rows.slice(0, 20).map((r) => (
                  <tr key={r.id} className="loan-row">
                    <td>{r.email}</td>
                    <td>{new Date(r.logged_in_at).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}