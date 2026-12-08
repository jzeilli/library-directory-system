import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import BookForm from '../components/BookForm'

export default function Books() {
  const { isAdmin } = useAuth()
  const [books, setBooks] = useState([])
  const [categories, setCategories] = useState([])
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [availableOnly, setAvailableOnly] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [showForm, setShowForm] = useState(false)
  const [editingBook, setEditingBook] = useState(null)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [actionError, setActionError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  // Load the category list for the dropdown
  useEffect(() => {
    async function loadCategories() {
      const { data } = await supabase.from('book_catalog').select('category')
      const unique = [
        ...new Set((data || []).map((b) => b.category).filter(Boolean)),
      ].sort()
      setCategories(unique)
    }
    loadCategories()
  }, [refreshKey])

  // Reload the books when the search, a filter, or the data changes
  useEffect(() => {
    async function loadBooks() {
      setLoading(true)
      setError('')

      let query = supabase.from('book_catalog').select('*').order('title')

      const text = search.trim().replace(/[,()%*]/g, ' ')
      if (text) {
        query = query.or(`title.ilike.*${text}*,authors.ilike.*${text}*`)
      }
      if (category) {
        query = query.eq('category', category)
      }
      if (availableOnly) {
        query = query.gt('available_copies', 0)
      }

      const { data, error } = await query
      if (error) {
        setError(error.message)
        setBooks([])
      } else {
        setBooks(data)
      }
      setLoading(false)
    }

    const timer = setTimeout(loadBooks, 300)
    return () => clearTimeout(timer)
  }, [search, category, availableOnly, refreshKey])

  function openAddForm() {
    setEditingBook(null)
    setShowForm(true)
    setMessage('')
    setActionError('')
  }

  function openEditForm(book) {
    setEditingBook(book)
    setShowForm(true)
    setMessage('')
    setActionError('')
  }

  function closeForm() {
    setShowForm(false)
    setEditingBook(null)
  }

  async function handleSave(values) {
    setSaving(true)
    setMessage('')
    setActionError('')

    const result = editingBook
      ? await supabase.from('books').update(values).eq('id', editingBook.book_id)
      : await supabase.from('books').insert(values)

    setSaving(false)

    if (result.error) {
      setActionError(result.error.message)
    } else {
      setMessage(editingBook ? 'Book updated.' : 'Book added.')
      closeForm()
      setRefreshKey((k) => k + 1)
    }
  }

  async function handleDelete(book) {
    const ok = window.confirm(`Delete "${book.title}"? This cannot be undone.`)
    if (!ok) return

    setMessage('')
    setActionError('')

    const { error } = await supabase.from('books').delete().eq('id', book.book_id)

    if (error) {
      if (error.message.includes('foreign key')) {
        setActionError(
          'This book has loan or reservation records, so it cannot be deleted.'
        )
      } else {
        setActionError(error.message)
      }
    } else {
      setMessage('Book deleted.')
      setRefreshKey((k) => k + 1)
    }
  }

  return (
    <div style={{ padding: '1rem', textAlign: 'left' }}>
      <h1>Book Catalog</h1>

      {isAdmin && !showForm && <button onClick={openAddForm}>Add book</button>}

      {showForm && (
        <BookForm
          key={editingBook ? editingBook.book_id : 'new'}
          book={editingBook}
          onSave={handleSave}
          onCancel={closeForm}
          saving={saving}
        />
      )}

      {message && <p style={{ color: 'green' }}>{message}</p>}
      {actionError && <p style={{ color: 'red' }}>Error: {actionError}</p>}

      <div
        style={{
          display: 'flex',
          gap: '1rem',
          flexWrap: 'wrap',
          alignItems: 'center',
          margin: '1rem 0',
        }}
      >
        <input
          type="text"
          placeholder="Search title or author"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <label>
          <input
            type="checkbox"
            checked={availableOnly}
            onChange={(e) => setAvailableOnly(e.target.checked)}
          />{' '}
          Available only
        </label>
      </div>

      {error && <p style={{ color: 'red' }}>Error: {error}</p>}
      {loading && <p>Loading books...</p>}
      {!loading && !error && books.length === 0 && <p>No books found.</p>}

      {books.length > 0 && (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ borderCollapse: 'collapse', width: '100%' }}>
            <thead>
              <tr>
                <th style={cell}>Title</th>
                <th style={cell}>Authors</th>
                <th style={cell}>Category</th>
                <th style={cell}>Available</th>
                {isAdmin && <th style={cell}>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {books.map((b) => (
                <tr key={b.book_id}>
                  <td style={cell}>{b.title}</td>
                  <td style={cell}>{b.authors}</td>
                  <td style={cell}>{b.category}</td>
                  <td style={cell}>
                    {b.available_copies} of {b.total_copies}
                  </td>
                  {isAdmin && (
                    <td style={cell}>
                      <button onClick={() => openEditForm(b)}>Edit</button>{' '}
                      <button onClick={() => handleDelete(b)}>Delete</button>
                    </td>
                  )}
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