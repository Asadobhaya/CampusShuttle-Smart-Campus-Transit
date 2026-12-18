export default function StaticHeroSvg() {
  return (
    <svg
      viewBox="0 0 520 240"
      className="w-100 h-auto rounded-3 border"
      style={{
        background: 'linear-gradient(155deg, #142B4A 0%, #203F64 100%)',
        borderColor: 'rgba(34, 211, 238, 0.25)',
      }}
      role="img"
      aria-label="Vector schematic of CampusShuttle corridor connecting Faizabad, Expressway stops, and IST Campus"
    >
      <defs>
        <radialGradient id="csCampusGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#2DD4BF" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#2DD4BF" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Architectural telemetry coordinate grid */}
      <g stroke="rgba(45, 212, 191, 0.1)" strokeWidth="1">
        <line x1="0" y1="60" x2="520" y2="60" />
        <line x1="0" y1="120" x2="520" y2="120" />
        <line x1="0" y1="180" x2="520" y2="180" />
        <line x1="130" y1="0" x2="130" y2="240" />
        <line x1="260" y1="0" x2="260" y2="240" />
        <line x1="390" y1="0" x2="390" y2="240" />
      </g>

      {/* Margalla Hills subtle topographic horizon */}
      <path
        d="M 0 205 Q 95 162 195 186 T 370 168 T 520 182 L 520 240 L 0 240 Z"
        fill="rgba(13, 148, 136, 0.1)"
      />

      {/* Campus destination signal ring */}
      <circle cx="458" cy="64" r="44" fill="url(#csCampusGlow)" />
      <circle cx="458" cy="64" r="24" fill="none" stroke="rgba(45, 212, 191, 0.25)" strokeWidth="1" />

      {/* Corridor road casing & animated vector path */}
      <path
        d="M 52 178 C 148 178, 192 92, 304 102 C 378 108, 412 68, 458 64"
        fill="none"
        stroke="rgba(255, 255, 255, 0.14)"
        strokeWidth="16"
        strokeLinecap="round"
      />
      <path
        d="M 52 178 C 148 178, 192 92, 304 102 C 378 108, 412 68, 458 64"
        fill="none"
        stroke="#087F8C"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path
        d="M 52 178 C 148 178, 192 92, 304 102 C 378 108, 412 68, 458 64"
        fill="none"
        stroke="#2DD4BF"
        strokeWidth="2"
        strokeDasharray="7 7"
        strokeLinecap="round"
      />

      {/* Corridor stop nodes */}
      <g>
        <circle cx="52" cy="178" r="8" fill="#087F8C" stroke="#FFFFFF" strokeWidth="2.2" />
        <text x="58" y="206" textAnchor="middle" fill="#E2E8F0" fontSize="11" fontWeight="600">
          Faizabad
        </text>
      </g>

      <g>
        <circle cx="222" cy="112" r="7" fill="#203F64" stroke="#22D3EE" strokeWidth="2.2" />
        <text x="222" y="139" textAnchor="middle" fill="#CBD5E1" fontSize="11" fontWeight="600">
          Koral Chowk
        </text>
      </g>

      <g>
        <circle cx="458" cy="64" r="10" fill="#142B4A" stroke="#22D3EE" strokeWidth="2.6" />
        <circle cx="458" cy="64" r="4" fill="#22D3EE" />
        <text x="448" y="96" textAnchor="middle" fill="#FFFFFF" fontSize="11.5" fontWeight="700">
          IST Campus
        </text>
      </g>

      {/* Realistic side-profile shuttle coach vector */}
      <g transform="translate(314, 102) rotate(-9)">
        <rect x="-24" y="-12" width="48" height="22" rx="6" fill="#F8FAFC" stroke="#142B4A" strokeWidth="1.8" />
        <path d="M -22 3 L 22 3" stroke="#087F8C" strokeWidth="3.5" />
        <rect x="-18" y="-8" width="11" height="8" rx="1.8" fill="#203F64" />
        <rect x="-4" y="-8" width="11" height="8" rx="1.8" fill="#203F64" />
        <rect x="10" y="-8" width="9" height="8" rx="1.8" fill="#22D3EE" />
        <circle cx="-13" cy="11" r="4" fill="#142B4A" stroke="#FFFFFF" strokeWidth="1.4" />
        <circle cx="13" cy="11" r="4" fill="#142B4A" stroke="#FFFFFF" strokeWidth="1.4" />
      </g>

      <text x="18" y="24" fill="#5EEAD4" fontSize="10" fontWeight="700" letterSpacing="1.1">
        EXPRESSWAY CORRIDOR TELEMETRY
      </text>
    </svg>
  );
}
