import React from 'react';

interface BrandLogoProps {
  className?: string;
  title?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  className = 'w-8 h-8',
  title = 'MAPOLY WiFi Logo',
}) => {
  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label={title}
    >
      <rect width="100" height="100" fill="#FFFFFF" />
      <polygon points="48,20 80,20 80,48 20,48" fill="#F4364A" />
      <polygon points="48,52 48,80 20,80" fill="#F4364A" />
      <polygon points="80,52 80,80 52,80" fill="#F4364A" />
    </svg>
  );
};
