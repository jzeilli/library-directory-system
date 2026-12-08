import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

// Turn a date into text like 2026-12-08 using the local calendar day
function toDateString(d) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export default function AdminLoans() {
  const [loans, setLoans] = useState([])
  const [statusFilter, setStatusFilter] = useState('requested')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [busyId, setBusyId] = useState(null)
  const [refreshKey, setRefreshKey] = useState(0)

  const today = toDateString(new Date())

  // Load the loans (again after every change or filter change)
  useEffect(() => {
    async function loadLoans() {
      setLoading(true)
      setError('')

      let query = supabase
        .from('loans')
        .select(
          'id, status, requested_at, borrowed_at, due_date, returned_at, book_id, profiles(full_name, email), books(title)'
        )
        .order('requested_at', { ascending: false })

      if (statusFilter === 'overdue') {
        query = query.eq('status', 'active').lt('due_date', toDateString(new Date()))
      } else if (statusFilter) {
        query = query.eq('status', statusFilter)
      }

      const { data, error } = await query
      if (error) {
        setError(error.message)
        setLoans([])
      } else {
        setLoans(data)
      }
      setLoading(false)
    }
    loadLoans()
  }, [statusFilter, refreshKey])

  async function updateLoan(loan, changes, successText) {
    const { error } = await supabase.from('loans').update(changes).eq('id', loan.id)
    setBusyId(null)
    if (error) {
      setError(error.message)
    } else {
      setMessage(successText)
      setRefreshKey((k) => k + 1)
    }
  }

  async function approve(loan) {
    setMessage('')
    setError('')
    setBusyId(loan.id)

    // Make sure a copy is actually available
    const { data: stock, error: stockError } = await supabase
      .from('book_catalog')
      .select('available_copies')
      .eq('book_id', loan.book_id)
      .single()

    if (stockError) {
      setBusyId(null)
      setError(stockError.message)
      return
    }
    if (stock.available_copies <= 0) {
      setBusyId(null)
      setError(`No copies of "${loan.books.title}" are available right now.`)
      return
    }

    const due = new Date()
    due.setDate(due.getDate() + 14)

    await updateLoan(
      loan,
      {
        status: 'active',
        borrowed_at: toDateString(new Date()),
        due_date: toDateString(due),
      },
      `Loan approved. Due on ${toDateString(due)}.`
    )
  }

  async function reject(loan) {
    const ok = window.confirm(
      `Reject the request for "${loan.books.title}" by ${loan.profiles.full_name}?`
    )
    if (!ok) return

    setMessage('')
    setError('')
    setBusyId(loan.id)
    await updateLoan(loan, { status: 'rejected' }, 'Loan request rejected.')
  }

  async function markReturned(loan) {
    const ok = window.confirm(`Mark "${loan.books.title}" as returned?`)
    if (!ok) return

    setMessage('')
    setError('')
    setBusyId(loan.id)
    await updateLoan(
      loan,
      { status: 'returned', returned_at: new Date().toISOString() },
      'Book marked as returned.'
    )
  }

  function statusText(loan) {
    if (loan.status === 'active' && loan.due_date && loan.due_date < today) {
      return 'active (OVERDUE)'
    }
    return loan.status
  }

  return (
    <div style={{ padding: '1rem', textAlign: 'left' }}>
      <h1>Loans</h1>

      <p>
        Show:{' '}
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="requested">Requested (needs approval)</option>
          <option value="active">Active</option>
          <option value="overdue">Overdue</option>
          <option value="returned">Returned</option>
          <option value="rejected">Rejected</option>
          <option value="">All loans</option>
        </select>
      </p>

      {message && <p style={{ color: 'green' }}>{message}</p>}
      {error && <p style={{ color: 'red' }}>Error: {error}</p>}
      {loading && <p>Loading loans...</p>}
      {!loading && !error && loans.length === 0 && <p>No loans found.</p>}

      {loans.length > 0 && (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ borderCollapse: 'collapse', width: '100%' }}>
            <thead>
              <tr>
                <th style={cell}>Member</th>
                <th style={cell}>Book</th>
                <th style={cell}>Status</th>
                <th style={cell}>Requested</th>
                <th style={cell}>Due date</th>
                <th style={cell}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loans.map((l) => (
                <tr key={l.id}>
                  <td style={cell}>{l.profiles?.full_name}</td>
                  <td style={cell}>{l.books?.title}</td>
                  <td style={cell}>{statusText(l)}</td>
                  <td style={cell}>{l.requested_at.slice(0, 10)}</td>
                  <td style={cell}>{l.due_date || '-'}</td>
                  <td style={cell}>
                    {l.status === 'requested' && (
                      <>
                        <button onClick={() => approve(l)} disabled={busyId === l.id}>
                          Approve
                        </button>{' '}
                        <button onClick={() => reject(l)} disabled={busyId === l.id}>
                          Reject
                        </button>
                      </>
                    )}
                    {l.status === 'active' && (
                      <button onClick={() => markReturned(l)} disabled={busyId === l.id}>
                        Mark returned
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

const cell = { border: '1px solid #ccc', padding: '0.5rem', textAlign: 'left' }