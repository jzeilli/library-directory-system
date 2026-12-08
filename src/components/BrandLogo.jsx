export default function BrandLogo({ size = 56 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="ld-logo-gradient" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop stopColor="#095655" />
          <stop offset="1" stopColor="#0C9289" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="18" fill="url(#ld-logo-gradient)" />
      <path
        d="M32 22C27 19 20 18.5 14 20.5V43c6-2 13-1.5 18 1.5 5-3 12-3.5 18-1.5V20.5C44 18.5 37 19 32 22Z"
        fill="#EAF5F1"
      />
      <path d="M32 22v22.5" stroke="#095655" strokeWidth="2" strokeLinecap="round" />
      <circle cx="46" cy="13" r="3" fill="#EAF5F1" />
      <circle cx="54" cy="20" r="2" fill="#EAF5F1" opacity="0.7" />
      <path d="M46 13l8 7" stroke="#EAF5F1" strokeWidth="1.5" opacity="0.7" />
    </svg>
  )
}