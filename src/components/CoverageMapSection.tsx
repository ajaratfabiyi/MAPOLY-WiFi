import React, { useState } from 'react';
import { MapPin, Wifi, Users, Activity, Signal, CheckCircle2 } from 'lucide-react';
import { HOTSPOT_LOCATIONS } from '../data/mockData';
import { HotspotLocation } from '../types';

interface CoverageMapSectionProps {
  onOpenSpeedTest: () => void;
}

export const CoverageMapSection: React.FC<CoverageMapSectionProps> = ({ onOpenSpeedTest }) => {
  const [selectedHotspot, setSelectedHotspot] = useState<HotspotLocation>(HOTSPOT_LOCATIONS[0]);

  return (
    <section id="hotspots-section" className="py-16 sm:py-24 bg-slate-50 border-t border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200 mb-3">
              <MapPin className="w-3.5 h-3.5 text-emerald-600" />
              <span>Campus Wireless Coverage</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold font-display text-slate-900 tracking-tight">
              MAPOLY Ojere Hotspot Zones
            </h2>
            <p className="text-base text-slate-600 mt-2 max-w-xl">
              Locate high-density access points across all polytechnic schools, laboratories, and lecture theaters.
            </p>
          </div>

          <button
            onClick={onOpenSpeedTest}
            className="self-start md:self-auto flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white text-xs font-bold rounded-xl shadow-sm transition-all cursor-pointer whitespace-nowrap"
          >
            <Activity className="w-4 h-4" />
            <span>Test Current Campus Speed</span>
          </button>
        </div>

        {/* Hotspots Interactive Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          {/* List of Hotspots */}
          <div className="space-y-3 lg:col-span-1">
            {HOTSPOT_LOCATIONS.map((loc) => {
              const isSelected = selectedHotspot.id === loc.id;
              return (
                <button
                  key={loc.id}
                  onClick={() => setSelectedHotspot(loc)}
                  className={`w-full text-left p-4 rounded-xl border transition-all cursor-pointer flex items-center justify-between ${
                    isSelected
                      ? 'bg-white border-emerald-500 shadow-md ring-1 ring-emerald-500'
                      : 'bg-white/80 border-slate-200 hover:bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                        isSelected
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      <Wifi className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">{loc.name}</h4>
                      <p className="text-xs text-slate-500">{loc.area}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-mono font-bold text-emerald-700 block">
                      {loc.avgSpeedMbps} Mbps
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {loc.signalStrength}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Selected Hotspot Deep Details Card */}
          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-slate-100">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                  {selectedHotspot.area}
                </span>
                <h3 className="text-2xl font-bold font-display text-slate-900 mt-0.5">
                  {selectedHotspot.name}
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-3 py-1 bg-emerald-50 text-emerald-800 text-xs font-bold rounded-lg border border-emerald-200">
                  Signal: {selectedHotspot.signalStrength}
                </span>
                <span className="px-3 py-1 bg-slate-100 text-slate-700 text-xs font-mono rounded-lg">
                  {selectedHotspot.activeAccessPoints} Radios Active
                </span>
              </div>
            </div>

            <p className="text-sm text-slate-600 my-6 leading-relaxed">
              {selectedHotspot.description}
            </p>

            {/* Performance Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
                <div className="flex items-center gap-2 text-slate-500 text-xs mb-1">
                  <Activity className="w-4 h-4 text-emerald-600" />
                  <span>Average Bandwidth</span>
                </div>
                <p className="text-xl font-bold font-mono text-slate-900">
                  {selectedHotspot.avgSpeedMbps} Mbps
                </p>
                <span className="text-[11px] text-slate-400">Fiber Gigabit Uplink</span>
              </div>

              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
                <div className="flex items-center gap-2 text-slate-500 text-xs mb-1">
                  <Users className="w-4 h-4 text-emerald-600" />
                  <span>Connected Students</span>
                </div>
                <p className="text-xl font-bold font-mono text-slate-900">
                  {selectedHotspot.connectedStudents}
                </p>
                <span className="text-[11px] text-slate-400">Within threshold capacity</span>
              </div>

              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
                <div className="flex items-center gap-2 text-slate-500 text-xs mb-1">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Coverage Reliability</span>
                </div>
                <p className="text-xl font-bold font-mono text-slate-900">99.8%</p>
                <span className="text-[11px] text-slate-400">Solar & Generator Backed</span>
              </div>
            </div>

            {/* Quick Tip for this Location */}
            <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-xl text-xs text-emerald-900 flex items-center justify-between">
              <span>
                💡 <strong>Location Hint:</strong> Strongest signal is located within 25 meters of the ceiling-mounted Cisco & MikroTik APs.
              </span>
              <button
                onClick={onOpenSpeedTest}
                className="font-bold underline text-emerald-800 hover:text-emerald-950 ml-3 whitespace-nowrap cursor-pointer"
              >
                Run diagnostic
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
