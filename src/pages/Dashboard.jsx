import { useEffect, useState } from 'react'
import {
  BookOpen,
  Users,
  BookMarked,
  Clock,
  Inbox,
  Bookmark,
  RefreshCw,
} from 'lucide-react'
import { supabase } from '../lib/supabase'

const cards = [
  { key: 'total_books', label: 'Total books', icon: BookOpen },
  { key: 'total_members', label: 'Members', icon: Users },
  { key: 'active_loans', label: 'Active loans', icon: BookMarked },
  { key: 'overdue_loans', label: 'Overdue loans', icon: Clock },
  { key: 'pending_loan_requests', label: 'Pending loan requests', icon: Inbox },
  { key: 'pending_reservations', label: 'Pending reservations', icon: Bookmark },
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
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">A live summary of your library.</p>
        </div>
        <button onClick={() => setRefreshKey((k) => k + 1)} disabled={loading}>
          <RefreshCw size={16} className={loading ? 'spin' : ''} />
          {loading ? 'Loading...' : 'Refresh'}
        </button>
      </div>

      {error && <div className="alert alert-error">Error: {error}</div>}
      {!loading && !error && !summary && <p>No dashboard data available.</p>}

      {summary && (
        <div className="stat-grid">
          {cards.map((c) => {
            const Icon = c.icon
            return (
              <div key={c.key} className="stat-card">
                <div className="stat-icon">
                  <Icon size={22} />
                </div>
                <div className="stat-number">{summary[c.key]}</div>
                <div className="stat-label">{c.label}</div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}