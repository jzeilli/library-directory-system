export default function Avatar({ url, name, size = 38 }) {
  const initial = (name || '?').charAt(0).toUpperCase()

  if (url) {
    return (
      <img
        className="avatar-img"
        src={url}
        alt={name || 'Profile picture'}
        style={{ width: size, height: size }}
      />
    )
  }

  return (
    <div
      className="avatar"
      style={{ width: size, height: size, fontSize: size * 0.42 }}
    >
      {initial}
    </div>
  )
}