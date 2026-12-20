import React from 'react';
import alignLogoImg from '../assets/align-logo.png';

interface AlignLogoProps {
  compact?: boolean;
  className?: string;
}

/**
 * Official aLIGN logo image asset (bundled via Vite for both local & GitHub Pages paths).
 */
export const AlignLogo: React.FC<AlignLogoProps> = ({ compact = false, className = '' }) => {
  if (compact) {
    return (
      <div
        className={`w-[34px] h-[22px] overflow-hidden flex items-center ${className}`}
        aria-label="aLIGN"
      >
        <img
          src={alignLogoImg}
          alt="aLIGN"
          className="h-[22px] w-auto max-w-none object-left select-none"
          draggable={false}
        />
      </div>
    );
  }

  return (
    <img
      src={alignLogoImg}
      alt="aLIGN"
      className={`h-[26px] w-auto object-contain select-none ${className}`}
      draggable={false}
    />
  );
};
