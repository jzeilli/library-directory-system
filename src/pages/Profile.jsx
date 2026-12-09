import { useRef, useState } from 'react'
import { Camera, Trash2, Save, X, Mail, ShieldCheck, CalendarDays } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import ProfileHero from '../components/ProfileHero'

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const MAX_BYTES = 2 * 1024 * 1024
const BUCKET = 'avatars'

function ProfileForm({ profile, userId, email, refreshProfile }) {
  const fileInput = useRef(null)
  const [fullName, setFullName] = useState(profile.full_name || '')
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState('')
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  function pickFile(e) {
    const chosen = e.target.files[0]
    e.target.value = ''
    if (!chosen) return

    setMessage('')
    setError('')

    if (!ALLOWED_TYPES.includes(chosen.type)) {
      setError('Please choose a JPG, PNG, or WEBP image.')
      return
    }
    if (chosen.size > MAX_BYTES) {
      setError('The image is too big. The maximum size is 2 MB.')
      return
    }

    if (preview) URL.revokeObjectURL(preview)
    setFile(chosen)
    setPreview(URL.createObjectURL(chosen))
  }

  // Delete older pictures in this user's folder, keeping only one file name
  async function removeOldFiles(keepName) {
    const { data } = await supabase.storage.from(BUCKET).list(userId)
    const old = (data || [])
      .filter((f) => f.name !== keepName)
      .map((f) => `${userId}/${f.name}`)
    if (old.length > 0) {
      await supabase.storage.from(BUCKET).remove(old)
    }
  }

  async function handleSave(e) {
    e.preventDefault()
    setMessage('')
    setError('')

    const name = fullName.trim()
    if (!name) {
      setError('Full name is required.')
      return
    }

    setSaving(true)
    const changes = { full_name: name }
    let newFileName = null

    if (file) {
      const ext =
        file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg'
      newFileName = `avatar-${Date.now()}.${ext}`
      const path = `${userId}/${newFileName}`

      const { error: uploadError } = await supabase.storage
        .from(BUCKET)
        .upload(path, file, { contentType: file.type })

      if (uploadError) {
        setSaving(false)
        setError(uploadError.message)
        return
      }
      changes.avatar_url = supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl
    }

    const { error: updateError } = await supabase
      .from('profiles')
      .update(changes)
      .eq('id', userId)

    if (updateError) {
      setSaving(false)
      setError(updateError.message)
      return
    }

    if (newFileName) await removeOldFiles(newFileName)
    await refreshProfile()

    if (preview) URL.revokeObjectURL(preview)
    setFile(null)
    setPreview('')
    setSaving(false)
    setMessage('Profile updated.')
  }

  async function handleRemovePicture() {
    const ok = window.confirm('Remove your profile picture?')
    if (!ok) return

    setMessage('')
    setError('')
    setSaving(true)

    const { error: updateError } = await supabase
      .from('profiles')
      .update({ avatar_url: null })
      .eq('id', userId)

    if (updateError) {
      setSaving(false)
      setError(updateError.message)
      return
    }

    await removeOldFiles(null)
    await refreshProfile()

    if (preview) URL.revokeObjectURL(preview)
    setFile(null)
    setPreview('')
    setSaving(false)
    setMessage('Profile picture removed.')
  }

  function handleCancel() {
    if (preview) URL.revokeObjectURL(preview)
    setFullName(profile.full_name || '')
    setFile(null)
    setPreview('')
    setMessage('')
    setError('')
  }

  const shownPicture = preview || profile.avatar_url
  const displayName = profile.full_name || email

  return (
    <form className="profile-card" onSubmit={handleSave}>
      <ProfileHero
        url={shownPicture}
        name={displayName}
        email={email}
        role={profile.role}
      />

      <div className="profile-body">
        <div className="profile-actions center">
          <button
            type="button"
            className="btn-light"
            onClick={() => fileInput.current.click()}
            disabled={saving}
          >
            <Camera size={16} />
            {profile.avatar_url || file ? 'Change picture' : 'Upload picture'}
          </button>
          {profile.avatar_url && (
            <button
              type="button"
              className="btn-danger-light"
              onClick={handleRemovePicture}
              disabled={saving}
            >
              <Trash2 size={16} /> Remove
            </button>
          )}
        </div>
        <p className="hint center">JPG, PNG, or WEBP. Maximum 2 MB.</p>
        {file && (
          <p className="hint center">
            New picture selected. Click Save changes to keep it.
          </p>
        )}
        <input
          ref={fileInput}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          style={{ display: 'none' }}
          onChange={pickFile}
        />

        <div className="field-stack">
          <label htmlFor="fullName">Full name</label>
          <input
            id="fullName"
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
          />
        </div>

        <div className="stat-tiles">
          <div className="mini-tile">
            <span className="mini-icon">
              <Mail size={18} />
            </span>
            <span className="mini-text">
              <small>Email</small>
              <strong>{email}</strong>
            </span>
          </div>
          <div className="mini-tile">
            <span className="mini-icon">
              <ShieldCheck size={18} />
            </span>
            <span className="mini-text">
              <small>Role</small>
              <strong className="cap">{profile.role}</strong>
            </span>
          </div>
          <div className="mini-tile">
            <span className="mini-icon">
              <CalendarDays size={18} />
            </span>
            <span className="mini-text">
              <small>Member since</small>
              <strong>{new Date(profile.created_at).toLocaleDateString()}</strong>
            </span>
          </div>
        </div>

        {error && <div className="alert alert-error">{error}</div>}
        {message && <div className="alert alert-success">{message}</div>}

        <div className="form-buttons">
          <button type="submit" disabled={saving}>
            <Save size={16} /> {saving ? 'Saving...' : 'Save changes'}
          </button>
          <button type="button" className="btn-light" onClick={handleCancel} disabled={saving}>
            <X size={16} /> Cancel
          </button>
        </div>
      </div>
    </form>
  )
}

export default function Profile() {
  const { session, profile, refreshProfile } = useAuth()

  return (
    <div className="center-page">
      <div className="center-heading">
        <h1 className="page-title">My Profile</h1>
        <p className="page-subtitle">View and update your personal information.</p>
      </div>

      {!profile ? (
        <p style={{ textAlign: 'center' }}>Loading...</p>
      ) : (
        <ProfileForm
          key={profile.id}
          profile={profile}
          userId={session.user.id}
          email={session.user.email}
          refreshProfile={refreshProfile}
        />
      )}
    </div>
  )
}