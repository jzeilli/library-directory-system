import Avatar from './Avatar'

export default function ProfileHero({ url, name, email, role }) {
  return (
    <>
      <div className="profile-banner" />
      <div className="profile-avatar-wrap">
        <div className="avatar-ring">
          <Avatar url={url} name={name} size={112} />
        </div>
      </div>
      <div className="profile-identity">
        <h2>{name}</h2>
        <p>{email}</p>
        <span className="role-badge">{role}</span>
      </div>
    </>
  )
}