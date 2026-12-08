import { useEffect, useState } from 'react'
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
    <div style={{ padding: '1rem', textAlign: 'left' }}>
      <h1>Authors</h1>

      <form
        onSubmit={handleSubmit}
        style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1rem' }}
      >
        <input
          type="text"
          placeholder="Author name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <button type="submit" disabled={saving}>
          {saving ? 'Saving...' : editingId ? 'Save changes' : 'Add author'}
        </button>
        {editingId && (
          <button type="button" onClick={cancelEdit} disabled={saving}>
            Cancel
          </button>
        )}
      </form>

      {message && <p style={{ color: 'green' }}>{message}</p>}
      {actionError && <p style={{ color: 'red' }}>Error: {actionError}</p>}
      {error && <p style={{ color: 'red' }}>Error: {error}</p>}
      {loading && <p>Loading authors...</p>}
      {!loading && !error && authors.length === 0 && <p>No authors yet.</p>}

      {authors.length > 0 && (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ borderCollapse: 'collapse', width: '100%' }}>
            <thead>
              <tr>
                <th style={cell}>Name</th>
                <th style={cell}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {authors.map((a) => (
                <tr key={a.id}>
                  <td style={cell}>{a.name}</td>
                  <td style={cell}>
                    <button onClick={() => startEdit(a)}>Edit</button>{' '}
                    <button onClick={() => handleDelete(a)}>Delete</button>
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