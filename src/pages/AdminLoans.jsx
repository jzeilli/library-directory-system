import { useEffect, useState } from 'react'
import { Check, X, RotateCcw } from 'lucide-react'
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
    <div className="loans-page">
      <div className="page-header">
        <div>
          <span className="eyebrow">THE READING ROOM / CIRCULATION</span>
          <h1 className="page-title">Loans</h1>
          <p className="page-subtitle">Review requests, approve loans, and record returns.</p>
        </div>
      </div>

      <div className="book-toolbar">
        <span className="table-toolbar-label">Show:</span>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="requested">Requested (needs approval)</option>
          <option value="active">Active</option>
          <option value="overdue">Overdue</option>
          <option value="returned">Returned</option>
          <option value="rejected">Rejected</option>
          <option value="">All loans</option>
        </select>
      </div>

      {message && <div className="alert alert-success">{message}</div>}
      {error && <div className="alert alert-error">Error: {error}</div>}
      {loading && <p>Loading loans...</p>}
      {!loading && !error && loans.length === 0 && (
        <div className="empty-state">No loans found.</div>
      )}

      {loans.length > 0 && (
        <div className="table-scroll">
          <table className="loans-table">
            <thead>
              <tr>
                <th>Member</th>
                <th>Book</th>
                <th>Status</th>
                <th>Requested</th>
                <th>Due date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loans.map((l) => {
                const isOverdue =
                  l.status === 'active' && l.due_date && l.due_date < today
                const pillClass = isOverdue
                  ? 'status-pill status-overdue'
                  : `status-pill status-${l.status}`

                return (
                  <tr key={l.id} className="loan-row">
                    <td>{l.profiles?.full_name}</td>
                    <td>{l.books?.title}</td>
                    <td>
                      <span className={pillClass}>{statusText(l)}</span>
                    </td>
                    <td>{l.requested_at.slice(0, 10)}</td>
                    <td>{l.due_date || '-'}</td>
                    <td>
                      <div className="table-actions">
                        {l.status === 'requested' && (
                          <>
                            <button
                              type="button"
                              onClick={() => approve(l)}
                              disabled={busyId === l.id}
                            >
                              <Check size={14} /> Approve
                            </button>
                            <button
                              type="button"
                              className="btn-danger-light"
                              onClick={() => reject(l)}
                              disabled={busyId === l.id}
                            >
                              <X size={14} /> Reject
                            </button>
                          </>
                        )}
                        {l.status === 'active' && (
                          <button
                            type="button"
                            className="btn-light"
                            onClick={() => markReturned(l)}
                            disabled={busyId === l.id}
                          >
                            <RotateCcw size={14} /> Mark returned
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}