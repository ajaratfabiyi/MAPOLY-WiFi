import React, { useEffect, useState } from 'react';
import { Megaphone, X } from 'lucide-react';
import { apiListPublicAnnouncements, PublicAnnouncement } from '../lib/api';

export const AnnouncementBanner: React.FC = () => {
  const [announcements, setAnnouncements] = useState<PublicAnnouncement[]>([]);
  const [dismissedIds, setDismissedIds] = useState<number[]>([]);

  useEffect(() => {
    let active = true;
    apiListPublicAnnouncements()
      .then((items) => {
        if (active) setAnnouncements(items);
      })
      .catch(() => {
        // Silently ignore if announcements endpoint fails on captive load
      });
    return () => {
      active = false;
    };
  }, []);

  const visible = announcements.filter((a) => !dismissedIds.includes(a.id));
  if (visible.length === 0) return null;

  return (
    <div className="w-full bg-[#3D1152] text-white border-b border-[#F0A030]/40">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2.5 space-y-2">
        {visible.map((item) => (
          <div
            key={item.id}
            className="flex items-start sm:items-center justify-between gap-3 text-xs sm:text-sm"
          >
            <div className="flex items-start sm:items-center gap-2.5 min-w-0">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#F0A030] text-[#222222] font-bold text-[11px] uppercase tracking-wider shrink-0">
                <Megaphone className="w-3 h-3" />
                Notice
              </span>
              <p className="text-white/95 leading-snug break-words">{item.message}</p>
            </div>
            <button
              type="button"
              onClick={() => setDismissedIds((prev) => [...prev, item.id])}
              className="text-white/75 hover:text-white p-1 shrink-0 cursor-pointer"
              aria-label="Dismiss announcement"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
