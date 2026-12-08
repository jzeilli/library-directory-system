import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { User, Mail, Lock, UserPlus } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { setRememberMe } from '../lib/supabase'
import AuthLayout from '../components/AuthLayout'
import AuthField from '../components/AuthField'

export default function Signup() {
  const { signUp } = useAuth()
  const navigate = useNavigate()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setInfo('')

    if (!fullName.trim()) {
      setError('Please enter your full name.')
      return
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.')
      return
    }
    if (password !== confirm) {
      setError('Passwords do not match.')
      return
    }

    setSubmitting(true)
    setRememberMe(true)
    const { data, error: signUpError } = await signUp(
      fullName.trim(),
      email.trim(),
      password
    )
    setSubmitting(false)

    if (signUpError) {
      setError(signUpError.message)
    } else if (data.user && data.user.identities && data.user.identities.length === 0) {
      setError('An account with this email already exists. Try logging in instead.')
    } else if (data.session) {
      navigate('/')
    } else {
      setInfo('Account created! Check your email to confirm it, then log in.')
    }
  }

  return (
    <AuthLayout>
      <h2>Create Your Account</h2>
      <p className="auth-intro">
        Join Library Directory to browse, reserve, and borrow books.
      </p>

      <form onSubmit={handleSubmit}>
        <AuthField
          id="fullName"
          label="Full name"
          icon={User}
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder="Juan Dela Cruz"
          autoComplete="name"
        />
        <AuthField
          id="email"
          label="Email address"
          icon={Mail}
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          autoComplete="email"
        />
        <AuthField
          id="password"
          label="Password"
          icon={Lock}
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="At least 6 characters"
          autoComplete="new-password"
        />
        <AuthField
          id="confirm"
          label="Confirm password"
          icon={Lock}
          type="password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          placeholder="Type your password again"
          autoComplete="new-password"
        />

        {error && <div className="alert alert-error">{error}</div>}
        {info && <div className="alert alert-success">{info}</div>}

        <button type="submit" className="auth-submit" disabled={submitting}>
          <UserPlus size={18} />
          {submitting ? 'Creating account...' : 'Sign Up'}
        </button>
      </form>

      <p className="auth-switch">
        Already have an account? <Link to="/login">Login</Link>
      </p>
    </AuthLayout>
  )
}