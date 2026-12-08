import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Mail, Lock, LogIn } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { supabase, setRememberMe } from '../lib/supabase'
import AuthLayout from '../components/AuthLayout'
import AuthField from '../components/AuthField'

export default function Login() {
  const { signIn } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(true)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [resetting, setResetting] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setInfo('')
    setSubmitting(true)

    setRememberMe(remember)
    const { error: signInError } = await signIn(email.trim(), password)

    setSubmitting(false)
    if (signInError) {
      setError(signInError.message)
    } else {
      navigate('/')
    }
  }

  async function handleForgot() {
    setError('')
    setInfo('')

    if (!email.trim()) {
      setError('Type your email in the box above first, then click "Forgot password?".')
      return
    }

    setResetting(true)
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(
      email.trim(),
      { redirectTo: `${window.location.origin}/reset-password` }
    )
    setResetting(false)

    if (resetError) {
      setError(resetError.message)
    } else {
      setInfo(
        'If an account exists for that email, a password reset link has been sent. Check your inbox.'
      )
    }
  }

  return (
    <AuthLayout>
      <h2>Welcome Back!</h2>
      <p className="auth-intro">Log in to continue to your library.</p>

      <form onSubmit={handleSubmit}>
        <AuthField
          id="email"
          label="Email"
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
          placeholder="Your password"
          autoComplete="current-password"
        />

        <div className="auth-row">
          <label className="remember">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
            />
            Remember me
          </label>
          <button
            type="button"
            className="link-btn"
            onClick={handleForgot}
            disabled={resetting}
          >
            {resetting ? 'Sending...' : 'Forgot password?'}
          </button>
        </div>

        {error && <div className="alert alert-error">{error}</div>}
        {info && <div className="alert alert-success">{info}</div>}

        <button type="submit" className="auth-submit" disabled={submitting}>
          <LogIn size={18} />
          {submitting ? 'Logging in...' : 'Login'}
        </button>
      </form>

      <p className="auth-switch">
        Don&apos;t have an account? <Link to="/signup">Sign Up</Link>
      </p>
    </AuthLayout>
  )
}