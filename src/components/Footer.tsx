import React from 'react';
import { Wifi } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-slate-900 text-slate-300 border-t border-slate-800 py-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
        <div className="flex items-center gap-2">
          <span className="w-6 h-6 rounded-md bg-emerald-600 flex items-center justify-center text-white">
            <Wifi className="w-3.5 h-3.5" />
          </span>
          <span className="font-display font-extrabold text-sm text-white">
            MAPOLY<span className="text-emerald-400">WiFi</span>
          </span>
        </div>
        <p className="text-center sm:text-right">© {new Date().getFullYear()} Moshood Abiola Polytechnic (MAPOLY). All rights reserved.</p>
      </div>
    </footer>
  );
};
