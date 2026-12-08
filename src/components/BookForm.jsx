import { useState } from 'react'

export default function BookForm({
  book,
  authors,
  initialAuthorIds,
  onSave,
  onCancel,
  saving,
}) {
  const [title, setTitle] = useState(book?.title || '')
  const [isbn, setIsbn] = useState(book?.isbn || '')
  const [category, setCategory] = useState(book?.category || '')
  const [totalCopies, setTotalCopies] = useState(book?.total_copies ?? 1)
  const [authorIds, setAuthorIds] = useState(initialAuthorIds || [])
  const [formError, setFormError] = useState('')

  function toggleAuthor(id) {
    setAuthorIds((current) =>
      current.includes(id) ? current.filter((x) => x !== id) : [...current, id]
    )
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
      authorIds
    )
  }

  return (
    <form
      onSubmit={handleSubmit}
      style={{ border: '1px solid #ccc', padding: '1rem', marginBottom: '1rem' }}
    >
      <h2>{book ? 'Edit book' : 'Add book'}</h2>
      <p>
        <input
          type="text"
          placeholder="Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </p>
      <p>
        <input
          type="text"
          placeholder="ISBN (optional)"
          value={isbn}
          onChange={(e) => setIsbn(e.target.value)}
        />
      </p>
      <p>
        <input
          type="text"
          placeholder="Category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        />
      </p>
      <p>
        Total copies:{' '}
        <input
          type="number"
          min="0"
          value={totalCopies}
          onChange={(e) => setTotalCopies(e.target.value)}
        />
      </p>

      <fieldset style={{ marginBottom: '1rem' }}>
        <legend>Authors</legend>
        {authors.length === 0 && <p>No authors yet.</p>}
        {authors.map((a) => (
          <label key={a.id} style={{ display: 'block' }}>
            <input
              type="checkbox"
              checked={authorIds.includes(a.id)}
              onChange={() => toggleAuthor(a.id)}
            />{' '}
            {a.name}
          </label>
        ))}
      </fieldset>

      {formError && <p style={{ color: 'red' }}>{formError}</p>}
      <button type="submit" disabled={saving}>
        {saving ? 'Saving...' : 'Save'}
      </button>{' '}
      <button type="button" onClick={onCancel} disabled={saving}>
        Cancel
      </button>
    </form>
  )
}