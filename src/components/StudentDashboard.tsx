import React, { useState, useEffect } from 'react';
import {
  Wifi,
  Clock,
  Laptop,
  Smartphone,
  LogOut,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  User,
  Mail,
  Lock,
  Calendar,
  Zap,
  Cpu,
  BadgeCheck,
  Check,
  ToggleLeft,
  ToggleRight,
  Settings as SettingsIcon,
  UserCheck,
  KeyRound,
  Save,
  Radio,
  CreditCard,
  ShoppingCart,
  Info,
  Trash2,
  Edit3,
  Plus,
  Tablet,
  Menu,
  X,
} from 'lucide-react';
import { UserSession, LinkedDevice, DataPlan, PaymentReceipt } from '../types';
import { DATA_PLANS } from '../data/mockData';
import { PaymentModal } from './PaymentModal';
import { DeviceMacModal } from './DeviceMacModal';

interface StudentDashboardProps {
  session: UserSession;
  onLogout: () => void;
  onUpdateSession: (updated: UserSession) => void;
  showToast: (msg: string) => void;
  initialTab?: 'overview' | 'manage-devices' | 'buy-plan' | 'profile' | 'settings';
}

export const StudentDashboard: React.FC<StudentDashboardProps> = ({
  session,
  onLogout,
  onUpdateSession,
  showToast,
  initialTab = 'overview',
}) => {
  // Navigation tabs: 'overview' | 'manage-devices' | 'buy-plan' | 'profile' | 'settings'
  const [activeTab, setActiveTab] = useState<'overview' | 'manage-devices' | 'buy-plan' | 'profile' | 'settings'>(initialTab);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // Sync activeTab when initialTab prop changes (e.g. after newly registering)
  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  // Selected plan for checkout modal
  const [selectedPlanForPayment, setSelectedPlanForPayment] = useState<DataPlan | null>(null);
  const [selectedTargetDevice, setSelectedTargetDevice] = useState<LinkedDevice | null>(null);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [showMacModal, setShowMacModal] = useState(false);

  // New device modal / form state
  const [isAddingDevice, setIsAddingDevice] = useState(false);
  const [newDeviceName, setNewDeviceName] = useState('Study Laptop');
  const [newDeviceType, setNewDeviceType] = useState<'laptop' | 'phone' | 'tablet'>('laptop');
  const [newDeviceMac, setNewDeviceMac] = useState('58:91:CF:7B:33:0A');

  // Inline rename state
  const [editingDeviceId, setEditingDeviceId] = useState<string | null>(null);
  const [editingDeviceName, setEditingDeviceName] = useState('');

  // Auto-renew state
  const [autoRenew, setAutoRenew] = useState(session.autoRenew ?? true);

  // Profile Edit State
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileFullName, setProfileFullName] = useState(session.fullName);
  const [profilePhone, setProfilePhone] = useState(session.phone || '08123456789');
  const [profileEmail, setProfileEmail] = useState(session.email || '');

  // Settings: Password Update Form State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmNewPassword, setShowConfirmNewPassword] = useState(false);
  const [passwordSuccessMessage, setPasswordSuccessMessage] = useState<string | null>(null);
  const [passwordErrorMessage, setPasswordErrorMessage] = useState<string | null>(null);

  // Settings: Notification Toggles
  const [smsAlerts, setSmsAlerts] = useState(true);
  const [emailReceipts, setEmailReceipts] = useState(true);

  // Handle Auto-Renew Toggle
  const handleToggleAutoRenew = () => {
    const nextVal = !autoRenew;
    setAutoRenew(nextVal);
    onUpdateSession({
      ...session,
      autoRenew: nextVal,
    });
    showToast(
      nextVal
        ? 'Auto-Renew is now ON. Plan will renew automatically on expiry.'
        : 'Auto-Renew is now OFF. Plan will expire at the end of the period.'
    );
  };

  // Handle Profile Save
  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSession({
      ...session,
      fullName: profileFullName.trim(),
      phone: profilePhone.trim(),
      email: profileEmail.trim(),
    });
    setIsEditingProfile(false);
    showToast('Profile updated successfully!');
  };

  // Password Strength Calculation (6+ characters check)
  const isNewPasswordMinLength = newPassword.length >= 6;
  const hasLetters = /[a-zA-Z]/.test(newPassword);
  const hasNumbers = /[0-9]/.test(newPassword);
  const newPasswordsMatch = confirmNewPassword.length > 0 && newPassword === confirmNewPassword;

  const calculatePasswordStrength = () => {
    if (newPassword.length === 0) {
      return { score: 0, text: 'Enter new password', color: 'bg-emerald-100', textClass: 'text-emerald-800/60' };
    }
    if (newPassword.length < 6) {
      return {
        score: 1,
        text: `Too Short (${6 - newPassword.length} more chars needed)`,
        color: 'bg-emerald-300',
        textClass: 'text-emerald-900 font-medium',
      };
    }
    if (hasLetters && hasNumbers && newPassword.length >= 8) {
      return { score: 4, text: 'Strong Password', color: 'bg-emerald-700', textClass: 'text-emerald-950 font-bold' };
    }
    if (hasLetters && hasNumbers) {
      return { score: 3, text: 'Good Password', color: 'bg-emerald-600', textClass: 'text-emerald-900 font-semibold' };
    }
    return { score: 2, text: 'Fair (6+ chars)', color: 'bg-emerald-400', textClass: 'text-emerald-900 font-medium' };
  };

  const strength = calculatePasswordStrength();

  // Handle Password Update Form Submit
  const handleUpdatePassword = (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordErrorMessage(null);
    setPasswordSuccessMessage(null);

    if (!currentPassword) {
      setPasswordErrorMessage('Please enter your current password.');
      return;
    }
    if (newPassword.length < 6) {
      setPasswordErrorMessage('New password must be at least 6 characters long.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPasswordErrorMessage('New passwords do not match. Please verify.');
      return;
    }

    // Success simulation
    setPasswordSuccessMessage('Your MAPOLY WiFi portal password has been updated successfully!');
    setCurrentPassword('');
    setNewPassword('');
    setConfirmNewPassword('');
    showToast('Password changed successfully.');
  };

  // Manual Quick Renew Simulation
  const handleQuickRenewNow = () => {
    const updated = {
      ...session,
      daysLeft: (session.daysLeft || 0) + 7,
      isUnlimitedData: true,
    };
    onUpdateSession(updated);
    showToast(`Plan extended! Added 7 days of unlimited high-speed access.`);
  };

  // Toggle Auto-Renew for any specific device on the account
  const handleToggleDeviceAutoRenew = (deviceId: string) => {
    const updatedDevices = (session.linkedDevices || []).map((d) => {
      if (d.id === deviceId) {
        const nextVal = !(d.autoRenew ?? true);
        showToast(
          nextVal
            ? `Auto-renew turned ON for "${d.name}".`
            : `Auto-renew turned OFF for "${d.name}".`
        );
        return {
          ...d,
          autoRenew: nextVal,
        };
      }
      return d;
    });

    onUpdateSession({
      ...session,
      linkedDevices: updatedDevices,
    });
  };

  // Quick renew a specific device (+7 days)
  const handleQuickRenewDevice = (device: LinkedDevice) => {
    const updatedDevices = (session.linkedDevices || []).map((d) => {
      if (d.id === device.id) {
        const nextDays = (d.daysLeft || 0) + 7;
        const futureDate = new Date(Date.now() + nextDays * 24 * 60 * 60 * 1000);
        return {
          ...d,
          daysLeft: nextDays,
          expiryDateFormatted: futureDate.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) + ', 23:59 WAT',
          status: 'active' as const,
        };
      }
      return d;
    });

    onUpdateSession({
      ...session,
      linkedDevices: updatedDevices,
    });
    showToast(`Extended ${device.name} by +7 days of unlimited access!`);
  };

  // Trigger Plan Update / Purchase for this specific device
  const handleStartDevicePlanUpdate = (device: LinkedDevice) => {
    setSelectedTargetDevice(device);
    setActiveTab('buy-plan');
    showToast(`Select a duration pass below for "${device.name}" (MAC: ${device.macAddress}).`);
  };

  // Add a new device
  const handleAddNewDevice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDeviceName.trim()) {
      showToast('Please provide a name for the device.');
      return;
    }
    const maxAllowed = session.maxDevices || 2;
    if (session.linkedDevices && session.linkedDevices.length >= maxAllowed) {
      showToast(`Device limit reached (${maxAllowed} max for your account). Unlink an old device first.`);
      return;
    }

    const cleanMac = newDeviceMac.trim().toUpperCase() || '58:91:CF:7B:33:0A';
    const newDev: LinkedDevice = {
      id: `dev_${Date.now()}`,
      name: newDeviceName.trim(),
      deviceType: newDeviceType,
      macAddress: cleanMac,
      ipAddress: `10.42.18.${Math.floor(110 + Math.random() * 80)}`,
      isCurrentDevice: false,
      boundPlan: 'No Active Plan',
      daysLeft: 0,
      autoRenew: false,
      boundAt: 'Today',
      status: 'idle',
      lastSeen: 'Just now',
    };

    const updated = [...(session.linkedDevices || []), newDev];
    onUpdateSession({
      ...session,
      activeDevices: updated.length,
      linkedDevices: updated,
    });
    setIsAddingDevice(false);
    setNewDeviceName('Study Laptop');
    showToast(`Device "${newDev.name}" added to account! You can now subscribe a plan for it.`);
  };

  // Unlink device
  const handleUnlinkDevice = (deviceId: string, deviceName: string) => {
    if ((session.linkedDevices || []).length <= 1) {
      showToast('Cannot remove the primary device. At least one device must remain on the account.');
      return;
    }
    const updated = (session.linkedDevices || []).filter((d) => d.id !== deviceId);
    onUpdateSession({
      ...session,
      activeDevices: updated.length,
      linkedDevices: updated,
    });
    showToast(`"${deviceName}" unlinked. Device slot freed.`);
  };

  // Save renamed device
  const handleSaveRename = (deviceId: string) => {
    if (!editingDeviceName.trim()) return;
    const updated = (session.linkedDevices || []).map((d) =>
      d.id === deviceId ? { ...d, name: editingDeviceName.trim() } : d
    );
    onUpdateSession({
      ...session,
      linkedDevices: updated,
    });
    setEditingDeviceId(null);
    showToast('Device name updated.');
  };

  const handleOpenBuyPlan = (plan: DataPlan) => {
    setSelectedPlanForPayment(plan);
    setIsPaymentModalOpen(true);
  };

  const handlePaymentComplete = (receipt: PaymentReceipt, updatedSession: UserSession) => {
    setIsPaymentModalOpen(false);
    setSelectedTargetDevice(null);
    onUpdateSession(updatedSession);
    showToast(`Subscription activated! ${updatedSession.planName} is now active.`);
    setActiveTab('manage-devices');
  };

  return (
    <div className="bg-white rounded-2xl shadow-xl shadow-emerald-950/5 border border-emerald-200 overflow-hidden w-full mx-auto my-3 sm:my-6 flex flex-col md:flex-row min-h-[640px] relative text-emerald-950">
      {/* ========================================================================= */}
      {/* MOBILE TOP BAR (md:hidden) */}
      {/* ========================================================================= */}
      <div className="md:hidden flex items-center justify-between p-3.5 bg-emerald-950 text-white border-b border-emerald-900 shrink-0">
        <button
          type="button"
          onClick={() => setIsMobileSidebarOpen(true)}
          className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-900 hover:bg-emerald-800 active:scale-95 text-white text-xs font-bold border border-emerald-700/80 cursor-pointer shadow-xs transition-all"
          aria-label="Open sidebar menu"
        >
          <Menu className="w-4 h-4 text-emerald-300" />
          <span>Menu</span>
        </button>

        <div className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
          <span className="font-display font-extrabold text-sm tracking-tight text-white">
            MAPOLY<span className="text-emerald-300">WiFi</span>
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
            session.daysLeft > 0 ? 'bg-emerald-800 text-white border border-emerald-600' : 'bg-white text-emerald-950 border border-emerald-300'
          }`}>
            {session.daysLeft > 0 ? `${session.daysLeft}d left` : 'No plan'}
          </span>
          <button
            type="button"
            onClick={() => setIsMobileSidebarOpen(true)}
            className="w-8 h-8 rounded-lg bg-emerald-800 text-white border border-emerald-600 flex items-center justify-center font-bold text-xs cursor-pointer"
            title="Open account menu"
          >
            {session.fullName ? session.fullName.charAt(0).toUpperCase() : 'M'}
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* MOBILE OFF-CANVAS SIDEBAR DRAWER (md:hidden) */}
      {/* ========================================================================= */}
      {isMobileSidebarOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex animate-in fade-in duration-200">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-emerald-950/80 backdrop-blur-xs transition-opacity"
            onClick={() => setIsMobileSidebarOpen(false)}
          />

          {/* Drawer Panel */}
          <aside className="relative z-50 w-72 sm:w-80 bg-emerald-950 text-white flex flex-col justify-between p-5 shadow-2xl border-r border-emerald-900 h-full overflow-y-auto animate-in slide-in-from-left duration-200">
            <div className="space-y-5">
              {/* Drawer Header */}
              <div className="flex items-center justify-between pb-3.5 border-b border-emerald-900">
                <div className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded-lg bg-white flex items-center justify-center text-emerald-950 font-bold text-xs">
                    <Wifi className="w-4 h-4 stroke-[2.5]" />
                  </span>
                  <span className="font-display font-extrabold text-sm text-white">
                    MAPOLY<span className="text-emerald-300">WiFi</span>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsMobileSidebarOpen(false)}
                  className="p-1.5 rounded-lg text-emerald-200 hover:text-white hover:bg-emerald-900 cursor-pointer"
                  aria-label="Close sidebar menu"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Student Identity Card */}
              <div className="flex items-center gap-3 p-3 bg-emerald-900/80 rounded-xl border border-emerald-800">
                <div className="w-11 h-11 rounded-xl bg-white text-emerald-950 flex items-center justify-center font-extrabold text-lg shrink-0">
                  {session.fullName ? session.fullName.charAt(0).toUpperCase() : 'M'}
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-white truncate">{session.fullName}</h3>
                  <p className="text-[11px] font-mono text-emerald-200 truncate">{session.matricNo}</p>
                  <span className="inline-block px-1.5 py-0.5 rounded bg-emerald-800 text-white font-semibold uppercase text-[9px] tracking-wider border border-emerald-700 mt-0.5">
                    {session.userType || 'student'}
                  </span>
                </div>
              </div>

              {/* Navigation Menu in Drawer */}
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-300 mb-2 px-1">
                  Sidebar Menu
                </p>
                <nav className="space-y-1.5">
                  <button
                    onClick={() => {
                      setActiveTab('overview');
                      setIsMobileSidebarOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer text-left ${
                      activeTab === 'overview'
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'text-emerald-100 hover:text-white hover:bg-emerald-900'
                    }`}
                  >
                    <Radio className="w-4 h-4 shrink-0" />
                    <span className="truncate">Active Device & Plan</span>
                  </button>

                  <button
                    onClick={() => {
                      setActiveTab('manage-devices');
                      setIsMobileSidebarOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer text-left ${
                      activeTab === 'manage-devices'
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'text-emerald-100 hover:text-white hover:bg-emerald-900'
                    }`}
                  >
                    <span className="flex items-center gap-3 truncate">
                      <Laptop className="w-4 h-4 shrink-0" />
                      <span className="truncate">Manage Devices</span>
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-emerald-900 text-white font-mono text-[10px] font-bold border border-emerald-700 shrink-0">
                      {session.linkedDevices?.length || 1}/{session.maxDevices || 2}
                    </span>
                  </button>

                  <button
                    onClick={() => {
                      setActiveTab('buy-plan');
                      setIsMobileSidebarOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer text-left ${
                      activeTab === 'buy-plan'
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'text-emerald-100 hover:text-white hover:bg-emerald-900'
                    }`}
                  >
                    <span className="flex items-center gap-3 truncate">
                      <ShoppingCart className="w-4 h-4 shrink-0" />
                      <span className="truncate">Buy Internet Plan</span>
                    </span>
                    {(!session.daysLeft || session.daysLeft === 0) && (
                      <span className="px-1.5 py-0.5 rounded bg-white text-emerald-950 font-extrabold text-[9px] uppercase shrink-0 border border-emerald-300">
                        Required
                      </span>
                    )}
                  </button>

                  <button
                    onClick={() => {
                      setActiveTab('profile');
                      setIsMobileSidebarOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer text-left ${
                      activeTab === 'profile'
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'text-emerald-100 hover:text-white hover:bg-emerald-900'
                    }`}
                  >
                    <User className="w-4 h-4 shrink-0" />
                    <span className="truncate">Student Profile</span>
                  </button>

                  <button
                    onClick={() => {
                      setActiveTab('settings');
                      setIsMobileSidebarOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer text-left ${
                      activeTab === 'settings'
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'text-emerald-100 hover:text-white hover:bg-emerald-900'
                    }`}
                  >
                    <SettingsIcon className="w-4 h-4 shrink-0" />
                    <span className="truncate">Settings & Password</span>
                  </button>
                </nav>
              </div>

              {/* Hardware MAC & Expiry Card in Drawer */}
              <div className="p-3.5 bg-emerald-900/90 rounded-xl border border-emerald-800 text-xs space-y-2">
                <div className="flex items-center justify-between text-[11px] text-emerald-200">
                  <span>Active Subscription</span>
                  <span className="font-bold text-white">
                    {session.daysLeft > 0 ? `${session.daysLeft}d left` : 'No plan'}
                  </span>
                </div>
                <p className="font-semibold text-white truncate text-xs">{session.planName}</p>
                <div className="pt-1 border-t border-emerald-800 text-[10px]">
                  <span className="font-mono text-emerald-200 truncate block">MAC: {session.macAddress}</span>
                </div>
              </div>
            </div>

            {/* Bottom Sign Out Button in Drawer */}
            <div className="pt-4 mt-6 border-t border-emerald-900">
              <button
                onClick={() => {
                  setIsMobileSidebarOpen(false);
                  onLogout();
                }}
                className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 text-xs font-bold text-white bg-emerald-900 hover:bg-emerald-800 border border-emerald-700 rounded-xl transition-all cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* ========================================================================= */}
      {/* DESKTOP SIDEBAR MENU (md:flex md:w-64) */}
      {/* ========================================================================= */}
      <aside className="hidden md:flex md:w-64 bg-emerald-950 text-white flex-col justify-between shrink-0 border-r border-emerald-900 p-5 sm:p-6 transition-all">
        <div className="space-y-6">
          {/* User profile snippet at top of sidebar */}
          <div className="flex items-center gap-3 pb-5 border-b border-emerald-900">
            <div className="w-10 h-10 rounded-xl bg-white text-emerald-950 flex items-center justify-center font-extrabold text-base shrink-0">
              {session.fullName ? session.fullName.charAt(0).toUpperCase() : 'M'}
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-white truncate">{session.fullName}</h3>
              <p className="text-[11px] font-mono text-emerald-200 truncate">{session.matricNo}</p>
              <span className="inline-block px-1.5 py-0.5 rounded bg-emerald-800 text-white font-semibold uppercase text-[9px] tracking-wider border border-emerald-700 mt-0.5">
                {session.userType || 'student'}
              </span>
            </div>
          </div>

          {/* Navigation Menu in Sidebar */}
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-300 mb-2 px-2">
              Menu
            </p>
            <nav className="space-y-1.5">
              <button
                onClick={() => setActiveTab('overview')}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer text-left ${
                  activeTab === 'overview'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-emerald-100 hover:text-white hover:bg-emerald-900'
                }`}
              >
                <Radio className="w-4 h-4 shrink-0" />
                <span className="truncate">Active Device & Plan</span>
              </button>

              <button
                onClick={() => setActiveTab('manage-devices')}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer text-left ${
                  activeTab === 'manage-devices'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-emerald-100 hover:text-white hover:bg-emerald-900'
                }`}
              >
                <Laptop className="w-4 h-4 shrink-0" />
                <span className="truncate">Manage Devices</span>
                <span className="ml-auto px-1.5 py-0.5 rounded bg-emerald-900 text-white font-mono text-[10px] font-bold border border-emerald-700">
                  {session.linkedDevices?.length || 1}/{session.maxDevices || 2}
                </span>
              </button>

              <button
                onClick={() => setActiveTab('buy-plan')}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer text-left ${
                  activeTab === 'buy-plan'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-emerald-100 hover:text-white hover:bg-emerald-900'
                }`}
              >
                <ShoppingCart className="w-4 h-4 shrink-0" />
                <span className="truncate">Buy Internet Plan</span>
                {(!session.daysLeft || session.daysLeft === 0) && (
                  <span className="ml-auto px-1.5 py-0.5 rounded bg-white text-emerald-950 font-extrabold text-[9px] uppercase border border-emerald-300">
                    Required
                  </span>
                )}
              </button>

              <button
                onClick={() => setActiveTab('profile')}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer text-left ${
                  activeTab === 'profile'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-emerald-100 hover:text-white hover:bg-emerald-900'
                }`}
              >
                <User className="w-4 h-4 shrink-0" />
                <span className="truncate">Profile Page</span>
              </button>

              <button
                onClick={() => setActiveTab('settings')}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer text-left ${
                  activeTab === 'settings'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-emerald-100 hover:text-white hover:bg-emerald-900'
                }`}
              >
                <SettingsIcon className="w-4 h-4 shrink-0" />
                <span className="truncate">Settings & Password</span>
              </button>
            </nav>
          </div>

          {/* Compact Hardware MAC & Expiry status in sidebar */}
          <div className="p-3.5 bg-emerald-900/90 rounded-xl border border-emerald-800 text-xs space-y-2">
            <div className="flex items-center justify-between text-[11px] text-emerald-200">
              <span>Active Plan</span>
              <span className="font-bold text-white">
                {session.daysLeft > 0 ? `${session.daysLeft}d left` : 'No plan'}
              </span>
            </div>
            <p className="font-semibold text-white truncate text-xs">{session.planName}</p>
            <div className="pt-1 border-t border-emerald-800 text-[10px]">
              <span className="font-mono text-emerald-200 truncate block">MAC: {session.macAddress}</span>
            </div>
          </div>
        </div>

        {/* Bottom of Sidebar - Sign Out Button */}
        <div className="pt-4 mt-6 border-t border-emerald-900">
          <button
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 text-xs font-bold text-white bg-emerald-900 hover:bg-emerald-800 border border-emerald-700 rounded-xl transition-all cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* ========================================================================= */}
      {/* MAIN CONTENT AREA */}
      {/* ========================================================================= */}
      <div className="flex-1 p-4 sm:p-6 md:p-8 pb-24 md:pb-8 bg-emerald-50/20 flex flex-col min-w-0">
        {/* Top Header of Content Area */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 sm:pb-5 mb-5 sm:mb-6 border-b border-emerald-200 gap-2 sm:gap-4">
          <div>
            <h2 className="text-lg sm:text-xl md:text-2xl font-bold font-display text-emerald-950">
              {activeTab === 'overview' && 'Active Device & Plan'}
              {activeTab === 'manage-devices' && 'Manage Connected Devices'}
              {activeTab === 'buy-plan' && 'Buy Internet Plan'}
              {activeTab === 'profile' && 'Student Profile'}
              {activeTab === 'settings' && 'Account Settings & Password'}
            </h2>
            <p className="text-xs text-emerald-800 mt-0.5">
              {activeTab === 'overview' && 'Manage your active device, current plan, and automatic subscription renewal.'}
              {activeTab === 'manage-devices' && 'See all devices linked to this account, check their current plan, and update plans or toggle auto-renewal.'}
              {activeTab === 'buy-plan' && 'Choose a 2-Day, Weekly, Bi-Weekly, or Monthly pass bound directly to your device MAC address.'}
              {activeTab === 'profile' && 'View and manage your registered student identity credentials.'}
              {activeTab === 'settings' && 'Update your WiFi portal password and security preferences.'}
            </p>
          </div>
          <div className="hidden sm:flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span className="text-xs font-mono font-bold text-emerald-900 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-300">
              10.42.18.105
            </span>
          </div>
        </div>
        {/* ========================================================================= */}
        {/* TAB 1: OVERVIEW - ACTIVE DEVICE, CURRENT PLAN, MAC BINDING & DAYS LEFT */}
        {/* ========================================================================= */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* Banner when no active plan is subscribed */}
            {(!session.daysLeft || session.daysLeft === 0 || session.planName.includes('No Plan')) && (
              <div className="p-4 sm:p-5 bg-emerald-900 text-white rounded-2xl shadow-md border border-emerald-700 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-white text-emerald-950 font-bold text-[10px] uppercase tracking-wider border border-emerald-300">
                      Action Required
                    </span>
                    <span className="text-xs text-emerald-200 font-mono">Bound MAC: {session.macAddress}</span>
                  </div>
                  <h4 className="text-base font-bold text-white">Purchase an Internet Pass to Connect</h4>
                  <p className="text-xs text-emerald-100/90 max-w-xl">
                    Choose from 2-Day, Weekly, Bi-Weekly, or Monthly plans to activate high-speed campus internet on this device.
                  </p>
                </div>
                <button
                  onClick={() => setActiveTab('buy-plan')}
                  className="px-4 py-2.5 bg-white hover:bg-emerald-50 active:scale-[0.98] text-emerald-950 font-bold text-xs rounded-xl shadow-sm transition-all whitespace-nowrap cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <ShoppingCart className="w-4 h-4 text-emerald-700" />
                  <span>Browse & Buy Plans</span>
                </button>
              </div>
            )}

            {/* Top Grid: Days Left & Auto-Renew Feature Banner */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Card 1: Days Left for Current Plan to Expire */}
              <div className="p-5 bg-emerald-950 text-white rounded-2xl shadow-md border border-emerald-800 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between text-xs text-emerald-200 mb-1">
                    <span className="flex items-center gap-1.5 uppercase tracking-wider font-semibold text-white">
                      <Clock className="w-4 h-4 text-emerald-400" />
                      Plan Expiry Countdown
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono ${
                      session.daysLeft > 0 ? 'bg-emerald-800 text-white border border-emerald-700' : 'bg-white text-emerald-950 font-bold border border-emerald-300'
                    }`}>
                      {session.daysLeft > 0 ? 'Active' : 'Expired / Inactive'}
                    </span>
                  </div>

                  <div className="my-3">
                    <div className="text-3xl sm:text-4xl font-extrabold font-display text-white tracking-tight">
                      {session.daysLeft > 0 ? `${session.daysLeft} Days Left` : '0 Days Left'}
                    </div>
                    <p className="text-xs text-emerald-200 mt-1 font-mono">
                      {session.daysLeft > 0
                        ? `Expires: ${session.expiryDateFormatted}`
                        : 'No active plan. Please purchase a plan to connect.'}
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-emerald-800 flex items-center justify-between text-xs gap-2">
                  <div className="min-w-0">
                    <span className="text-emerald-300 block text-[10px]">Current Plan:</span>
                    <span className="font-bold text-white font-mono truncate block">{session.planName}</span>
                  </div>
                  <button
                    onClick={() => setActiveTab('buy-plan')}
                    className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] text-white font-bold text-xs rounded-lg transition-all cursor-pointer whitespace-nowrap shrink-0 shadow-xs"
                  >
                    {session.daysLeft > 0 ? 'Change / Upgrade' : 'Buy Plan'}
                  </button>
                </div>
              </div>

              {/* Card 2: Auto-Renew Control Button (Explicitly Requested) */}
              <div className="p-5 bg-emerald-50/70 border border-emerald-300 rounded-2xl flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-emerald-950 flex items-center gap-1.5">
                      <RefreshCw className="w-3.5 h-3.5 text-emerald-700" />
                      Subscription Renewal
                    </span>
                    <span
                      className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                        autoRenew
                          ? 'bg-emerald-600 text-white'
                          : 'bg-white text-emerald-950 border border-emerald-300'
                      }`}
                    >
                      {autoRenew ? 'Auto-Renew ON' : 'Auto-Renew OFF'}
                    </span>
                  </div>

                  <h4 className="text-base font-bold text-emerald-950">
                    Automatic Device Plan Renewal
                  </h4>
                  <p className="text-xs text-emerald-800 mt-1 leading-relaxed">
                    {autoRenew
                      ? 'Your internet pass will automatically renew before expiration using your registered payment method or student voucher.'
                      : 'Auto-renewal is paused. You will manually renew your subscription when your current days expire.'}
                  </p>
                </div>

                <div className="pt-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                  <button
                    onClick={handleToggleAutoRenew}
                    className="flex items-center justify-center gap-2 px-4 py-2 bg-white hover:bg-emerald-100 text-emerald-950 text-xs font-bold rounded-xl border border-emerald-300 shadow-xs transition-all cursor-pointer"
                  >
                    {autoRenew ? (
                      <>
                        <ToggleRight className="w-5 h-5 text-emerald-600" />
                        <span>Disable Auto-Renew</span>
                      </>
                    ) : (
                      <>
                        <ToggleLeft className="w-5 h-5 text-emerald-700" />
                        <span>Enable Auto-Renew</span>
                      </>
                    )}
                  </button>

                  <button
                    onClick={handleQuickRenewNow}
                    className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white text-xs font-bold rounded-xl shadow-xs transition-all cursor-pointer whitespace-nowrap text-center"
                  >
                    Renew Now (+7 Days)
                  </button>
                </div>
              </div>
            </div>

            {/* Linked Devices List */}
            <div className="border border-emerald-200 rounded-2xl p-5 bg-white text-emerald-950">
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-950">
                  Registered Devices on This Account (1 of {session.maxDevices || 2} Active)
                </h4>
              </div>

              <div className="space-y-2">
                <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-xl flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Smartphone className="w-5 h-5 text-emerald-700" />
                    <div>
                      <span className="text-xs font-bold text-emerald-950 block">
                        {session.deviceName || 'Primary Mobile Device'} (Current Device)
                      </span>
                      <span className="text-[11px] font-mono text-emerald-800">
                        MAC: {session.macAddress || 'A4:C3:F0:88:91:2E'} · IP: {session.ipAddress}
                      </span>
                    </div>
                  </div>
                  <span className="text-[11px] font-bold text-emerald-900 bg-emerald-100 px-2.5 py-0.5 rounded border border-emerald-300">
                    Active Session
                  </span>
                </div>

                <div className="p-3 bg-emerald-50/30 border border-emerald-200 rounded-xl flex items-center justify-between text-emerald-800">
                  <div className="flex items-center gap-3">
                    <Laptop className="w-5 h-5 text-emerald-700" />
                    <div>
                      <span className="text-xs font-bold text-emerald-950 block">
                        Secondary Device (Laptop / Tablet)
                      </span>
                      <span className="text-[11px] font-mono text-emerald-700">
                        Slot available · Connect to bind MAC address
                      </span>
                    </div>
                  </div>
                  <span className="text-[11px] text-emerald-800 font-semibold bg-emerald-50 px-2.5 py-0.5 rounded border border-emerald-200">
                    Available Slot
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 2: MANAGE DEVICES - VIEW ALL DEVICES, PLANS, AND TOGGLE AUTO-RENEW */}
        {/* ========================================================================= */}
        {activeTab === 'manage-devices' && (
          <div className="space-y-6">
            {/* Account Devices Overview Banner */}
            <div className="p-5 bg-emerald-950 text-white rounded-2xl shadow-md border border-emerald-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="px-2 py-0.5 rounded-full bg-emerald-800 text-white font-mono text-[10px] font-bold uppercase tracking-wider border border-emerald-700">
                    {session.linkedDevices?.length || 1} of {session.maxDevices || 2} Slots Used
                  </span>
                  <span className="text-xs text-emerald-200">· {session.userType || 'student'} Account</span>
                </div>
                <h3 className="text-lg font-bold text-white">Active Device Management</h3>
                <p className="text-xs text-emerald-200 max-w-xl mt-0.5">
                  View all devices linked to this account, check their current duration plans, toggle individual auto-renewals, or assign new plans.
                </p>
              </div>

              {(session.linkedDevices?.length || 1) < (session.maxDevices || 2) && (
                <button
                  type="button"
                  onClick={() => setIsAddingDevice(!isAddingDevice)}
                  className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] text-white font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer flex items-center justify-center gap-2 whitespace-nowrap self-start sm:self-auto"
                >
                  <Plus className="w-4 h-4" />
                  <span>{isAddingDevice ? 'Cancel Adding' : 'Add Secondary Device'}</span>
                </button>
              )}
            </div>

            {/* Inline Add Device Form Modal/Card */}
            {isAddingDevice && (
              <form onSubmit={handleAddNewDevice} className="p-5 bg-emerald-50/70 border border-emerald-300 rounded-2xl space-y-4 animate-in fade-in duration-150 text-emerald-950">
                <div className="flex items-center justify-between pb-2 border-b border-emerald-200">
                  <div className="flex items-center gap-2">
                    <Plus className="w-4 h-4 text-emerald-700" />
                    <h4 className="text-sm font-bold text-emerald-950">Add Secondary Device to Account</h4>
                  </div>
                  <span className="text-[11px] text-emerald-800 font-bold">
                    Slot {(session.linkedDevices?.length || 1) + 1} of {session.maxDevices || 2}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-emerald-950 mb-1">
                      Device Name
                    </label>
                    <input
                      type="text"
                      required
                      value={newDeviceName}
                      onChange={(e) => setNewDeviceName(e.target.value)}
                      placeholder="e.g. HP Pavilion Laptop"
                      className="w-full px-3 py-2 bg-white border border-emerald-300 rounded-lg text-xs text-emerald-950 placeholder:text-emerald-800/40 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-emerald-950 mb-1">
                      Device Type
                    </label>
                    <select
                      value={newDeviceType}
                      onChange={(e) => setNewDeviceType(e.target.value as any)}
                      className="w-full px-3 py-2 bg-white border border-emerald-300 rounded-lg text-xs text-emerald-950 focus:outline-none focus:ring-2 focus:ring-emerald-600 cursor-pointer"
                    >
                      <option value="laptop">Laptop / PC</option>
                      <option value="phone">Smartphone</option>
                      <option value="tablet">Tablet / iPad</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-emerald-950 mb-1">
                      Hardware MAC Address
                    </label>
                    <input
                      type="text"
                      required
                      value={newDeviceMac}
                      onChange={(e) => setNewDeviceMac(e.target.value)}
                      placeholder="e.g. 58:91:CF:7B:33:0A"
                      className="w-full px-3 py-2 bg-white border border-emerald-300 rounded-lg text-xs font-mono uppercase text-emerald-950 placeholder:text-emerald-800/40 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setIsAddingDevice(false)}
                    className="px-3.5 py-2 text-xs font-bold text-emerald-950 bg-white hover:bg-emerald-50 border border-emerald-300 rounded-lg cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-xs cursor-pointer flex items-center gap-1.5"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Confirm & Authorize Device</span>
                  </button>
                </div>
              </form>
            )}

            {/* List of Connected Devices */}
            <div className="space-y-4">
              {(session.linkedDevices && session.linkedDevices.length > 0
                ? session.linkedDevices
                : [
                    {
                      id: 'dev_primary',
                      name: session.deviceName || 'Primary Student Device',
                      macAddress: session.macAddress,
                      ipAddress: session.ipAddress,
                      isCurrentDevice: true,
                      boundPlan: session.planName,
                      daysLeft: session.daysLeft,
                      expiryDateFormatted: session.expiryDateFormatted,
                      autoRenew: session.autoRenew,
                      boundAt: 'Today',
                      status: 'active' as const,
                    },
                  ]
              ).map((device) => {
                const isCurrent = device.isCurrentDevice || device.macAddress === session.macAddress;
                const effectivePlan = isCurrent ? session.planName : (device.boundPlan || 'No Active Plan');
                const effectiveDays = isCurrent ? session.daysLeft : (device.daysLeft ?? 0);
                const effectiveExpiry = isCurrent ? session.expiryDateFormatted : (device.expiryDateFormatted || 'No active subscription');
                const effectiveAutoRenew = isCurrent ? (session.autoRenew ?? autoRenew) : (device.autoRenew ?? false);
                const isEditingThis = editingDeviceId === device.id;

                return (
                  <div
                    key={device.id}
                    className={`bg-white rounded-2xl border p-5 sm:p-6 transition-all shadow-xs ${
                      isCurrent
                        ? 'border-emerald-500 ring-2 ring-emerald-500/20'
                        : 'border-emerald-200 hover:border-emerald-300'
                    }`}
                  >
                    {/* Top Row: Device Identity & Status */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-emerald-100">
                      <div className="flex items-center gap-3">
                        <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                          isCurrent
                            ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-900/20'
                            : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        }`}>
                          {device.deviceType === 'laptop' ? (
                            <Laptop className="w-5 h-5" />
                          ) : device.deviceType === 'tablet' ? (
                            <Tablet className="w-5 h-5" />
                          ) : (
                            <Smartphone className="w-5 h-5" />
                          )}
                        </div>

                        <div>
                          {isEditingThis ? (
                            <div className="flex items-center gap-2">
                              <input
                                type="text"
                                value={editingDeviceName}
                                onChange={(e) => setEditingDeviceName(e.target.value)}
                                className="px-2.5 py-1 text-sm font-bold border border-emerald-400 rounded-lg text-emerald-950 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                              />
                              <button
                                type="button"
                                onClick={() => handleSaveRename(device.id)}
                                className="p-1 bg-emerald-600 text-white rounded hover:bg-emerald-700 cursor-pointer"
                                title="Save name"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2">
                              <h4 className="text-base font-bold text-emerald-950">{device.name}</h4>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingDeviceId(device.id);
                                  setEditingDeviceName(device.name);
                                }}
                                className="text-emerald-700 hover:text-emerald-950 p-0.5 cursor-pointer"
                                title="Rename device"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}

                          <div className="flex flex-wrap items-center gap-2 mt-0.5 text-xs">
                            <span className="font-mono text-emerald-800">
                              MAC: <strong className="text-emerald-950">{device.macAddress}</strong>
                            </span>
                            <span className="text-emerald-300">·</span>
                            <span className="font-mono text-emerald-800">IP: {device.ipAddress}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 self-start sm:self-auto">
                        {isCurrent && (
                          <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-900 border border-emerald-300 text-[11px] font-bold flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse"></span>
                            Current Device
                          </span>
                        )}
                        <span className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                          effectiveDays > 0 ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-white text-emerald-950 border border-emerald-300'
                        }`}>
                          {effectiveDays > 0 ? 'Online & Authenticated' : 'Idle / Inactive'}
                        </span>
                      </div>
                    </div>

                    {/* Middle Row: Current Plan & Days Left Details */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 my-4 p-4 bg-emerald-50/50 rounded-xl border border-emerald-200 text-xs">
                      <div>
                        <span className="text-emerald-800 uppercase tracking-wider text-[10px] block font-bold">
                          Current Plan
                        </span>
                        <span className="font-bold text-emerald-950 text-sm block mt-0.5 truncate">
                          {effectivePlan}
                        </span>
                        <span className="text-[11px] text-emerald-800 font-semibold">
                          Unlimited High-Speed Internet
                        </span>
                      </div>

                      <div>
                        <span className="text-emerald-800 uppercase tracking-wider text-[10px] block font-bold">
                          Duration Remaining
                        </span>
                        <span className="font-display font-extrabold text-base block mt-0.5 text-emerald-950">
                          {effectiveDays > 0 ? `${effectiveDays} Days Left` : '0 Days (Expired)'}
                        </span>
                        <span className="text-[11px] text-emerald-800 truncate block">
                          {effectiveDays > 0 ? `Expires: ${effectiveExpiry}` : 'No active pass'}
                        </span>
                      </div>

                      <div>
                        <span className="text-emerald-800 uppercase tracking-wider text-[10px] block font-bold">
                          Auto-Renew Status
                        </span>
                        <div className="flex items-center gap-1.5 mt-1">
                          <span className={`font-bold text-xs ${effectiveAutoRenew ? 'text-emerald-800' : 'text-emerald-950'}`}>
                            {effectiveAutoRenew ? 'Auto-Renew ON' : 'Auto-Renew OFF'}
                          </span>
                        </div>
                        <span className="text-[10px] text-emerald-700 block mt-0.5">
                          {effectiveAutoRenew ? 'Renews automatically on expiry' : 'Manual renewal required'}
                        </span>
                      </div>
                    </div>

                    {/* Bottom Row: Plan Update, Auto-Renew Toggle & Unlink Actions */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      {/* Left: Auto-Renew Toggle Button for this Device */}
                      <button
                        type="button"
                        onClick={() => {
                          if (isCurrent) {
                            handleToggleAutoRenew();
                          } else {
                            handleToggleDeviceAutoRenew(device.id);
                          }
                        }}
                        className="flex items-center gap-2 px-3.5 py-2 bg-white hover:bg-emerald-50 text-emerald-950 text-xs font-bold rounded-xl border border-emerald-300 shadow-2xs transition-all cursor-pointer"
                        title="Toggle automatic renewal for this device"
                      >
                        {effectiveAutoRenew ? (
                          <>
                            <ToggleRight className="w-5 h-5 text-emerald-600" />
                            <span>Auto-Renew: Enabled</span>
                          </>
                        ) : (
                          <>
                            <ToggleLeft className="w-5 h-5 text-emerald-700" />
                            <span>Auto-Renew: Disabled</span>
                          </>
                        )}
                      </button>

                      {/* Right: Actions Group */}
                      <div className="flex items-center gap-2">
                        {/* Quick Renew +7 Days */}
                        <button
                          type="button"
                          onClick={() => {
                            if (isCurrent) {
                              handleQuickRenewNow();
                            } else {
                              handleQuickRenewDevice(device);
                            }
                          }}
                          className="px-3 py-2 bg-emerald-100 hover:bg-emerald-200 text-emerald-950 text-xs font-bold rounded-xl transition-all cursor-pointer whitespace-nowrap"
                          title="Quickly add 7 days"
                        >
                          +7 Days
                        </button>

                        {/* Update / Change Plan for this Device */}
                        <button
                          type="button"
                          onClick={() => handleStartDevicePlanUpdate(device)}
                          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white text-xs font-bold rounded-xl shadow-xs transition-all cursor-pointer flex items-center gap-1.5"
                        >
                          <CreditCard className="w-3.5 h-3.5" />
                          <span>{effectiveDays > 0 ? 'Update Plan' : 'Subscribe Plan'}</span>
                        </button>

                        {/* Unlink Device if not primary */}
                        {!isCurrent && (
                          <button
                            type="button"
                            onClick={() => handleUnlinkDevice(device.id, device.name)}
                            className="p-2 text-emerald-800 hover:text-emerald-950 hover:bg-emerald-100 rounded-xl transition-colors cursor-pointer"
                            title="Unlink and disconnect this device"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 3: BUY PLAN - 2 DAYS, WEEKLY, BI-WEEKLY, AND MONTHLY PLANS */}
        {/* ========================================================================= */}
        {activeTab === 'buy-plan' && (
          <div className="space-y-6">
            {/* Welcoming Banner for Newly Registered Users */}
            {(!session.daysLeft || session.daysLeft === 0) && !selectedTargetDevice && (
              <div className="p-4 sm:p-5 bg-white border-2 border-emerald-600 rounded-2xl shadow-sm flex items-start gap-3.5 animate-in fade-in duration-300">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0 mt-0.5">
                  <CheckCircle2 className="w-5 h-5 text-emerald-700" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                      Registration Complete
                    </span>
                    <span className="text-xs text-emerald-800">
                      Step 2 of 2: Activate Connection
                    </span>
                  </div>
                  <h3 className="text-sm sm:text-base font-bold text-emerald-950 mt-1">
                    Welcome to MAPOLY WiFi, {session.fullName}!
                  </h3>
                  <p className="text-xs text-emerald-800 mt-1 leading-relaxed">
                    Your account has been registered and verified on the campus network. Please select any unlimited duration plan below (2-Day, Weekly, Bi-Weekly, or Monthly) to activate high-speed internet access on this device.
                  </p>
                </div>
              </div>
            )}

            {/* Target Device Banner if targeted from Manage Devices */}
            {selectedTargetDevice ? (
              <div className="p-4 bg-emerald-950 border-2 border-emerald-500 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-white shadow-md">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-600 flex items-center justify-center shrink-0">
                    <Laptop className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                      Selected Target Device
                    </span>
                    <h4 className="text-sm font-bold text-white">
                      Assigning Pass to: {selectedTargetDevice.name}
                    </h4>
                    <p className="text-xs text-emerald-200 font-mono">
                      Target Hardware MAC: {selectedTargetDevice.macAddress}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedTargetDevice(null);
                    showToast('Reset target to your current device.');
                  }}
                  className="px-3 py-1.5 bg-emerald-900 hover:bg-emerald-800 text-white border border-emerald-500 text-xs font-semibold rounded-lg transition-colors cursor-pointer self-start sm:self-auto"
                >
                  Reset to Current Device
                </button>
              </div>
            ) : (
              /* Bound Device Hardware MAC callout banner */
              <div className="p-4 bg-emerald-50/80 border border-emerald-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                    <Smartphone className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-emerald-950">Device Hardware MAC Binding</h4>
                    <p className="text-xs text-emerald-800">
                      Your subscription will link directly to this physical device:{' '}
                      <span className="font-mono font-extrabold text-emerald-950">{session.macAddress || 'A4:C3:F0:88:91:2E'}</span>
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowMacModal(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-emerald-100 text-emerald-800 text-xs font-semibold rounded-lg border border-emerald-300 shadow-xs cursor-pointer self-start sm:self-auto transition-colors"
                  title="Inspect how MAC address is captured"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>MAC Verified (Inspect)</span>
                </button>
              </div>
            )}

            {/* Plans Grid: 2 Days, Weekly, Bi-Weekly, Monthly */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {DATA_PLANS.map((plan) => (
                <div
                  key={plan.id}
                  className={`bg-white rounded-2xl p-6 border transition-all flex flex-col justify-between shadow-xs relative ${
                    plan.popular
                      ? 'border-emerald-500 ring-2 ring-emerald-500/20 shadow-md'
                      : 'border-emerald-200 hover:border-emerald-400 hover:shadow-md'
                  }`}
                >
                  {plan.popular && (
                    <div className="absolute -top-3 right-6 bg-emerald-600 text-white text-[10px] font-extrabold uppercase tracking-wider px-3 py-0.5 rounded-full shadow-sm">
                      Most Popular Pass
                    </div>
                  )}

                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-800 font-bold text-xs border border-emerald-200/70">
                        {plan.duration}
                      </span>
                      <span className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider">
                        Unlimited Access
                      </span>
                    </div>

                    <h3 className="text-lg font-bold text-emerald-950 mt-1">{plan.title}</h3>
                    <p className="text-xs text-emerald-800 mt-1 leading-relaxed">{plan.tagline}</p>

                    <div className="my-4 pt-3 border-t border-emerald-100 flex items-baseline gap-2">
                      <span className="text-3xl font-extrabold font-display text-emerald-950">
                        ₦{plan.priceNaira.toLocaleString()}
                      </span>
                      <span className="text-xs text-emerald-700 font-medium">/ {plan.duration} (Unlimited)</span>
                    </div>

                    <ul className="space-y-2 mb-6">
                      {plan.features.map((feat, idx) => (
                        <li key={idx} className="flex items-start gap-2 text-xs text-emerald-900">
                          <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    onClick={() => handleOpenBuyPlan(plan)}
                    className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-xs active:scale-[0.98] ${
                      plan.popular
                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                        : 'bg-emerald-950 hover:bg-emerald-900 text-white'
                    }`}
                  >
                    <CreditCard className="w-4 h-4" />
                    <span>Subscribe & Pay ₦{plan.priceNaira.toLocaleString()}</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 4: PROFILE PAGE - USER PROFILE DETAILS & EDITING */}
        {/* ========================================================================= */}
        {activeTab === 'profile' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-emerald-200">
              <div>
                <h3 className="text-xl font-bold font-display text-emerald-950">Student / User Profile</h3>
                <p className="text-xs text-emerald-800 mt-0.5">
                  Your official Moshood Abiola Polytechnic identity credentials and registered device.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsEditingProfile(!isEditingProfile)}
                className="px-3.5 py-2 text-xs font-bold rounded-xl border transition-all cursor-pointer bg-white hover:bg-emerald-50 text-emerald-950 border-emerald-300"
              >
                {isEditingProfile ? 'Cancel Editing' : 'Edit Profile'}
              </button>
            </div>

            {isEditingProfile ? (
              <form onSubmit={handleSaveProfile} className="space-y-4 bg-emerald-50/50 p-6 rounded-2xl border border-emerald-200">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-emerald-900 mb-1.5">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={profileFullName}
                      onChange={(e) => setProfileFullName(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-white border border-emerald-300 rounded-xl text-sm text-emerald-950 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-emerald-900 mb-1.5">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      required
                      value={profilePhone}
                      onChange={(e) => setProfilePhone(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-white border border-emerald-300 rounded-xl text-sm text-emerald-950 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-emerald-900 mb-1.5">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={profileEmail}
                    onChange={(e) => setProfileEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-white border border-emerald-300 rounded-xl text-sm text-emerald-950 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-sm transition-all flex items-center gap-2 cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    <span>Save Profile Changes</span>
                  </button>
                </div>
              </form>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 bg-emerald-50/40 border border-emerald-200 rounded-xl">
                  <span className="text-[11px] text-emerald-800/80 uppercase tracking-wider block">Full Name</span>
                  <span className="text-base font-bold text-emerald-950">{session.fullName}</span>
                </div>

                <div className="p-4 bg-emerald-50/40 border border-emerald-200 rounded-xl">
                  <span className="text-[11px] text-emerald-800/80 uppercase tracking-wider block">User Type</span>
                  <span className="text-base font-bold text-emerald-800 capitalize">
                    {session.userType || 'Student'} Member
                  </span>
                </div>

                <div className="p-4 bg-emerald-50/40 border border-emerald-200 rounded-xl">
                  <span className="text-[11px] text-emerald-800/80 uppercase tracking-wider block">
                    Matric No / Identifier
                  </span>
                  <span className="text-base font-bold font-mono text-emerald-950">{session.matricNo}</span>
                </div>

                <div className="p-4 bg-emerald-50/40 border border-emerald-200 rounded-xl">
                  <span className="text-[11px] text-emerald-800/80 uppercase tracking-wider block">Registered Email</span>
                  <span className="text-base font-bold text-emerald-950">{session.email || 'N/A'}</span>
                </div>

                <div className="p-4 bg-emerald-50/40 border border-emerald-200 rounded-xl">
                  <span className="text-[11px] text-emerald-800/80 uppercase tracking-wider block">Department / Faculty</span>
                  <span className="text-base font-bold text-emerald-950">{session.department || 'Computer Science'}</span>
                </div>

                <div className="p-4 bg-emerald-50/40 border border-emerald-200 rounded-xl">
                  <span className="text-[11px] text-emerald-800/80 uppercase tracking-wider block">Phone Number</span>
                  <span className="text-base font-bold font-mono text-emerald-950">{session.phone || '08123456789'}</span>
                </div>

                <div className="p-4 bg-emerald-50/40 border border-emerald-200 rounded-xl">
                  <span className="text-[11px] text-emerald-800/80 uppercase tracking-wider block">Bound Device MAC</span>
                  <span className="text-base font-bold font-mono text-emerald-800">{session.macAddress}</span>
                </div>

                <div className="p-4 bg-emerald-50/40 border border-emerald-200 rounded-xl">
                  <span className="text-[11px] text-emerald-800/80 uppercase tracking-wider block">Account Status</span>
                  <span className="text-base font-bold text-emerald-700 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" /> Verified MAPOLY Network Identity
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 5: SETTINGS PAGE - PASSWORD UPDATE & SECURITY CONFIGURATION */}
        {/* ========================================================================= */}
        {activeTab === 'settings' && (
          <div className="space-y-6">
            <div>
              <h3 className="text-xl font-bold font-display text-emerald-950">Account & Security Settings</h3>
              <p className="text-xs text-emerald-800 mt-0.5">
                Update your login password and manage campus connection preferences.
              </p>
            </div>

            {/* PASSWORD UPDATE FORM (EXPLICIT USER REQUIREMENT) */}
            <div className="bg-emerald-50/50 border border-emerald-200 rounded-2xl p-6">
              <div className="flex items-center gap-2 mb-4 pb-3 border-b border-emerald-200">
                <KeyRound className="w-5 h-5 text-emerald-700" />
                <h4 className="text-sm font-bold text-emerald-950">Change WiFi Portal Password</h4>
              </div>

              {passwordSuccessMessage && (
                <div className="mb-4 p-3 bg-emerald-100 border border-emerald-300 rounded-xl text-emerald-900 text-xs flex items-center gap-2 font-medium">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>{passwordSuccessMessage}</span>
                </div>
              )}

              {passwordErrorMessage && (
                <div className="mb-4 p-3 bg-white border-2 border-emerald-600 rounded-xl text-emerald-950 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>{passwordErrorMessage}</span>
                </div>
              )}

              <form onSubmit={handleUpdatePassword} className="space-y-4">
                {/* Current Password with Preview */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-emerald-900 mb-1.5">
                    Current Password
                  </label>
                  <div className="relative max-w-md">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-emerald-700">
                      <Lock className="w-4 h-4" />
                    </div>
                    <input
                      type={showCurrentPassword ? 'text' : 'password'}
                      required
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="Enter existing password"
                      className="w-full pl-10 pr-11 py-2.5 bg-white border border-emerald-300 rounded-xl text-sm text-emerald-950 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                      className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-emerald-700 hover:text-emerald-900 cursor-pointer"
                      title={showCurrentPassword ? 'Hide password' : 'Show password'}
                    >
                      {showCurrentPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* New Password with Preview & 6-character check */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs font-bold uppercase tracking-wider text-emerald-900">
                        New Password
                      </label>
                      <span className={`text-[11px] font-semibold ${strength.textClass}`}>
                        {strength.text}
                      </span>
                    </div>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-emerald-700">
                        <Lock className="w-4 h-4" />
                      </div>
                      <input
                        type={showNewPassword ? 'text' : 'password'}
                        required
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Min 6 characters"
                        className="w-full pl-10 pr-11 py-2.5 bg-white border border-emerald-300 rounded-xl text-sm text-emerald-950 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword(!showNewPassword)}
                        className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-emerald-700 hover:text-emerald-900 cursor-pointer"
                        title={showNewPassword ? 'Hide password' : 'Show password'}
                      >
                        {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>

                    {/* 6-character meter bar */}
                    <div className="mt-2 space-y-1">
                      <div className="grid grid-cols-4 gap-1 h-1.5">
                        <div className={`h-full rounded-full ${strength.score >= 1 ? strength.color : 'bg-emerald-200/60'}`}></div>
                        <div className={`h-full rounded-full ${strength.score >= 2 ? strength.color : 'bg-emerald-200/60'}`}></div>
                        <div className={`h-full rounded-full ${strength.score >= 3 ? strength.color : 'bg-emerald-200/60'}`}></div>
                        <div className={`h-full rounded-full ${strength.score >= 4 ? strength.color : 'bg-emerald-200/60'}`}></div>
                      </div>
                      <span className="text-[11px] text-emerald-800 flex items-center gap-1">
                        {isNewPasswordMinLength ? (
                          <span className="text-emerald-700 font-bold flex items-center gap-1">
                            <Check className="w-3 h-3 stroke-[3]" /> 6+ characters (strength met)
                          </span>
                        ) : (
                          'Must contain at least 6 characters'
                        )}
                      </span>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs font-bold uppercase tracking-wider text-emerald-900">
                        Confirm New Password
                      </label>
                      {newPasswordsMatch && (
                        <span className="text-[11px] text-emerald-700 font-bold flex items-center gap-1">
                          <Check className="w-3 h-3 stroke-[3]" /> Passwords match
                        </span>
                      )}
                    </div>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-emerald-700">
                        <Lock className="w-4 h-4" />
                      </div>
                      <input
                        type={showConfirmNewPassword ? 'text' : 'password'}
                        required
                        value={confirmNewPassword}
                        onChange={(e) => setConfirmNewPassword(e.target.value)}
                        placeholder="Re-enter new password"
                        className="w-full pl-10 pr-11 py-2.5 bg-white border border-emerald-300 rounded-xl text-sm text-emerald-950 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmNewPassword(!showConfirmNewPassword)}
                        className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-emerald-700 hover:text-emerald-900 cursor-pointer"
                        title={showConfirmNewPassword ? 'Hide password' : 'Show password'}
                      >
                        {showConfirmNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    <p className="text-[11px] text-emerald-800 mt-2">
                      Retype your new password exactly as entered.
                    </p>
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer"
                  >
                    Update Password
                  </button>
                </div>
              </form>
            </div>

            {/* Notification & MAC Preferences */}
            <div className="bg-emerald-50/50 border border-emerald-200 rounded-2xl p-6 space-y-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-900">
                Plan Expiry & Network Notifications
              </h4>

              <div className="flex items-center justify-between p-3.5 bg-white rounded-xl border border-emerald-200">
                <div>
                  <span className="text-xs font-bold text-emerald-950 block">
                    SMS Plan Expiry Alerts
                  </span>
                  <span className="text-[11px] text-emerald-800">
                    Receive SMS reminder 24 hours before your device plan expires.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setSmsAlerts(!smsAlerts)}
                  className="cursor-pointer text-emerald-600"
                >
                  {smsAlerts ? <ToggleRight className="w-6 h-6" /> : <ToggleLeft className="w-6 h-6 text-emerald-300" />}
                </button>
              </div>

              <div className="flex items-center justify-between p-3.5 bg-white rounded-xl border border-emerald-200">
                <div>
                  <span className="text-xs font-bold text-emerald-950 block">
                    Auto-Renewal Email Receipts
                  </span>
                  <span className="text-[11px] text-emerald-800">
                    Send breakdown receipt to registered email upon subscription renewal.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setEmailReceipts(!emailReceipts)}
                  className="cursor-pointer text-emerald-600"
                >
                  {emailReceipts ? <ToggleRight className="w-6 h-6" /> : <ToggleLeft className="w-6 h-6 text-emerald-300" />}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Mobile Bottom Navigation Bar (md:hidden) */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-emerald-200 py-1 px-2 flex items-center justify-around shadow-[0_-4px_20px_rgba(6,78,59,0.08)]"
      >
        <button
          type="button"
          onClick={() => setActiveTab('overview')}
          className={`flex flex-col items-center justify-center py-1.5 px-2 rounded-xl text-[10px] font-semibold transition-all cursor-pointer select-none min-w-[56px] ${
            activeTab === 'overview'
              ? 'text-emerald-950 font-bold bg-emerald-100'
              : 'text-emerald-800/80 hover:text-emerald-950 active:scale-95'
          }`}
        >
          <Radio className={`w-4 h-4 mb-0.5 ${activeTab === 'overview' ? 'text-emerald-700 stroke-[2.5]' : 'text-emerald-600/70'}`} />
          <span>Plan</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('manage-devices')}
          className={`flex flex-col items-center justify-center py-1.5 px-2 rounded-xl text-[10px] font-semibold transition-all cursor-pointer select-none relative min-w-[56px] ${
            activeTab === 'manage-devices'
              ? 'text-emerald-950 font-bold bg-emerald-100'
              : 'text-emerald-800/80 hover:text-emerald-950 active:scale-95'
          }`}
        >
          <div className="relative">
            <Laptop className={`w-4 h-4 mb-0.5 ${activeTab === 'manage-devices' ? 'text-emerald-700 stroke-[2.5]' : 'text-emerald-600/70'}`} />
            <span className="absolute -top-1 -right-2 px-1 py-0.2 bg-emerald-950 text-white rounded-full text-[8px] font-mono font-bold leading-tight">
              {session.linkedDevices?.length || 1}
            </span>
          </div>
          <span>Devices</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('buy-plan')}
          className={`flex flex-col items-center justify-center py-1.5 px-2 rounded-xl text-[10px] font-semibold transition-all cursor-pointer select-none relative min-w-[56px] ${
            activeTab === 'buy-plan'
              ? 'text-emerald-950 font-bold bg-emerald-100'
              : 'text-emerald-800/80 hover:text-emerald-950 active:scale-95'
          }`}
        >
          <div className="relative">
            <ShoppingCart className={`w-4 h-4 mb-0.5 ${activeTab === 'buy-plan' ? 'text-emerald-700 stroke-[2.5]' : 'text-emerald-600/70'}`} />
            {(!session.daysLeft || session.daysLeft === 0) && (
              <span className="absolute -top-1 -right-2 w-2 h-2 rounded-full bg-emerald-600 ring-2 ring-white animate-pulse" />
            )}
          </div>
          <span>Buy</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('profile')}
          className={`flex flex-col items-center justify-center py-1.5 px-2 rounded-xl text-[10px] font-semibold transition-all cursor-pointer select-none min-w-[56px] ${
            activeTab === 'profile'
              ? 'text-emerald-950 font-bold bg-emerald-100'
              : 'text-emerald-800/80 hover:text-emerald-950 active:scale-95'
          }`}
        >
          <User className={`w-4 h-4 mb-0.5 ${activeTab === 'profile' ? 'text-emerald-700 stroke-[2.5]' : 'text-emerald-600/70'}`} />
          <span>Profile</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('settings')}
          className={`flex flex-col items-center justify-center py-1.5 px-2 rounded-xl text-[10px] font-semibold transition-all cursor-pointer select-none min-w-[56px] ${
            activeTab === 'settings'
              ? 'text-emerald-950 font-bold bg-emerald-100'
              : 'text-emerald-800/80 hover:text-emerald-950 active:scale-95'
          }`}
        >
          <SettingsIcon className={`w-4 h-4 mb-0.5 ${activeTab === 'settings' ? 'text-emerald-700 stroke-[2.5]' : 'text-emerald-600/70'}`} />
          <span>Settings</span>
        </button>
      </nav>
      <PaymentModal
        isOpen={isPaymentModalOpen}
        plan={selectedPlanForPayment}
        currentSession={session}
        targetDeviceId={selectedTargetDevice?.id}
        targetDeviceMac={selectedTargetDevice?.macAddress}
        targetDeviceName={selectedTargetDevice?.name}
        onClose={() => {
          setIsPaymentModalOpen(false);
          setSelectedTargetDevice(null);
        }}
        onPaymentSuccess={handlePaymentComplete}
      />

      {/* Device MAC Details & Capture Method Modal */}
      <DeviceMacModal
        isOpen={showMacModal}
        onClose={() => setShowMacModal(false)}
        currentMac={session.macAddress}
        onUpdateMac={(newMac) => {
          onUpdateSession({
            ...session,
            macAddress: newMac,
            linkedDevices: session.linkedDevices.map((d) =>
              d.isCurrentDevice ? { ...d, macAddress: newMac } : d
            ),
          });
        }}
      />
    </div>
  );
};
