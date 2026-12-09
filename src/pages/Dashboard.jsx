
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  BookOpen,
  Users,
  BookMarked,
  Clock,
  Inbox,
  Bookmark,
  RefreshCw,
  ArrowRight,
  Sparkles,
} from 'lucide-react'
import { supabase } from '../lib/supabase'

const stats = [
  { key: 'total_books', label: 'Books in Collection', icon: BookOpen },
  { key: 'total_members', label: 'Library Members', icon: Users },
  { key: 'active_loans', label: 'Active Loans', icon: BookMarked },
  { key: 'overdue_loans', label: 'Overdue Books', icon: Clock },
  { key: 'pending_loan_requests', label: 'Pending Requests', icon: Inbox },
  { key: 'pending_reservations', label: 'Reservations', icon: Bookmark },
]

export default function Dashboard() {
  const [summary, setSummary] = useState(null)
  const [books, setBooks] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    async function loadDashboard() {
      setLoading(true)
      setError('')

      const [summaryResult, booksResult] = await Promise.all([
        supabase
          .from('dashboard_summary')
          .select('*')
          .maybeSingle(),

        supabase
          .from('book_catalog')
          .select('*')
          .order('title', { ascending: true })
          .limit(4),
      ])

      if (summaryResult.error) {
        setError(summaryResult.error.message)
      } else {
        setSummary(summaryResult.data)
      }

      if (booksResult.error) {
        console.error('Unable to load featured books:', booksResult.error.message)
      } else {
        setBooks(booksResult.data || [])
      }

      setLoading(false)
    }

    loadDashboard()
  }, [refreshKey])

  return (
    <div className="editorial-dashboard">

      {/* PAGE HEADER */}
      <div className="dashboard-topline">
        <div>
          <span className="eyebrow">THE READING ROOM / OVERVIEW</span>
          <h1 className="page-title">Library Overview</h1>
        </div>

        <button
          className="dashboard-refresh"
          onClick={() => setRefreshKey((k) => k + 1)}
          disabled={loading}
        >
          <RefreshCw size={15} className={loading ? 'spin' : ''} />
          {loading ? 'Loading...' : 'Refresh'}
        </button>
      </div>

      {/* HERO SECTION */}
      <section className="editorial-hero">
        <div className="hero-copy">
          <span className="hero-kicker">
            <Sparkles size={14} /> A WORLD OF STORIES AWAITS
          </span>

          <h2>
            Discover the
            <br />
            beauty of <em>reading.</em>
          </h2>

          <p>
            Every book opens a new door. Explore your library,
            discover stories, and find your next favorite read.
          </p>

          <Link to="/" className="hero-button">
            Explore the Collection <ArrowRight size={17} />
          </Link>
        </div>

        <div className="hero-art">
          <div className="hero-decoration hero-decoration-one" />
          <div className="hero-decoration hero-decoration-two" />

          <div className="hero-book hero-book-back">
            <span>THE ART OF</span>
            <strong>STORIES</strong>
          </div>

          <div className="hero-book hero-book-front">
            <BookOpen size={38} strokeWidth={1} />
            <span>THE READING</span>
            <strong>ROOM</strong>
            <small>EST. FOR THE LOVE OF BOOKS</small>
          </div>

          <span className="hero-art-caption">A PLACE FOR EVERY STORY</span>
        </div>
      </section>

      {/* STATISTICS */}
      <section className="dashboard-stats-section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">YOUR LIBRARY AT A GLANCE</span>
            <h2>Library Statistics</h2>
          </div>
          <span className="live-label">LIVE SUMMARY</span>
        </div>

        {error && <div className="alert alert-error">Error: {error}</div>}

        {!loading && !error && !summary && (
          <p>No dashboard data available.</p>
        )}

        <div className="editorial-stat-grid">
          {stats.map((item) => {
            const Icon = item.icon

            return (
              <div className="editorial-stat-card" key={item.key}>
                <div className="editorial-stat-top">
                  <span className="editorial-stat-icon">
                    <Icon size={19} strokeWidth={1.6} />
                  </span>
                  <span className="stat-decoration">✦</span>
                </div>

                <div className="editorial-stat-number">
                  {loading ? '—' : summary?.[item.key] ?? 0}
                </div>

                <div className="editorial-stat-label">{item.label}</div>
              </div>
            )
          })}
        </div>
      </section>

      {/* FEATURED BOOKS */}
      <section className="featured-section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">A LITTLE SOMETHING TO READ</span>
            <h2>From Our Collection</h2>
            <p>Take a look at the books waiting to be discovered.</p>
          </div>

          <Link to="/" className="text-link">
            View all books <ArrowRight size={16} />
          </Link>
        </div>

        {books.length === 0 ? (
          <div className="empty-featured">
            <BookOpen size={30} />
            <p>No books are available to feature yet.</p>
          </div>
        ) : (
          <div className="featured-book-grid">
            {books.map((book) => (
              <article className="featured-book-card" key={book.id}>
                <div className="featured-book-cover">
                  {book.cover_url ? (
                    <img src={book.cover_url} alt={book.title} />
                  ) : (
                    <div className="featured-cover-placeholder">
                      <BookOpen size={36} strokeWidth={1.2} />
                      <span>THE READING ROOM</span>
                    </div>
                  )}
                </div>

                <div className="featured-book-info">
                  <span className="featured-book-category">
                    {book.category || 'FROM THE COLLECTION'}
                  </span>

                  <h3>{book.title}</h3>

                  <p>{book.authors || 'Author not listed'}</p>

                  <span className="featured-book-availability">
                    {Number(book.available_copies) > 0
                      ? 'Available to borrow'
                      : 'Currently unavailable'}
                  </span>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* BOTTOM MESSAGE */}
      <footer className="dashboard-footer">
        <span>THE READING ROOM</span>
        <p>Where every page holds a possibility.</p>
      </footer>
    </div>
  )
}
