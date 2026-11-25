import React, { useState } from 'react';
import {
  BarChart3,
  Coins,
  CreditCard,
  FileText,
  Layers,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  Radio,
  Settings,
  ShieldBan,
  ShieldPlus,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { UserSession } from '../types';
import { apiAdminGetUserCounts } from '../lib/adminApi';
import { AdminUsersSection } from './admin/AdminUsersSection';
import { AdminGatedSection } from './admin/AdminGatedSection';
import {
  AdminAdminsSection,
  AdminAnnouncementsSection,
  AdminAuditSection,
  AdminBlocksSection,
  AdminNetworkSection,
  AdminOverviewCountsSection,
  AdminPaymentsSection,
  AdminPlansSection,
  AdminPointsSummarySection,
  AdminReportsSection,
  AdminSettingsSection,
} from './admin/AdminOperationsSections';

export type AdminSectionId =
  | 'dashboard'
  | 'users'
  | 'admins'
  | 'gated'
  | 'network'
  | 'blocks'
  | 'points'
  | 'payments'
  | 'plans'
  | 'announcements'
  | 'reports'
  | 'audit'
  | 'settings';

interface AdminDashboardProps {
  session: UserSession;
  onLogout: () => void;
}

const NAV_ITEMS: Array<{
  id: AdminSectionId;
  label: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'users', label: 'Users', icon: Users },
  { id: 'admins', label: 'Admins', icon: ShieldPlus },
  { id: 'gated', label: 'Gated accounts', icon: UserCheck },
  { id: 'network', label: 'Live network', icon: Radio },
  { id: 'blocks', label: 'Blocks', icon: ShieldBan },
  { id: 'points', label: 'Points', icon: Coins },
  { id: 'payments', label: 'Payments', icon: CreditCard },
  { id: 'plans', label: 'Plans', icon: Layers },
  { id: 'announcements', label: 'Announcements', icon: Megaphone },
  { id: 'reports', label: 'Reports', icon: BarChart3 },
  { id: 'audit', label: 'Audit', icon: FileText },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  session,
  onLogout,
}) => {
  const [activeSection, setActiveSection] = useState<AdminSectionId>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [countsRefreshKey, setCountsRefreshKey] = useState(0);

  const selectSection = (id: AdminSectionId) => {
    setActiveSection(id);
    setMobileMenuOpen(false);
  };

  const activeLabel =
    NAV_ITEMS.find((item) => item.id === activeSection)?.label || 'Dashboard';

  return (
    <div className="w-full max-w-7xl mx-auto overflow-x-hidden">
      <div className="bg-white border border-[#D4D4D4] rounded-2xl shadow-sm overflow-hidden flex flex-col lg:flex-row min-h-[720px]">
        {/* Mobile Header Strip */}
        <div className="lg:hidden bg-[#3D1152] text-white px-4 py-3 flex items-center justify-between gap-3 border-b-4 border-[#F0A030]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="bg-white p-1 rounded-md shrink-0">
              <BrandLogo className="h-7 w-7 object-contain" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#F0A030] uppercase tracking-wider truncate">
                MAPOLY WiFi Admin
              </p>
              <p className="text-sm font-bold truncate">{activeLabel}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white shrink-0 cursor-pointer"
            aria-label="Toggle admin menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Left-hand Navigation Sidebar */}
        <aside
          className={`${
            mobileMenuOpen ? 'block' : 'hidden'
          } lg:block w-full lg:w-64 shrink-0 bg-[#3D1152] text-white flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-[#D4D4D4]`}
        >
          <div>
            <div className="hidden lg:flex items-center gap-3 px-5 py-5 border-b border-white/15">
              <div className="bg-white p-1.5 rounded-lg shrink-0">
                <BrandLogo className="h-8 w-8 object-contain" />
              </div>
              <div className="min-w-0">
                <h1 className="text-sm font-bold font-display text-white leading-tight truncate">
                  MAPOLY WiFi Admin
                </h1>
                <p className="text-[11px] text-[#F0A030] truncate">
                  {session.email || 'Administrator'}
                </p>
              </div>
            </div>

            <nav className="p-3 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectSection(item.id)}
                    className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      isActive
                        ? 'bg-[#F0A030] text-[#222222] font-bold'
                        : 'text-white/90 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="p-3 border-t border-white/15">
            <div className="lg:hidden px-3 py-1.5 text-[11px] text-white/80 truncate">
              {session.email}
            </div>
            <button
              type="button"
              onClick={onLogout}
              className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-white/90 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              <span>Sign out</span>
            </button>
          </div>
        </aside>

        {/* Main Content Viewport */}
        <div className="flex-1 min-w-0 bg-[#F2F2F2]/40 flex flex-col">
          {/* Top bar */}
          <header className="hidden lg:flex items-center justify-between gap-8 px-6 py-4 bg-white border-b border-[#E5E5E5]">
            <div className="text-sm font-bold text-[#1B2A4A] whitespace-nowrap shrink-0">
              Admin · {activeLabel}
            </div>
            <div className="flex items-center gap-4 text-xs text-[#555555]">
              <span className="truncate max-w-xs">{session.email}</span>
              <button
                type="button"
                onClick={onLogout}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#F2F2F2] hover:bg-[#1B2A4A] text-[#222222] hover:text-white font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign out
              </button>
            </div>
          </header>

          <div className="flex-1 min-w-0 p-4 sm:p-6">
            {activeSection === 'dashboard' && (
              <AdminOverviewCountsSection refreshTrigger={countsRefreshKey} />
            )}
            {activeSection === 'users' && (
              <AdminUsersSection
                currentAdminId={session.id}
                currentAdminEmail={session.email}
              />
            )}
            {activeSection === 'admins' && (
              <AdminAdminsSection isAdmin={Boolean(session.isAdmin)} />
            )}
            {activeSection === 'gated' && (
              <AdminGatedSection currentAdminId={session.id} />
            )}
            {activeSection === 'network' && <AdminNetworkSection />}
            {activeSection === 'blocks' && <AdminBlocksSection />}
            {activeSection === 'points' && (
              <AdminPointsSummarySection onGoToUsers={() => setActiveSection('users')} />
            )}
            {activeSection === 'payments' && <AdminPaymentsSection />}
            {activeSection === 'plans' && <AdminPlansSection />}
            {activeSection === 'announcements' && <AdminAnnouncementsSection />}
            {activeSection === 'reports' && <AdminReportsSection />}
            {activeSection === 'audit' && <AdminAuditSection />}
            {activeSection === 'settings' && (
              <AdminSettingsSection
                onDatabaseReset={() => {
                  setCountsRefreshKey((k) => k + 1);
                  apiAdminGetUserCounts().catch(() => {});
                }}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
