import { useEffect, useState } from 'react'
import {
  Search,
  Plus,
  Pencil,
  Trash2,
  BookOpen,
  Bookmark,
  Heart,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import BookForm from '../components/BookForm'

const COVER_BUCKET = 'covers'
const PAGE_SIZE = 12

export default function Books() {
  const { isAdmin, session } = useAuth()
  const [books, setBooks] = useState([])
  const [categories, setCategories] = useState([])
  const [allAuthors, setAllAuthors] = useState([])
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [availableOnly, setAvailableOnly] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [page, setPage] = useState(1)
  const [savedIds, setSavedIds] = useState(new Set())

  const [showForm, setShowForm] = useState(false)
  const [editingBook, setEditingBook] = useState(null)
  const [editingAuthorIds, setEditingAuthorIds] = useState([])
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [actionError, setActionError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  // Hide the popup message after 4 seconds
  useEffect(() => {
    if (!message && !actionError) return
    const timer = setTimeout(() => {
      setMessage('')
      setActionError('')
    }, 4000)
    return () => clearTimeout(timer)
  }, [message, actionError])

  // Go back to page 1 when the search or a filter changes
  useEffect(() => {
    setPage(1)
  }, [search, category, availableOnly])

  // Members: load which books they saved
  useEffect(() => {
    if (isAdmin || !session) return
    async function loadSaved() {
      const { data } = await supabase
        .from('wishlist')
        .select('book_id')
        .eq('user_id', session.user.id)
      setSavedIds(new Set((data || []).map((row) => row.book_id)))
    }
    loadSaved()
  }, [isAdmin, session])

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

  // Load all authors for the form checkboxes
  useEffect(() => {
    async function loadAuthors() {
      const { data } = await supabase
        .from('authors')
        .select('id, name')
        .order('name')
      setAllAuthors(data || [])
    }
    loadAuthors()
  }, [])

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
    setEditingAuthorIds([])
    setShowForm(true)
    setMessage('')
    setActionError('')
  }

  async function openEditForm(book) {
    setMessage('')
    setActionError('')

    // Find which authors this book already has
    const { data, error } = await supabase
      .from('book_authors')
      .select('author_id')
      .eq('book_id', book.book_id)

    if (error) {
      setActionError(error.message)
      return
    }

    setEditingAuthorIds(data.map((row) => row.author_id))
    setEditingBook(book)
    setShowForm(true)
  }

  function closeForm() {
    setShowForm(false)
    setEditingBook(null)
    setEditingAuthorIds([])
  }

  function fail(text) {
    setSaving(false)
    setActionError(text)
  }

  // Delete older cover files in a book's folder, keeping only one file name
  async function removeOldCovers(bookId, keepName) {
    const { data } = await supabase.storage.from(COVER_BUCKET).list(String(bookId))
    const old = (data || [])
      .filter((f) => f.name !== keepName)
      .map((f) => `${bookId}/${f.name}`)
    if (old.length > 0) {
      await supabase.storage.from(COVER_BUCKET).remove(old)
    }
  }

  async function handleSave(values, authorIds, coverFile, removeCover) {
    setSaving(true)
    setMessage('')
    setActionError('')

    // Step 1: save the book itself
    let bookId
    if (editingBook) {
      const { error } = await supabase
        .from('books')
        .update(values)
        .eq('id', editingBook.book_id)
      if (error) return fail(error.message)
      bookId = editingBook.book_id
    } else {
      const { data, error } = await supabase
        .from('books')
        .insert(values)
        .select('id')
        .single()
      if (error) return fail(error.message)
      bookId = data.id
    }

    // Step 2: replace this book's author links with the checked ones
    const { error: deleteError } = await supabase
      .from('book_authors')
      .delete()
      .eq('book_id', bookId)
    if (deleteError) return fail(deleteError.message)

    if (authorIds.length > 0) {
      const links = authorIds.map((authorId) => ({
        book_id: bookId,
        author_id: authorId,
      }))
      const { error: insertError } = await supabase
        .from('book_authors')
        .insert(links)
      if (insertError) return fail(insertError.message)
    }

    // Step 3: the cover picture (the book itself is already saved by now)
    let coverProblem = ''
    if (coverFile) {
      const ext =
        coverFile.type === 'image/png'
          ? 'png'
          : coverFile.type === 'image/webp'
            ? 'webp'
            : 'jpg'
      const fileName = `cover-${Date.now()}.${ext}`
      const path = `${bookId}/${fileName}`

      const { error: uploadError } = await supabase.storage
        .from(COVER_BUCKET)
        .upload(path, coverFile, { contentType: coverFile.type })

      if (uploadError) {
        coverProblem = uploadError.message
      } else {
        const url = supabase.storage.from(COVER_BUCKET).getPublicUrl(path).data
          .publicUrl
        const { error: urlError } = await supabase
          .from('books')
          .update({ cover_url: url })
          .eq('id', bookId)
        if (urlError) {
          coverProblem = urlError.message
        } else {
          await removeOldCovers(bookId, fileName)
        }
      }
    } else if (removeCover) {
      const { error: urlError } = await supabase
        .from('books')
        .update({ cover_url: null })
        .eq('id', bookId)
      if (urlError) {
        coverProblem = urlError.message
      } else {
        await removeOldCovers(bookId, null)
      }
    }

    setSaving(false)
    closeForm()
    setRefreshKey((k) => k + 1)

    if (coverProblem) {
      setMessage(editingBook ? 'Book updated.' : 'Book added.')
      setActionError(
        `The book was saved, but the cover picture could not be saved: ${coverProblem}`
      )
    } else {
      setMessage(editingBook ? 'Book updated.' : 'Book added.')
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
      await removeOldCovers(book.book_id, null)
      setMessage('Book deleted.')
      setRefreshKey((k) => k + 1)
    }
  }

  // A member asks to borrow a book
  async function handleRequestLoan(book) {
    setMessage('')
    setActionError('')

    const { error } = await supabase.from('loans').insert({
      user_id: session.user.id,
      book_id: book.book_id,
      status: 'requested',
    })

    if (error) {
      if (error.message.includes('duplicate')) {
        setActionError('You already have a requested or active loan for this book.')
      } else {
        setActionError(error.message)
      }
    } else {
      setMessage(
        `Loan requested for "${book.title}". Wait for the librarian to approve it.`
      )
    }
  }

  // A member reserves a book that has no copies available
  async function handleReserve(book) {
    setMessage('')
    setActionError('')

    const { error } = await supabase.from('reservations').insert({
      user_id: session.user.id,
      book_id: book.book_id,
      status: 'pending',
    })

    if (error) {
      if (error.message.includes('duplicate')) {
        setActionError('You already have a pending reservation for this book.')
      } else {
        setActionError(error.message)
      }
    } else {
      setMessage(`"${book.title}" reserved. You can see it under My Loans.`)
    }
  }

  // A member saves or un-saves a book (the heart button)
  async function toggleSave(book) {
    setMessage('')
    setActionError('')
    const isSaved = savedIds.has(book.book_id)

    if (isSaved) {
      const { error } = await supabase
        .from('wishlist')
        .delete()
        .eq('user_id', session.user.id)
        .eq('book_id', book.book_id)
      if (error) {
        setActionError(error.message)
        return
      }
      setSavedIds((prev) => {
        const next = new Set(prev)
        next.delete(book.book_id)
        return next
      })
      setMessage(`Removed "${book.title}" from your saved books.`)
    } else {
      const { error } = await supabase.from('wishlist').insert({
        user_id: session.user.id,
        book_id: book.book_id,
      })
      if (error) {
        setActionError(error.message)
        return
      }
      setSavedIds((prev) => new Set(prev).add(book.book_id))
      setMessage(`Saved "${book.title}". Find it under My Loans.`)
    }
  }

  const totalPages = Math.max(1, Math.ceil(books.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const visibleBooks = books.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  )

  return (
    <div>
      <section className="catalog-hero">
        <div className="catalog-hero-text">
          <span className="eyebrow light">THE READING ROOM / COLLECTION</span>
          <h1>Book Collection</h1>
          <p>Browse, search, and borrow from our shelves.</p>
          {!loading && !error && (
            <span className="count-pill">
              <BookOpen size={14} />
              {books.length} {books.length === 1 ? 'book' : 'books'} found
            </span>
          )}
        </div>
        {isAdmin && (
          <button className="hero-add" onClick={openAddForm}>
            <Plus size={16} /> Add book
          </button>
        )}
      </section>

      {showForm && (
        <div className="modal-backdrop">
          <BookForm
            key={editingBook ? editingBook.book_id : 'new'}
            book={editingBook}
            authors={allAuthors}
            initialAuthorIds={editingAuthorIds}
            onSave={handleSave}
            onCancel={closeForm}
            saving={saving}
          />
        </div>
      )}

      {(message || actionError) && (
        <div className="toast-wrap">
          {message && <div className="toast toast-success">{message}</div>}
          {actionError && <div className="toast toast-error">{actionError}</div>}
        </div>
      )}

      <div className="book-toolbar">
        <div className="search-box">
          <Search size={18} />
          <input
            type="text"
            placeholder="Search title or author"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <label className={availableOnly ? 'toggle-chip on' : 'toggle-chip'}>
          <input
            type="checkbox"
            checked={availableOnly}
            onChange={(e) => setAvailableOnly(e.target.checked)}
          />
          Available only
        </label>
      </div>

      {error && <div className="alert alert-error">Error: {error}</div>}
      {loading && <p>Loading books...</p>}
      {!loading && !error && books.length === 0 && (
        <div className="empty-state">No books found.</div>
      )}

      {books.length > 0 && (
        <div className="book-grid">
          {visibleBooks.map((b) => (
            <article key={b.book_id} className="book-card">
              <div className="book-cover">
                {b.cover_url ? (
                  <img src={b.cover_url} alt={`Cover of ${b.title}`} loading="lazy" />
                ) : (
                  <div className="cover-placeholder">
                    <BookOpen size={40} />
                    <span>{b.title}</span>
                  </div>
                )}
                <span
                  className={
                    b.available_copies > 0
                      ? 'availability-badge'
                      : 'availability-badge out'
                  }
                >
                  {b.available_copies > 0 ? 'Available' : 'Unavailable'}
                </span>
                {!isAdmin && (
                  <button
                    type="button"
                    className={
                      savedIds.has(b.book_id) ? 'heart-btn saved' : 'heart-btn'
                    }
                    onClick={() => toggleSave(b)}
                    aria-label={
                      savedIds.has(b.book_id)
                        ? `Remove ${b.title} from saved books`
                        : `Save ${b.title}`
                    }
                    title={savedIds.has(b.book_id) ? 'Saved' : 'Save for later'}
                  >
                    <Heart
                      size={18}
                      fill={savedIds.has(b.book_id) ? 'currentColor' : 'none'}
                    />
                  </button>
                )}
              </div>

              <div className="book-info">
                <h3 className="book-title" title={b.title}>
                  {b.title}
                </h3>
                <p className="book-authors">{b.authors || 'No author listed'}</p>
                {b.category && <span className="category-chip">{b.category}</span>}
                <p className="book-copies">
                  {b.available_copies} of {b.total_copies} copies available
                </p>
              </div>

              <div className="book-actions">
                {isAdmin ? (
                  <>
                    <button className="btn-light" onClick={() => openEditForm(b)}>
                      <Pencil size={15} /> Edit
                    </button>
                    <button className="btn-danger-light" onClick={() => handleDelete(b)}>
                      <Trash2 size={15} /> Delete
                    </button>
                  </>
                ) : b.available_copies > 0 ? (
                  <button onClick={() => handleRequestLoan(b)}>
                    <BookOpen size={15} /> Request loan
                  </button>
                ) : (
                  <button onClick={() => handleReserve(b)}>
                    <Bookmark size={15} /> Reserve
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {books.length > PAGE_SIZE && (
        <div className="pagination">
          <button
            type="button"
            className="btn-light"
            disabled={currentPage === 1}
            onClick={() => setPage(currentPage - 1)}
          >
            <ChevronLeft size={16} /> Previous
          </button>
          <span className="page-info">
            Page {currentPage} of {totalPages}
          </span>
          <button
            type="button"
            className="btn-light"
            disabled={currentPage === totalPages}
            onClick={() => setPage(currentPage + 1)}
          >
            Next <ChevronRight size={16} />
          </button>
        </div>
      )}
    </div>
  )
}