import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

const cards = [
  { key: 'total_books', label: 'Total books' },
  { key: 'total_members', label: 'Members' },
  { key: 'active_loans', label: 'Active loans' },
  { key: 'overdue_loans', label: 'Overdue loans' },
  { key: 'pending_loan_requests', label: 'Pending loan requests' },
  { key: 'pending_reservations', label: 'Pending reservations' },
]

export default function Dashboard() {
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    async function loadSummary() {
      setLoading(true)
      setError('')

      const { data, error } = await supabase
        .from('dashboard_summary')
        .select('*')
        .maybeSingle()

      if (error) {
        setError(error.message)
      } else {
        setSummary(data)
      }
      setLoading(false)
    }
    loadSummary()
  }, [refreshKey])

  return (
    <div style={{ padding: '1rem', textAlign: 'left' }}>
      <h1>Dashboard</h1>
      <button onClick={() => setRefreshKey((k) => k + 1)} disabled={loading}>
        {loading ? 'Loading...' : 'Refresh'}
      </button>

      {error && <p style={{ color: 'red' }}>Error: {error}</p>}
      {!loading && !error && !summary && <p>No dashboard data available.</p>}

      {summary && (
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '1rem',
            marginTop: '1rem',
          }}
        >
          {cards.map((c) => (
            <div
              key={c.key}
              style={{
                border: '1px solid #ccc',
                padding: '1rem',
                minWidth: '160px',
                flex: '1 1 160px',
              }}
            >
              <div style={{ fontSize: '2rem', fontWeight: 'bold' }}>
                {summary[c.key]}
              </div>
              <div>{c.label}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}