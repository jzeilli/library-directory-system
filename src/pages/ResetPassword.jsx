import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Lock, KeyRound } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabase'
import AuthLayout from '../components/AuthLayout'
import AuthField from '../components/AuthField'

export default function ResetPassword() {
  const { session, loading } = useAuth()
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    if (password.length < 6) {
      setError('Password must be at least 6 characters.')
      return
    }
    if (password !== confirm) {
      setError('Passwords do not match.')
      return
    }

    setSubmitting(true)
    const { error: updateError } = await supabase.auth.updateUser({ password })
    setSubmitting(false)

    if (updateError) {
      setError(updateError.message)
    } else {
      setDone(true)
      setTimeout(() => navigate('/'), 1500)
    }
  }

  if (loading) {
    return (
      <AuthLayout>
        <h2>Checking your reset link...</h2>
      </AuthLayout>
    )
  }

  if (!session) {
    return (
      <AuthLayout>
        <h2>Link not valid</h2>
        <p className="auth-intro">
          This password reset link is invalid or has expired. Please request a new one
          from the login page.
        </p>
        <Link to="/login">Back to Login</Link>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout>
      <h2>Set a New Password</h2>
      <p className="auth-intro">Choose a new password for your account.</p>

      <form onSubmit={handleSubmit}>
        <AuthField
          id="password"
          label="New password"
          icon={Lock}
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="At least 6 characters"
          autoComplete="new-password"
        />
        <AuthField
          id="confirm"
          label="Confirm new password"
          icon={Lock}
          type="password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          placeholder="Type it again"
          autoComplete="new-password"
        />

        {error && <div className="alert alert-error">{error}</div>}
        {done && (
          <div className="alert alert-success">
            Password updated! Taking you to the library...
          </div>
        )}

        <button type="submit" className="auth-submit" disabled={submitting || done}>
          <KeyRound size={18} />
          {submitting ? 'Saving...' : 'Update Password'}
        </button>
      </form>
    </AuthLayout>
  )
}