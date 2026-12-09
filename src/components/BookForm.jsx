import { useRef, useState } from 'react'
import { ImagePlus, Trash2, Save, X, BookOpen } from 'lucide-react'

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const MAX_BYTES = 2 * 1024 * 1024

export default function BookForm({
  book,
  authors,
  initialAuthorIds,
  onSave,
  onCancel,
  saving,
}) {
  const coverInput = useRef(null)
  const [title, setTitle] = useState(book?.title || '')
  const [isbn, setIsbn] = useState(book?.isbn || '')
  const [category, setCategory] = useState(book?.category || '')
  const [totalCopies, setTotalCopies] = useState(book?.total_copies ?? 1)
  const [authorIds, setAuthorIds] = useState(initialAuthorIds || [])
  const [coverFile, setCoverFile] = useState(null)
  const [coverPreview, setCoverPreview] = useState('')
  const [removeCover, setRemoveCover] = useState(false)
  const [formError, setFormError] = useState('')

  const shownCover = coverPreview || (removeCover ? '' : book?.cover_url || '')

  function toggleAuthor(id) {
    setAuthorIds((current) =>
      current.includes(id) ? current.filter((x) => x !== id) : [...current, id]
    )
  }

  function pickCover(e) {
    const chosen = e.target.files[0]
    e.target.value = ''
    if (!chosen) return

    if (!ALLOWED_TYPES.includes(chosen.type)) {
      setFormError('Please choose a JPG, PNG, or WEBP image for the cover.')
      return
    }
    if (chosen.size > MAX_BYTES) {
      setFormError('The cover image is too big. The maximum size is 2 MB.')
      return
    }

    setFormError('')
    if (coverPreview) URL.revokeObjectURL(coverPreview)
    setCoverFile(chosen)
    setCoverPreview(URL.createObjectURL(chosen))
    setRemoveCover(false)
  }

  function clearCover() {
    if (coverPreview) URL.revokeObjectURL(coverPreview)
    setCoverFile(null)
    setCoverPreview('')
    if (book?.cover_url) setRemoveCover(true)
  }

  function handleSubmit(e) {
    e.preventDefault()
    const copies = Number(totalCopies)

    if (!title.trim()) {
      setFormError('Title is required.')
      return
    }
    if (!Number.isInteger(copies) || copies < 0) {
      setFormError('Total copies must be a whole number, 0 or more.')
      return
    }

    setFormError('')
    onSave(
      {
        title: title.trim(),
        isbn: isbn.trim() || null,
        category: category.trim() || null,
        total_copies: copies,
      },
      authorIds,
      coverFile,
      removeCover && !coverFile
    )
  }

  return (
    <form className="modal" onSubmit={handleSubmit}>
      <h2 className="modal-title">{book ? 'Edit book' : 'Add book'}</h2>

      <div className="cover-picker">
        <div className="cover-preview">
          {shownCover ? (
            <img src={shownCover} alt="Book cover preview" />
          ) : (
            <div className="cover-placeholder">
              <BookOpen size={32} />
              <span>No cover</span>
            </div>
          )}
        </div>
        <div>
          <div className="profile-actions">
            <button
              type="button"
              className="btn-light"
              onClick={() => coverInput.current.click()}
              disabled={saving}
            >
              <ImagePlus size={16} />
              {shownCover ? 'Change cover' : 'Upload cover'}
            </button>
            {shownCover && (
              <button
                type="button"
                className="btn-danger-light"
                onClick={clearCover}
                disabled={saving}
              >
                <Trash2 size={16} /> Remove
              </button>
            )}
          </div>
          <p className="hint">JPG, PNG, or WEBP. Maximum 2 MB.</p>
          <input
            ref={coverInput}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            style={{ display: 'none' }}
            onChange={pickCover}
          />
        </div>
      </div>

      <div className="field-stack">
        <label htmlFor="bookTitle">Title</label>
        <input
          id="bookTitle"
          type="text"
          placeholder="Book title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </div>

      <div className="field-stack">
        <label htmlFor="bookIsbn">ISBN (optional)</label>
        <input
          id="bookIsbn"
          type="text"
          placeholder="ISBN"
          value={isbn}
          onChange={(e) => setIsbn(e.target.value)}
        />
      </div>

      <div className="field-stack">
        <label htmlFor="bookCategory">Category</label>
        <input
          id="bookCategory"
          type="text"
          placeholder="Category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        />
      </div>

      <div className="field-stack">
        <label htmlFor="bookCopies">Total copies</label>
        <input
          id="bookCopies"
          type="number"
          min="0"
          value={totalCopies}
          onChange={(e) => setTotalCopies(e.target.value)}
        />
      </div>

      <div className="field-stack">
        <label>Authors</label>
        {authors.length === 0 && <p className="hint">No authors yet.</p>}
        <div className="chip-list">
          {authors.map((a) => (
            <label
              key={a.id}
              className={authorIds.includes(a.id) ? 'chip-check on' : 'chip-check'}
            >
              <input
                type="checkbox"
                checked={authorIds.includes(a.id)}
                onChange={() => toggleAuthor(a.id)}
              />
              {a.name}
            </label>
          ))}
        </div>
      </div>

      {formError && <div className="alert alert-error">{formError}</div>}

      <div className="form-buttons">
        <button type="submit" disabled={saving}>
          <Save size={16} /> {saving ? 'Saving...' : 'Save'}
        </button>
        <button type="button" className="btn-light" onClick={onCancel} disabled={saving}>
          <X size={16} /> Cancel
        </button>
      </div>
    </form>
  )
}