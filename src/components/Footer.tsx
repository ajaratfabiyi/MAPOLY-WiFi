import React from 'react';
import { Wifi } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-emerald-950 text-white border-t border-emerald-900 py-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-emerald-100/90">
        <div className="flex items-center gap-2">
          <span className="w-6 h-6 rounded-md bg-white flex items-center justify-center text-emerald-900">
            <Wifi className="w-3.5 h-3.5 stroke-[2.5]" />
          </span>
          <span className="font-display font-extrabold text-sm text-white">
            MAPOLY<span className="text-emerald-300">WiFi</span>
          </span>
        </div>
        <p className="text-center sm:text-right text-emerald-200">© {new Date().getFullYear()} Moshood Abiola Polytechnic (MAPOLY). All rights reserved.</p>
      </div>
    </footer>
  );
};
