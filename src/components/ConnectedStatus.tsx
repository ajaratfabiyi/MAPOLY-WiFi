import React from 'react';
import {
  Wifi,
  ShieldCheck,
  HardDrive,
  Clock,
  Laptop,
  Smartphone,
  LogOut,
  PlusCircle,
  Activity,
  Zap,
} from 'lucide-react';
import { UserSession } from '../types';

interface ConnectedStatusProps {
  session: UserSession;
  onLogout: () => void;
  onOpenPayment?: () => void;
  onOpenSpeedTest: () => void;
}

export const ConnectedStatus: React.FC<ConnectedStatusProps> = ({
  session,
  onLogout,
  onOpenPayment,
  onOpenSpeedTest,
}) => {
  const isUnlimited = session.isUnlimitedData ?? true;


  return (
    <div className="bg-white rounded-2xl shadow-xl shadow-slate-200/60 border border-slate-200/80 overflow-hidden">
      {/* Active Session Header */}
      <div className="bg-gradient-to-r from-emerald-800 via-emerald-700 to-teal-800 text-white p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-500/20 text-emerald-200 text-xs font-semibold backdrop-blur-xs border border-emerald-400/20">
                <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                Authorized & Connected
              </span>
              <span className="text-xs text-emerald-200">· SSID: MAPOLY_STUDENT_WIFI</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold font-display tracking-tight text-white">
              {session.fullName}
            </h2>
            <div className="flex flex-wrap items-center gap-2 text-xs text-emerald-100/90 mt-1">
              <span className="font-mono font-bold text-white">{session.matricNo}</span>
              <span className="px-2 py-0.5 rounded bg-emerald-600/70 text-emerald-100 font-semibold uppercase text-[10px] tracking-wider">
                {session.userType || 'student'}
              </span>
              {session.email && (
                <>
                  <span>·</span>
                  <span>{session.email}</span>
                </>
              )}
              {session.department && (
                <>
                  <span>·</span>
                  <span>{session.department}</span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={onOpenSpeedTest}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-emerald-950 bg-white hover:bg-emerald-50 rounded-xl shadow-sm transition-all cursor-pointer"
            >
              <Activity className="w-3.5 h-3.5 text-emerald-600" />
              <span>Speed Test</span>
            </button>
            <button
              onClick={onLogout}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-white/10 hover:bg-white/20 border border-white/20 rounded-xl transition-all cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Disconnect</span>
            </button>
          </div>
        </div>
      </div>

      {/* Usage Analytics Grid */}
      <div className="p-6 sm:p-8 space-y-6">
        {/* Data Allowance Meter */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <HardDrive className="w-4 h-4 text-emerald-600" />
              <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Internet Subscription ({session.planName})
              </span>
            </div>
            <span className="text-sm font-bold font-mono text-emerald-800">
              {session.daysLeft > 0 ? `${session.daysLeft} Days Remaining` : 'Duration Expired'}
            </span>
          </div>

          {/* Unlimited Access Banner */}
          <div className="w-full bg-emerald-100 rounded-lg p-2.5 flex items-center justify-between text-xs text-emerald-900 font-semibold">
            <span>Access Type: Unlimited Campus High-Speed Internet</span>
            <span className="px-2 py-0.5 rounded bg-emerald-600 text-white font-bold text-[10px] uppercase">
              No Data Cap
            </span>
          </div>

          <div className="flex items-center justify-between text-xs text-slate-500 mt-2 font-mono">
            <span>Bound Device MAC: {session.macAddress}</span>
            <span>Validity: {session.expiresAt}</span>
          </div>
        </div>

        {/* Network & Session Meta */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl">
            <div className="flex items-center gap-1.5 text-slate-500 text-xs mb-1">
              <Clock className="w-3.5 h-3.5 text-emerald-600" />
              <span>Validity</span>
            </div>
            <p className="text-sm font-bold text-slate-900">{session.expiresAt}</p>
          </div>

          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl">
            <div className="flex items-center gap-1.5 text-slate-500 text-xs mb-1">
              <Laptop className="w-3.5 h-3.5 text-emerald-600" />
              <span>Devices</span>
            </div>
            <p className="text-sm font-bold text-slate-900 font-mono">
              {session.activeDevices} / {session.maxDevices} Active
            </p>
          </div>

          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl">
            <div className="flex items-center gap-1.5 text-slate-500 text-xs mb-1">
              <Wifi className="w-3.5 h-3.5 text-emerald-600" />
              <span>Assigned IP</span>
            </div>
            <p className="text-sm font-bold text-slate-900 font-mono">{session.ipAddress}</p>
          </div>

          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl">
            <div className="flex items-center gap-1.5 text-slate-500 text-xs mb-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>Access Point</span>
            </div>
            <p className="text-sm font-bold text-slate-900 truncate">ICT Annex AP-04</p>
          </div>
        </div>

        {/* Active Gateway Connection Bar */}
        <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3 bg-emerald-50/60 border border-emerald-100 rounded-xl p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-emerald-950">Campus Gateway Authorized</h4>
              <p className="text-xs text-emerald-800">
                You have active internet bandwidth routed through the MAPOLY core fiber switch.
              </p>
            </div>
          </div>
          <button
            onClick={onOpenSpeedTest}
            className="w-full sm:w-auto px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white text-xs font-bold rounded-lg shadow-sm transition-all whitespace-nowrap cursor-pointer"
          >
            Run Speed Test
          </button>
        </div>
      </div>
    </div>
  );
};
