import { useEffect, useState } from 'react'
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

  useEffect(() => {
    async function loadData() {
      setLoading(true)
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

  return (
    <div style={{ padding: '1rem', textAlign: 'left' }}>
      <h1>My Loans</h1>

      {message && <p style={{ color: 'green' }}>{message}</p>}
      {error && <p style={{ color: 'red' }}>Error: {error}</p>}
      {loading && <p>Loading...</p>}

      {!loading && (
        <>
          <h2>Loans</h2>
          {loans.length === 0 ? (
            <p>You have no loans yet.</p>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ borderCollapse: 'collapse', width: '100%' }}>
                <thead>
                  <tr>
                    <th style={cell}>Book</th>
                    <th style={cell}>Status</th>
                    <th style={cell}>Requested</th>
                    <th style={cell}>Due date</th>
                  </tr>
                </thead>
                <tbody>
                  {loans.map((l) => (
                    <tr key={l.id}>
                      <td style={cell}>{l.books?.title}</td>
                      <td style={cell}>{loanStatus(l)}</td>
                      <td style={cell}>{l.requested_at.slice(0, 10)}</td>
                      <td style={cell}>{l.due_date || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <h2 style={{ marginTop: '2rem' }}>Reservations</h2>
          {reservations.length === 0 ? (
            <p>You have no reservations yet.</p>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ borderCollapse: 'collapse', width: '100%' }}>
                <thead>
                  <tr>
                    <th style={cell}>Book</th>
                    <th style={cell}>Status</th>
                    <th style={cell}>Reserved</th>
                    <th style={cell}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {reservations.map((r) => (
                    <tr key={r.id}>
                      <td style={cell}>{r.books?.title}</td>
                      <td style={cell}>{r.status}</td>
                      <td style={cell}>{r.reserved_at.slice(0, 10)}</td>
                      <td style={cell}>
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

const cell = { border: '1px solid #ccc', padding: '0.5rem', textAlign: 'left' }