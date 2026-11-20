import React from 'react';
import { BrandLogo } from './BrandLogo';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-[#3D1152] text-white border-t-2 border-[#F0A030] py-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/95">
        <div className="flex items-center gap-2.5">
          <BrandLogo className="w-7 h-7 shadow-xs shrink-0" />
          <span className="font-display font-extrabold text-sm text-white">
            MAPOLY<span className="text-[#F0A030]">WiFi</span>
          </span>
        </div>
        <p className="text-center sm:text-right text-white/90">
          © {new Date().getFullYear()} Moshood Abiola Polytechnic (MAPOLY). All rights reserved.
        </p>
      </div>
    </footer>
  );
};
