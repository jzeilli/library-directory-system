import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

export default function Books() {
  const [books, setBooks] = useState([])
  const [categories, setCategories] = useState([])
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [availableOnly, setAvailableOnly] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Load the category list once, for the dropdown
  useEffect(() => {
    async function loadCategories() {
      const { data } = await supabase.from('book_catalog').select('category')
      const unique = [
        ...new Set((data || []).map((b) => b.category).filter(Boolean)),
      ].sort()
      setCategories(unique)
    }
    loadCategories()
  }, [])

  // Reload the books whenever the search or a filter changes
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

    // Wait a moment after typing, so we don't ask on every keystroke
    const timer = setTimeout(loadBooks, 300)
    return () => clearTimeout(timer)
  }, [search, category, availableOnly])

  return (
    <div style={{ padding: '1rem', textAlign: 'left' }}>
      <h1>Book Catalog</h1>

      <div
        style={{
          display: 'flex',
          gap: '1rem',
          flexWrap: 'wrap',
          alignItems: 'center',
          marginBottom: '1rem',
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