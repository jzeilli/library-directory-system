import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ChevronDown,
  User,
  Settings,
  KeyRound,
  LogOut,
  Moon,
  Sun,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import Avatar from './Avatar'

export default function ProfileMenu({ onNavigate }) {
  const { session, profile, signOut } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const boxRef = useRef(null)

  // Dark mode: remembered in the browser
  const [dark, setDark] = useState(() => {
    try {
      return localStorage.getItem('theme') === 'dark'
    } catch {
      return false
    }
  })

  useEffect(() => {
    if (dark) {
      document.documentElement.setAttribute('data-theme', 'dark')
    } else {
      document.documentElement.removeAttribute('data-theme')
    }
    try {
      localStorage.setItem('theme', dark ? 'dark' : 'light')
    } catch {
      // ignore
    }
  }, [dark])

  useEffect(() => {
    function handleClick(e) {
      if (boxRef.current && !boxRef.current.contains(e.target)) {
        setOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  const name = profile?.full_name || session?.user?.email || 'Library Member'
  const email = session?.user?.email || ''

  function go(path) {
    setOpen(false)
    onNavigate?.()
    navigate(path)
  }

  async function handleLogout() {
    setOpen(false)

    const ok = window.confirm('Are you sure you want to log out?')
    if (!ok) return

    await signOut()
    navigate('/login')
  }

  return (
    <div className="profile-menu" ref={boxRef}>
      <button
        type="button"
        className="profile-trigger"
        onClick={() => setOpen((current) => !current)}
        aria-expanded={open}
        aria-label="Open profile menu"
      >
        <span className="profile-text">
          <span className="user-name">{name}</span>
          <span className="profile-email">{email}</span>
        </span>

        <Avatar url={profile?.avatar_url} name={name} />

        <ChevronDown
          size={18}
          className={open ? 'chevron open' : 'chevron'}
        />
      </button>

      {open && (
        <div className="dropdown">
          <div className="dropdown-head">
            <div className="dropdown-name">{name}</div>
            <div className="dropdown-email">{email}</div>
          </div>

          <button type="button" className="menu-item" onClick={() => go('/profile')}>
            <User size={18} />
            My Profile
          </button>

          <button type="button" className="menu-item" onClick={() => go('/account-settings')}>
            <Settings size={18} />
            Account Settings
          </button>

          <button type="button" className="menu-item" onClick={() => go('/change-password')}>
            <KeyRound size={18} />
            Change Password
          </button>

          <button type="button" className="menu-item" onClick={() => setDark((d) => !d)}>
            {dark ? <Sun size={18} /> : <Moon size={18} />}
            {dark ? 'Light mode' : 'Dark mode'}
          </button>

          <button type="button" className="menu-item danger" onClick={handleLogout}>
            <LogOut size={18} />
            Logout
          </button>
        </div>
      )}
    </div>
  )
}