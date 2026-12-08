import BrandLogo from './BrandLogo'

function BookIllustration() {
  return (
    <svg className="auth-illustration" viewBox="0 0 320 200" fill="none" aria-hidden="true">
      <rect x="20" y="172" width="280" height="6" rx="3" fill="#EAF5F1" opacity="0.5" />

      <rect x="40" y="84" width="28" height="88" rx="4" fill="#EAF5F1" opacity="0.92" />
      <rect x="46" y="98" width="16" height="3" rx="1.5" fill="#095655" />
      <rect x="46" y="106" width="16" height="3" rx="1.5" fill="#095655" />

      <rect x="72" y="100" width="24" height="72" rx="4" fill="#0C9289" />
      <rect x="77" y="112" width="14" height="3" rx="1.5" fill="#EAF5F1" />

      <rect x="100" y="76" width="30" height="96" rx="4" fill="#095655" stroke="#EAF5F1" strokeOpacity="0.4" />
      <rect x="106" y="92" width="18" height="3" rx="1.5" fill="#EAF5F1" />
      <rect x="106" y="100" width="18" height="3" rx="1.5" fill="#EAF5F1" />

      <rect x="136" y="96" width="26" height="76" rx="4" fill="#EAF5F1" opacity="0.75" transform="rotate(-12 149 172)" />

      <rect x="180" y="150" width="120" height="22" rx="5" fill="#0C9289" />
      <rect x="190" y="128" width="104" height="22" rx="5" fill="#EAF5F1" opacity="0.92" />
      <rect x="184" y="106" width="112" height="22" rx="5" fill="#095655" stroke="#EAF5F1" strokeOpacity="0.4" />
      <circle cx="250" cy="86" r="6" fill="#EAF5F1" opacity="0.8" />
    </svg>
  )
}

export default function AuthLayout({ children }) {
  return (
    <div className="auth-page">
      <section className="auth-brand">
        <div className="auth-logo">
          <BrandLogo size={64} />
        </div>
        <h1 className="auth-title">
          <span>Library</span>
          <span>Directory</span>
        </h1>
        <p className="auth-tagline">Discover. Explore. Learn.</p>
        <p className="auth-welcome">
          Welcome to your community library. Browse the catalog, reserve your next
          read, and keep track of every loan in one place.
        </p>
        <BookIllustration />
      </section>

      <section className="auth-form-side">
        <div className="auth-card">{children}</div>
      </section>
    </div>
  )
}