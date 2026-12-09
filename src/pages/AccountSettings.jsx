import { Link } from 'react-router-dom'
import {
  User,
  Mail,
  ShieldCheck,
  CalendarDays,
  Camera,
  UserCog,
  KeyRound,
  ChevronRight,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import ProfileHero from '../components/ProfileHero'

export default function AccountSettings() {
  const { session, profile } = useAuth()

  return (
    <div className="center-page">
      <div className="center-heading">
        <h1 className="page-title">Account Settings</h1>
        <p className="page-subtitle">Your account details and quick actions.</p>
      </div>

      {!profile ? (
        <p style={{ textAlign: 'center' }}>Loading...</p>
      ) : (
        <div className="profile-card">
          <ProfileHero
            url={profile.avatar_url}
            name={profile.full_name || session.user.email}
            email={session.user.email}
            role={profile.role}
          />

          <div className="profile-body">
            <ul className="detail-list">
              <li>
                <span className="mini-icon">
                  <User size={18} />
                </span>
                <span className="detail-text">
                  <small>Full name</small>
                  <strong>{profile.full_name}</strong>
                </span>
              </li>
              <li>
                <span className="mini-icon">
                  <Mail size={18} />
                </span>
                <span className="detail-text">
                  <small>Email</small>
                  <strong>{session.user.email}</strong>
                </span>
              </li>
              <li>
                <span className="mini-icon">
                  <ShieldCheck size={18} />
                </span>
                <span className="detail-text">
                  <small>Role</small>
                  <strong className="cap">{profile.role}</strong>
                </span>
              </li>
              <li>
                <span className="mini-icon">
                  <CalendarDays size={18} />
                </span>
                <span className="detail-text">
                  <small>Member since</small>
                  <strong>{new Date(profile.created_at).toLocaleDateString()}</strong>
                </span>
              </li>
              <li>
                <span className="mini-icon">
                  <Camera size={18} />
                </span>
                <span className="detail-text">
                  <small>Profile picture</small>
                  <strong>{profile.avatar_url ? 'Uploaded' : 'Not set'}</strong>
                </span>
              </li>
            </ul>

            <p className="hint center">
              Your email is your login and can&apos;t be changed here. Your role is set
              by the library administrator.
            </p>

            <div className="action-grid">
              <Link to="/profile" className="action-tile">
                <span className="mini-icon">
                  <UserCog size={18} />
                </span>
                <span className="detail-text">
                  <strong>Edit profile</strong>
                  <small>Change your name and picture</small>
                </span>
                <ChevronRight size={18} />
              </Link>
              <Link to="/change-password" className="action-tile">
                <span className="mini-icon">
                  <KeyRound size={18} />
                </span>
                <span className="detail-text">
                  <strong>Change password</strong>
                  <small>Keep your account secure</small>
                </span>
                <ChevronRight size={18} />
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}