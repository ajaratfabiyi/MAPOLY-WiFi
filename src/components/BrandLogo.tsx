import React from 'react';

interface BrandLogoProps {
  className?: string;
  title?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  className = 'w-8 h-8',
  title = 'Moshood Abiola Polytechnic (MAPOLY) Logo',
}) => {
  return (
    <div
      className={`bg-white rounded-lg p-0.5 flex items-center justify-center overflow-hidden ${className}`}
    >
      <img
        src="/assets/aistudio/mapolyloho_969b5312.webp"
        alt={title}
        className="w-full h-full object-contain"
        decoding="async"
      />
    </div>
  );
};
