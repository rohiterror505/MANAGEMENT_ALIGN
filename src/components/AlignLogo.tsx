import React from 'react';

interface AlignLogoProps {
  compact?: boolean;
  className?: string;
}

/**
 * Crisp vector mark for the ALIGN logo:
 * - Bold royal blue "A"
 * - Bold royal blue "L"
 * - Vertical orange pencil representing "I" (graphite tip, wood cone, orange barrel, yellow band & orange base)
 * - Bold vibrant orange "G" and "N"
 */
export const AlignLogo: React.FC<AlignLogoProps> = ({ compact = false, className = '' }) => {
  if (compact) {
    return (
      <svg
        viewBox="0 0 44 36"
        className={`h-6 w-auto ${className}`}
        role="img"
        aria-label="ALIGN"
      >
        {/* Capital A */}
        <text
          x="2"
          y="29.5"
          fontFamily="Inter, system-ui, -apple-system, sans-serif"
          fontSize="30"
          fontWeight="800"
          fill="#11509e"
        >
          A
        </text>
        {/* upright orange pencil aligned to exact baseline y=29.5 */}
        <g transform="translate(27, 0.7)">
          <polygon points="6,0 9.6,7.2 2.4,7.2" fill="#f3d8b6" />
          <polygon points="6,0 7.4,2.8 4.6,2.8" fill="#1e3a5f" />
          <rect x="2.4" y="7.2" width="7.2" height="16.5" rx="0.4" fill="#ee710c" />
          <rect x="2.4" y="23.4" width="7.2" height="2.8" fill="#facc15" />
          <rect x="2.4" y="26.2" width="7.2" height="2.6" rx="0.5" fill="#e05d00" />
          <rect x="4.6" y="7.2" width="1.1" height="16.2" fill="#f58a2d" opacity="0.55" />
        </g>
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 130 38"
      className={`h-[26px] w-auto ${className}`}
      role="img"
      aria-label="ALIGN"
    >
      {/* Bold uppercase A */}
      <text
        x="2"
        y="31"
        fontFamily="Inter, system-ui, -apple-system, sans-serif"
        fontSize="33"
        fontWeight="800"
        fill="#11509e"
      >
        A
      </text>

      {/* Bold uppercase L */}
      <path d="M29 7 H35.8 V25.8 H47 V31 H29 Z" fill="#11509e" />

      {/* Upright orange pencil representing "I" */}
      <g transform="translate(52.5, 2.5)">
        {/* Wooden cone */}
        <polygon points="5.2,0 10.4,8.5 0,8.5" fill="#f5dcc0" />
        {/* Graphite tip */}
        <polygon points="5.2,0 7,3.0 3.4,3.0" fill="#1e3a5f" />
        {/* Orange shaft */}
        <rect x="0" y="8.5" width="10.4" height="15.2" fill="#ee710c" />
        {/* Highlight rib for crisp 3D pencil feel */}
        <rect x="3.1" y="8.5" width="1.8" height="15.2" fill="#f59337" opacity="0.65" />
        <rect x="7.4" y="8.5" width="1.6" height="15.2" fill="#cf5700" opacity="0.4" />
        {/* Yellow ferrule band */}
        <rect x="0" y="23.5" width="10.4" height="2.6" fill="#fde047" />
        {/* Dark orange eraser base */}
        <rect x="0" y="26.1" width="10.4" height="2.4" rx="0.6" fill="#e05d00" />
      </g>

      {/* Bold uppercase G in orange */}
      <text
        x="68.5"
        y="31"
        fontFamily="Inter, system-ui, -apple-system, sans-serif"
        fontSize="33"
        fontWeight="800"
        fill="#ee710c"
      >
        G
      </text>

      {/* Bold uppercase N in orange (complete & unclipped) */}
      <text
        x="98"
        y="31"
        fontFamily="Inter, system-ui, -apple-system, sans-serif"
        fontSize="33"
        fontWeight="800"
        fill="#ee710c"
      >
        N
      </text>
    </svg>
  );
};
