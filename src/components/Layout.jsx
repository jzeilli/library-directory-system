
import { useState } from 'react'
import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard,
  BookOpen,
  PenLine,
  ClipboardList,
  Menu,
  X,
  Library,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import ProfileMenu from './ProfileMenu'

export default function Layout({ children }) {
  const { isAdmin } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)

  const links = isAdmin
    ? [
        { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
        { to: '/', label: 'Book Collection', icon: BookOpen },
        { to: '/authors', label: 'Authors', icon: PenLine },
        { to: '/loans', label: 'Loan Management', icon: ClipboardList },
      ]
    : [
        { to: '/', label: 'Book Collection', icon: BookOpen },
        { to: '/my-loans', label: 'My Loans', icon: ClipboardList },
      ]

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
    </div>
  )
}
