import { useEffect, useState } from 'react'
import { Plus, Save, X, Pencil, Trash2 } from 'lucide-react'
import { supabase } from '../lib/supabase'

export default function Authors() {
  const [authors, setAuthors] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [actionError, setActionError] = useState('')
  const [name, setName] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [saving, setSaving] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)

  // Load the authors list (again after every change)
  useEffect(() => {
    async function loadAuthors() {
      setLoading(true)
      setError('')
      const { data, error } = await supabase
        .from('authors')
        .select('id, name')
        .order('name')
      if (error) {
        setError(error.message)
        setAuthors([])
      } else {
        setAuthors(data)
      }
      setLoading(false)
    }
    loadAuthors()
  }, [refreshKey])

  function startEdit(author) {
    setEditingId(author.id)
    setName(author.name)
    setMessage('')
    setActionError('')
  }

  function cancelEdit() {
    setEditingId(null)
    setName('')
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setMessage('')
    setActionError('')

    const trimmed = name.trim()
    if (!trimmed) {
      setActionError('Author name is required.')
      return
    }

    const duplicate = authors.some(
      (a) => a.name.toLowerCase() === trimmed.toLowerCase() && a.id !== editingId
    )
    if (duplicate) {
      setActionError('An author with that name already exists.')
      return
    }

    setSaving(true)
    const result = editingId
      ? await supabase.from('authors').update({ name: trimmed }).eq('id', editingId)
      : await supabase.from('authors').insert({ name: trimmed })
    setSaving(false)

    if (result.error) {
      setActionError(result.error.message)
    } else {
      setMessage(editingId ? 'Author updated.' : 'Author added.')
      cancelEdit()
      setRefreshKey((k) => k + 1)
    }
  }

  async function handleDelete(author) {
    const ok = window.confirm(
      `Delete "${author.name}"? They will be removed from any books they are linked to.`
    )
    if (!ok) return

    setMessage('')
    setActionError('')

    const { error } = await supabase.from('authors').delete().eq('id', author.id)

    if (error) {
      setActionError(error.message)
    } else {
      setMessage('Author deleted.')
      setRefreshKey((k) => k + 1)
    }
  }

  return (
    <div className="loans-page">
      <div className="page-header">
        <div>
          <span className="eyebrow">THE READING ROOM / CATALOG</span>
          <h1 className="page-title">Authors</h1>
          <p className="page-subtitle">Add, rename, or remove authors linked to your books.</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="inline-form">
        <input
          type="text"
          placeholder="Author name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <button type="submit" disabled={saving}>
          {editingId ? <Save size={15} /> : <Plus size={15} />}
          {saving ? 'Saving...' : editingId ? 'Save changes' : 'Add author'}
        </button>
        {editingId && (
          <button
            type="button"
            className="btn-light"
            onClick={cancelEdit}
            disabled={saving}
          >
            <X size={15} /> Cancel
          </button>
        )}
      </form>

      {message && <div className="alert alert-success">{message}</div>}
      {actionError && <div className="alert alert-error">Error: {actionError}</div>}
      {error && <div className="alert alert-error">Error: {error}</div>}
      {loading && <p>Loading authors...</p>}
      {!loading && !error && authors.length === 0 && (
        <div className="empty-state">No authors yet.</div>
      )}

      {authors.length > 0 && (
        <div className="table-scroll">
          <table className="loans-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {authors.map((a) => (
                <tr key={a.id} className="loan-row">
                  <td>{a.name}</td>
                  <td>
                    <div className="table-actions">
                      <button type="button" className="btn-light" onClick={() => startEdit(a)}>
                        <Pencil size={14} /> Edit
                      </button>
                      <button
                        type="button"
                        className="btn-danger-light"
                        onClick={() => handleDelete(a)}
                      >
                        <Trash2 size={14} /> Delete
                      </button>
                    </div>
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