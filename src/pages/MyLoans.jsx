import { useEffect, useState } from 'react'
import { Sparkles } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'

export default function MyLoans() {
  const { session } = useAuth()
  const [loans, setLoans] = useState([])
  const [reservations, setReservations] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  const seenKey = `loans-seen-${session.user.id}`
  // The time this page was last opened. Read once, when the page opens.
  const [lastSeen] = useState(() => {
    try {
      return localStorage.getItem(seenKey) || ''
    } catch {
      return ''
    }
  })

  // When the member leaves this page, remember the time
  useEffect(() => {
    return () => {
      try {
        localStorage.setItem(seenKey, new Date().toISOString())
      } catch {
        // ignore
      }
    }
  }, [seenKey])

  // Refresh the list live when the librarian changes a request
  useEffect(() => {
    const channel = supabase
      .channel(`my-loans-live-${session.user.id}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'loans',
          filter: `user_id=eq.${session.user.id}`,
        },
        () => setRefreshKey((k) => k + 1)
      )
      .subscribe()
    return () => {
      supabase.removeChannel(channel)
    }
  }, [session.user.id])

  useEffect(() => {
    async function loadData() {
      setError('')

      const loanResult = await supabase
        .from('loans')
        .select('id, status, requested_at, borrowed_at, due_date, returned_at, books(title)')
        .eq('user_id', session.user.id)
        .order('requested_at', { ascending: false })

      const reservationResult = await supabase
        .from('reservations')
        .select('id, status, reserved_at, books(title)')
        .eq('user_id', session.user.id)
        .order('reserved_at', { ascending: false })

      if (loanResult.error) {
        setError(loanResult.error.message)
      } else if (reservationResult.error) {
        setError(reservationResult.error.message)
      } else {
        setLoans(loanResult.data)
        setReservations(reservationResult.data)
      }
      setLoading(false)
    }
    loadData()
  }, [session.user.id, refreshKey])

  async function cancelReservation(reservation) {
    const ok = window.confirm(`Cancel your reservation for "${reservation.books.title}"?`)
    if (!ok) return

    setMessage('')
    setError('')

    const { error } = await supabase
      .from('reservations')
      .update({ status: 'cancelled' })
      .eq('id', reservation.id)

    if (error) {
      setError(error.message)
    } else {
      setMessage('Reservation cancelled.')
      setRefreshKey((k) => k + 1)
    }
  }

  const today = new Date().toISOString().slice(0, 10)

  function loanStatus(loan) {
    if (loan.status === 'active' && loan.due_date && loan.due_date < today) {
      return 'active (OVERDUE)'
    }
    return loan.status
  }

  // A loan is NEW if it was approved after the member last opened this page
  function isNew(loan) {
    if (loan.status !== 'active' || !loan.borrowed_at) return false
    if (!lastSeen) return true
    return new Date(loan.borrowed_at) > new Date(lastSeen)
  }

  return (
    <div className="loans-page">
      <h1 className="page-title">My Loans</h1>

      {message && <div className="alert alert-success">{message}</div>}
      {error && <div className="alert alert-error">Error: {error}</div>}
      {loading && <p>Loading...</p>}

      {!loading && (
        <>
          <h2>Loans</h2>
          {loans.length === 0 ? (
            <div className="empty-state">You have no loans yet.</div>
          ) : (
            <div className="table-scroll">
              <table className="loans-table">
                <thead>
                  <tr>
                    <th>Book</th>
                    <th>Status</th>
                    <th>Requested</th>
                    <th>Due date</th>
                  </tr>
                </thead>
                <tbody>
                  {loans.map((l) => (
                    <tr key={l.id} className={isNew(l) ? 'loan-row is-new' : 'loan-row'}>
                      <td>
                        {l.books?.title}
                        {isNew(l) && (
                          <span className="new-badge">
                            <Sparkles size={12} /> NEW
                          </span>
                        )}
                      </td>
                      <td>
                        <span className={`status-pill status-${l.status}`}>
                          {loanStatus(l)}
                        </span>
                      </td>
                      <td>{l.requested_at.slice(0, 10)}</td>
                      <td>{l.due_date || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <h2 style={{ marginTop: '2rem' }}>Reservations</h2>
          {reservations.length === 0 ? (
            <div className="empty-state">You have no reservations yet.</div>
          ) : (
            <div className="table-scroll">
              <table className="loans-table">
                <thead>
                  <tr>
                    <th>Book</th>
                    <th>Status</th>
                    <th>Reserved</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {reservations.map((r) => (
                    <tr key={r.id} className="loan-row">
                      <td>{r.books?.title}</td>
                      <td>
                        <span className={`status-pill status-${r.status}`}>
                          {r.status}
                        </span>
                      </td>
                      <td>{r.reserved_at.slice(0, 10)}</td>
                      <td>
                        {r.status === 'pending' && (
                          <button onClick={() => cancelReservation(r)}>Cancel</button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  )
}