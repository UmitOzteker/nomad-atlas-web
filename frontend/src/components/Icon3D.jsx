export default function Icon3D({ name = 'globe', size = 44 }) {
  const icons = {
    globe: (
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none">
        <defs>
          <radialGradient id="globeSphere" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#7dd3fc" />
            <stop offset="45%" stopColor="#0284c7" />
            <stop offset="100%" stopColor="#0f172a" />
          </radialGradient>
          <linearGradient id="globeRing" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#fde047" />
            <stop offset="100%" stopColor="#f97316" />
          </linearGradient>
        </defs>
        <circle cx="32" cy="32" r="22" fill="url(#globeSphere)" />
        <path
          d="M22 20C25 18 30 19 31 23C32 27 27 29 28 33C29 37 35 36 36 41C37 45 31 48 27 46"
          stroke="#6ee7b7"
          strokeWidth="4.5"
          strokeLinecap="round"
        />
        <path
          d="M38 17C42 20 45 25 43 29C41 33 37 31 38 35"
          stroke="#6ee7b7"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <ellipse
          cx="32"
          cy="32"
          rx="28"
          ry="10"
          transform="rotate(-24 32 32)"
          stroke="url(#globeRing)"
          strokeWidth="3.5"
        />
        <circle cx="24" cy="21" r="4" fill="white" fillOpacity="0.35" />
      </svg>
    ),
    journal: (
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none">
        <defs>
          <linearGradient id="bookCover" x1="12" y1="10" x2="52" y2="54" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#fb923c" />
            <stop offset="100%" stopColor="#e11d48" />
          </linearGradient>
          <linearGradient id="bookSpine" x1="12" y1="10" x2="22" y2="54" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#fed7aa" />
            <stop offset="100%" stopColor="#be123c" />
          </linearGradient>
        </defs>
        <rect x="14" y="10" width="38" height="44" rx="8" fill="url(#bookCover)" />
        <path d="M14 18C14 13.5817 17.5817 10 22 10V54C17.5817 54 14 50.4183 14 46V18Z" fill="url(#bookSpine)" />
        <rect x="27" y="20" width="18" height="11" rx="3" fill="white" fillOpacity="0.9" />
        <rect x="27" y="36" width="14" height="3.5" rx="1.75" fill="white" fillOpacity="0.65" />
        <rect x="27" y="42" width="10" height="3.5" rx="1.75" fill="white" fillOpacity="0.45" />
      </svg>
    ),
    plane: (
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none">
        <defs>
          <linearGradient id="pinBody" x1="18" y1="8" x2="46" y2="56" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#34d399" />
            <stop offset="100%" stopColor="#059669" />
          </linearGradient>
        </defs>
        <path
          d="M32 8C20.954 8 12 16.954 12 28C12 41.5 32 56 32 56C32 56 52 41.5 52 28C52 16.954 43.046 8 32 8Z"
          fill="url(#pinBody)"
        />
        <circle cx="32" cy="27" r="9" fill="#ecfdf5" />
        <circle cx="32" cy="27" r="4.5" fill="#059669" />
      </svg>
    ),
    checklist: (
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none">
        <defs>
          <linearGradient id="card3d" x1="10" y1="10" x2="54" y2="54" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#a78bfa" />
            <stop offset="100%" stopColor="#4f46e5" />
          </linearGradient>
        </defs>
        <rect x="12" y="10" width="40" height="44" rx="10" fill="url(#card3d)" />
        <path
          d="M22 25L26 29L34 21"
          stroke="#fde047"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <rect x="38" y="23" width="8" height="4" rx="2" fill="white" fillOpacity="0.8" />
        <path
          d="M22 39L26 43L34 35"
          stroke="#6ee7b7"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <rect x="38" y="37" width="8" height="4" rx="2" fill="white" fillOpacity="0.8" />
      </svg>
    ),
  };

  return (
    <div className="icon-3d-box" style={{ width: size + 12, height: size + 12 }}>
      {icons[name] || icons.globe}
    </div>
  );
}