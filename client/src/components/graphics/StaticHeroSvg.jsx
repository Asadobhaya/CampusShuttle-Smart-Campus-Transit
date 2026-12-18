export default function StaticHeroSvg() {
  return (
    <svg
      viewBox="0 0 460 220"
      className="w-100 h-auto rounded border"
      style={{
        background: 'linear-gradient(145deg, #142B4A 0%, #203F64 100%)',
        borderColor: 'var(--cs-border)',
      }}
      role="img"
      aria-label="Illustration of CampusShuttle corridor connecting Faizabad, Expressway stops, and IST Campus"
    >
      {/* Subtle coordinate grid */}
      <g stroke="rgba(34, 211, 238, 0.14)" strokeWidth="1">
        <line x1="0" y1="55" x2="460" y2="55" />
        <line x1="0" y1="110" x2="460" y2="110" />
        <line x1="0" y1="165" x2="460" y2="165" />
        <line x1="115" y1="0" x2="115" y2="220" />
        <line x1="230" y1="0" x2="230" y2="220" />
        <line x1="345" y1="0" x2="345" y2="220" />
      </g>

      {/* Curved corridor road */}
      <path
        d="M 38 165 C 140 165, 175 72, 275 82 C 345 90, 380 56, 422 54"
        fill="none"
        stroke="rgba(255, 255, 255, 0.18)"
        strokeWidth="18"
        strokeLinecap="round"
      />
      <path
        d="M 38 165 C 140 165, 175 72, 275 82 C 345 90, 380 56, 422 54"
        fill="none"
        stroke="#22D3EE"
        strokeWidth="2.5"
        strokeDasharray="8 6"
        strokeLinecap="round"
      />

      {/* Stop nodes */}
      <circle cx="48" cy="164" r="8" fill="#087F8C" stroke="#FFFFFF" strokeWidth="2" />
      <text x="48" y="192" textAnchor="middle" fill="#E2E8F0" fontSize="11" fontWeight="600">
        Faizabad
      </text>

      <circle cx="205" cy="96" r="7" fill="#B86E08" stroke="#FFFFFF" strokeWidth="2" />
      <text x="205" y="124" textAnchor="middle" fill="#E2E8F0" fontSize="11" fontWeight="600">
        Koral
      </text>

      <circle cx="414" cy="55" r="10" fill="#142B4A" stroke="#22D3EE" strokeWidth="2.5" />
      <text x="404" y="84" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="700">
        IST Campus
      </text>

      {/* Low-poly shuttle icon along curve */}
      <g transform="translate(268, 66)">
        <rect x="-18" y="-10" width="36" height="20" rx="5" fill="#087F8C" stroke="#FFFFFF" strokeWidth="2" />
        <rect x="-12" y="-6" width="10" height="7" rx="1.5" fill="#22D3EE" />
        <rect x="2" y="-6" width="10" height="7" rx="1.5" fill="#22D3EE" />
        <circle cx="-10" cy="11" r="3.5" fill="#142B4A" stroke="#FFFFFF" strokeWidth="1.2" />
        <circle cx="10" cy="11" r="3.5" fill="#142B4A" stroke="#FFFFFF" strokeWidth="1.2" />
      </g>

      <text x="16" y="24" fill="#94A3B8" fontSize="10" fontWeight="600">
        IST CORRIDOR VECTOR ILLUSTRATION • DEMO PROTOTYPE
      </text>
    </svg>
  );
}
