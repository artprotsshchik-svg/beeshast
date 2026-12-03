import React from 'react';
import type { BeeSpeciesId } from '../game/types';
import { BEE_SPECIES } from '../game/catalog';

export const HoneyJarIcon: React.FC<{ className?: string }> = ({
  className = 'w-6 h-6',
}) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <rect
      x="6"
      y="3"
      width="12"
      height="3.5"
      rx="1.2"
      fill="#B45309"
      stroke="#1C1917"
      strokeWidth="1.5"
    />
    <path
      d="M5.5 8.5C5.5 7.4 6.4 6.5 7.5 6.5H16.5C17.6 6.5 18.5 7.4 18.5 8.5V18.5C18.5 20.1 17.2 21.5 15.5 21.5H8.5C6.8 21.5 5.5 20.1 5.5 18.5V8.5Z"
      fill="#F59E0B"
      stroke="#1C1917"
      strokeWidth="1.6"
    />
    <path
      d="M7 11.5C8.5 10.5 10 12.2 12 11.4C14 10.6 15.5 12 17 11.2V18.5C17 19.3 16.3 20 15.5 20H8.5C7.7 20 7 19.3 7 18.5V11.5Z"
      fill="#FDE047"
    />
    <path d="M8.5 9H15.5" stroke="#FEF9C3" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

export const PollenFlowerIcon: React.FC<{ className?: string }> = ({
  className = 'w-6 h-6',
}) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <circle cx="12" cy="6.5" r="3" fill="#FFFBEB" stroke="#1C1917" strokeWidth="1.4" />
    <circle cx="17.2" cy="10.2" r="3" fill="#FFFBEB" stroke="#1C1917" strokeWidth="1.4" />
    <circle cx="15.2" cy="16.2" r="3" fill="#FFFBEB" stroke="#1C1917" strokeWidth="1.4" />
    <circle cx="8.8" cy="16.2" r="3" fill="#FFFBEB" stroke="#1C1917" strokeWidth="1.4" />
    <circle cx="6.8" cy="10.2" r="3" fill="#FFFBEB" stroke="#1C1917" strokeWidth="1.4" />
    <circle cx="12" cy="12" r="3.8" fill="#FACC15" stroke="#1C1917" strokeWidth="1.5" />
  </svg>
);

export const BeeAvatarIcon: React.FC<{
  speciesId: BeeSpeciesId;
  className?: string;
}> = ({ speciesId, className = 'w-8 h-8' }) => {
  const sp = BEE_SPECIES[speciesId];
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <ellipse
        cx="13"
        cy="10"
        rx="6"
        ry="4"
        transform="rotate(-18 13 10)"
        fill={sp.wingTint}
        stroke="#1C1917"
        strokeWidth="1.4"
      />
      <ellipse
        cx="16"
        cy="18"
        rx="9.5"
        ry="7"
        fill={sp.bodyColor}
        stroke="#1C1917"
        strokeWidth="1.8"
      />
      <rect x="11" y="12" width="2.8" height="12" rx="1" fill={sp.stripeColor} />
      <rect x="16" y="11.5" width="2.8" height="13" rx="1" fill={sp.stripeColor} />
      <circle cx="22" cy="16.5" r="1.5" fill="#1C1917" />
    </svg>
  );
};
