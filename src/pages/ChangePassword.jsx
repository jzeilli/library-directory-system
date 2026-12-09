
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Lock, Save, X, KeyRound } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import AuthField from '../components/AuthField'

function passwordScore(pw) {
  let score = 0
  if (pw.length >= 6) score++
  if (pw.length >= 10) score++
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) score++
  return score
}

const SCORE_LABELS = ['', 'Weak', 'Fair', 'Good', 'Strong']

export default function ChangePassword() {
  const { session } = useAuth()
  const navigate = useNavigate()

  const [current, setCurrent] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const score = passwordScore(newPassword)

  async function handleSubmit(e) {
    e.preventDefault()
    setMessage('')
    setError('')

    if (!current) {
      setError('Please enter your current password.')
      return
    }

    if (newPassword.length < 6) {
      setError('The new password must be at least 6 characters.')
      return
    }

    if (newPassword !== confirm) {
      setError('The new password and confirmation do not match.')
      return
    }

    if (newPassword === current) {
      setError('The new password must be different from the current one.')
      return
    }

    if (!session?.user?.email) {
      setError('Your session has expired. Please log in again.')
      return
    }

    setSaving(true)

    try {
      const { error: checkError } =
        await supabase.auth.signInWithPassword({
          email: session.user.email,
          password: current,
        })

      if (checkError) {
        setError('Your current password is incorrect.')
        return
      }

      const { error: updateError } =
        await supabase.auth.updateUser({
          password: newPassword,
        })

      if (updateError) {
        setError(updateError.message)
        return
      }

      setMessage('Password changed successfully!')
      setCurrent('')
      setNewPassword('')
      setConfirm('')
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  function handleCancel() {
    navigate('/settings', { replace: true })
  }

  return (
    <div className="center-page narrow">
      <div className="center-heading">
        <h1 className="page-title">Change Password</h1>
        <p className="page-subtitle">
          Choose a new password for your account.
        </p>
      </div>

      <div className="profile-card">
        <div className="profile-banner small" />

        <div className="profile-avatar-wrap">
          <div className="avatar-ring icon-ring">
            <KeyRound size={46} />
          </div>
        </div>

        <div className="profile-body">
          <div
            className="profile-identity"
            style={{ padding: 0, marginBottom: '1rem' }}
          >
            <h2>Update your password</h2>
            <p>Use at least 6 characters.</p>
          </div>

          <form onSubmit={handleSubmit}>
            <AuthField
              id="current"
              label="Current password"
              icon={Lock}
              type="password"
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
              placeholder="Your current password"
              autoComplete="current-password"
            />

            <AuthField
              id="newPassword"
              label="New password"
              icon={Lock}
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="At least 6 characters"
              autoComplete="new-password"
            />

            {newPassword && (
              <div className={`strength level-${score}`}>
                <div className="strength-bars">
                  <span />
                  <span />
                  <span />
                  <span />
                </div>
                <small>{SCORE_LABELS[score] || 'Too short'}</small>
              </div>
            )}

            <AuthField
              id="confirm"
              label="Confirm new password"
              icon={Lock}
              type="password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="Type the new password again"
              autoComplete="new-password"
            />

            {error && (
              <div className="alert alert-error">{error}</div>
            )}

            {message && (
              <div className="alert alert-success">{message}</div>
            )}

            <div className="form-buttons">
              <button type="submit" disabled={saving}>
                <Save size={16} />
                {saving ? 'Saving...' : 'Save changes'}
              </button>

              <button
                type="button"
                className="btn-light"
                onClick={() => navigate('/account-settings')}
                disabled={saving}
              >
                <X size={16} /> Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
