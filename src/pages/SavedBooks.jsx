import { useEffect, useState } from 'react'
import { Heart, BookOpen, Trash2 } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'

export default function SavedBooks() {
  const { session } = useAuth()
  const [saved, setSaved] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    async function loadSaved() {
      const { data, error } = await supabase
        .from('wishlist')
        .select('id, created_at, books(title, category, cover_url)')
        .eq('user_id', session.user.id)
        .order('created_at', { ascending: false })

      if (error) {
        setError(error.message)
      } else {
        setError('')
        setSaved(data)
      }
      setLoading(false)
    }
    loadSaved()
  }, [session.user.id, refreshKey])

  async function removeSaved(item) {
    setMessage('')
    setError('')

    const { error } = await supabase.from('wishlist').delete().eq('id', item.id)

    if (error) {
      setError(error.message)
    } else {
      setMessage('Removed from saved books.')
      setRefreshKey((k) => k + 1)
    }
  }

  return (
    <div className="loans-page">
      <h1 className="page-title">
        <Heart size={26} className="saved-heading-icon" /> Saved Books
      </h1>
      <p className="page-subtitle">Books you saved to read later.</p>

      {message && <div className="alert alert-success">{message}</div>}
      {error && <div className="alert alert-error">Error: {error}</div>}
      {loading && <p>Loading...</p>}

      {!loading && !error && saved.length === 0 && (
        <div className="empty-state">
          No saved books yet. Tap the heart on a book in Book Collection to save it.
        </div>
      )}

      {saved.length > 0 && (
        <div className="book-grid">
          {saved.map((s) => (
            <article key={s.id} className="book-card">
              <div className="book-cover">
                {s.books?.cover_url ? (
                  <img
                    src={s.books.cover_url}
                    alt={`Cover of ${s.books.title}`}
                    loading="lazy"
                  />
                ) : (
                  <div className="cover-placeholder">
                    <BookOpen size={40} />
                    <span>{s.books?.title}</span>
                  </div>
                )}
              </div>

              <div className="book-info">
                <h3 className="book-title" title={s.books?.title}>
                  {s.books?.title}
                </h3>
                {s.books?.category && (
                  <span className="category-chip">{s.books.category}</span>
                )}
                <p className="book-copies">Saved {s.created_at.slice(0, 10)}</p>
              </div>

              <div className="book-actions">
                <button className="btn-danger-light" onClick={() => removeSaved(s)}>
                  <Trash2 size={15} /> Remove
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}