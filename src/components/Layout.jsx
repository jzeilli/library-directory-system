import { useState } from 'react'
import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard,
  BookOpen,
  PenLine,
  ClipboardList,
  LogOut,
  Menu,
  X,
  Library,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'

export default function Layout({ children }) {
  const { session, profile, isAdmin, signOut } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)

  const links = isAdmin
    ? [
        { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { to: '/', label: 'Books', icon: BookOpen },
        { to: '/authors', label: 'Authors', icon: PenLine },
        { to: '/loans', label: 'Loans', icon: ClipboardList },
      ]
    : [
        { to: '/', label: 'Books', icon: BookOpen },
        { to: '/my-loans', label: 'My Loans', icon: ClipboardList },
      ]

  const displayName = profile?.full_name || session.user.email
  const initial = displayName.charAt(0).toUpperCase()

  return (
    <div className="app-shell">
      {/* Top bar, shown only on tablets and phones */}
      <header className="mobile-bar">
        <div className="brand">
          <span className="brand-icon">
            <Library size={20} />
          </span>
          <span>Library Directory</span>
        </div>
        <button
          className="icon-btn"
          onClick={() => setMenuOpen((open) => !open)}
          aria-label="Toggle menu"
        >
          {menuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </header>

      <aside className={menuOpen ? 'sidebar open' : 'sidebar'}>
        <div className="brand brand-desktop">
          <span className="brand-icon">
            <Library size={20} />
          </span>
          <span>Library Directory</span>
        </div>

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
                <Icon size={18} />
                <span>{link.label}</span>
              </NavLink>
            )
          })}
        </nav>

        <div className="user-box">
          <div className="user-info">
            <div className="avatar">{initial}</div>
            <div style={{ minWidth: 0 }}>
              <div className="user-name">{displayName}</div>
              <div className="user-role">{profile?.role}</div>
            </div>
          </div>
          <button className="logout-btn" onClick={signOut}>
            <LogOut size={16} />
            Logout
          </button>
        </div>
      </aside>

      <main className="main">
        <div className="content">{children}</div>
      </main>
    </div>
  )
}