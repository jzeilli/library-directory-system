import { useEffect, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import {
  LayoutDashboard,
  BookOpen,
  PenLine,
  ClipboardList,
  Users,
  Heart,
  Menu,
  X,
  Library,
} from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import ProfileMenu from './ProfileMenu'
import LoanNotifications from './LoanNotifications'

export default function Layout({ children }) {
  const { isAdmin, session } = useAuth()
  const { pathname } = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const [hasNewLoan, setHasNewLoan] = useState(false)

  const links = isAdmin
    ? [
        { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
        { to: '/', label: 'Book Collection', icon: BookOpen },
        { to: '/authors', label: 'Authors', icon: PenLine },
        { to: '/loans', label: 'Loan Management', icon: ClipboardList },
        { to: '/users', label: 'Users', icon: Users },
      ]
    : [
        { to: '/', label: 'Book Collection', icon: BookOpen },
        { to: '/my-loans', label: 'My Loans', icon: ClipboardList },
        { to: '/saved-books', label: 'Saved Books', icon: Heart },
      ]

  // Record each new sign-in once, so the admin can see who uses the system
  useEffect(() => {
    if (!session) return
    const user = session.user
    const flag = `login-logged-${user.id}-${user.last_sign_in_at}`

    try {
      if (sessionStorage.getItem(flag)) return
      sessionStorage.setItem(flag, '1')
    } catch {
      // if storage is blocked, we still try to record
    }

    supabase
      .from('login_activity')
      .insert({
        user_id: user.id,
        email: user.email,
        full_name: user.user_metadata?.full_name || user.user_metadata?.name || null,
      })
      .then(() => {})
  }, [session])

  // Members: show a green dot on "My Loans" when a loan was approved and not seen yet
  useEffect(() => {
    if (!session || isAdmin) return

    const userId = session.user.id

    async function checkNew() {
      let lastSeen = ''
      try {
        lastSeen = localStorage.getItem(`loans-seen-${userId}`) || ''
      } catch {
        // ignore
      }

      let query = supabase
        .from('loans')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', userId)
        .eq('status', 'active')
      if (lastSeen) {
        query = query.gt('borrowed_at', lastSeen)
      }

      const { count } = await query
      setHasNewLoan((count || 0) > 0)
    }

    checkNew()

    const channel = supabase
      .channel(`menu-dot-${userId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'loans',
          filter: `user_id=eq.${userId}`,
        },
        () => checkNew()
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [session, isAdmin, pathname])

  return (
    <div className="app-shell">

      {/* MOBILE HEADER */}
      <header className="mobile-bar">
        <button
          type="button"
          className="icon-btn"
          onClick={() => setMenuOpen((open) => !open)}
          aria-label="Toggle menu"
        >
          {menuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </header>

      {/* SIDEBAR */}
      <aside className={menuOpen ? 'sidebar open' : 'sidebar'}>

        <div className="sidebar-section-label">LIBRARY MENU</div>

        <nav className="nav-list">
          {links.map((link) => {
            const Icon = link.icon
            const showDot =
              link.to === '/my-loans' && hasNewLoan && pathname !== '/my-loans'

            return (
              <NavLink
                key={link.to}
                to={link.to}
                end
                className={({ isActive }) =>
                  isActive ? 'nav-link active' : 'nav-link'
                }
                onClick={() => setMenuOpen(false)}
              >
                <Icon size={18} strokeWidth={1.7} />
                <span>{link.label}</span>
                {showDot && <span className="new-dot" title="New approved loan" />}
              </NavLink>
            )
          })}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-note">
            <span className="sidebar-note-line" />
            <p>A place for every story.</p>
          </div>
        </div>
      </aside>

      {/* MAIN AREA */}
      <main className="main">

        {/* TOP HEADER */}
        <header className="main-topbar">
          <div className="topbar-brand">
            <Library size={25} strokeWidth={1.6} />

            <div className="brand-copy">
              <span className="brand-name">THE READING ROOM</span>
              <span className="brand-subtitle">LIBRARY DIRECTORY</span>
            </div>
          </div>

          <ProfileMenu
            onNavigate={() => setMenuOpen(false)}
          />
        </header>

        {/* PAGE CONTENT */}
        <div className="content">
          {children}
        </div>

      </main>

      {/* LOAN POPUPS + SOUND */}
      <LoanNotifications />
    </div>
  )
}