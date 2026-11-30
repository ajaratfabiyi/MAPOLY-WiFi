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
  Coins,
  Sparkles,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
} from 'lucide-react';
import { UserSession, LinkedDevice, DataPlan, PaymentReceipt } from '../types';
import { DATA_PLANS } from '../data/mockData';
import { PaymentModal } from './PaymentModal';
import { DeviceMacModal } from './DeviceMacModal';
import { BrandLogo } from './BrandLogo';
import {
  apiAddDevice,
  apiDeleteDevice,
  ApiError,
  apiGetMe,
  apiGetMyPayments,
  apiListPlans,
  apiSetDevicePriority,
  apiUpdateDevice,
  apiUpdateMe,
  apiUpdateMyPassword,
  mapMeToSession,
  PlanOut,
  StudentPaymentItem,
} from '../lib/api';
import { getCapturedDeviceInfo } from '../utils/deviceInfo';

interface StudentDashboardProps {
  session: UserSession;
  onLogout: () => void;
  onSessionExpired?: () => void;
  onUpdateSession: (updated: UserSession) => void;
  showToast: (msg: string) => void;
  initialTab?: 'overview' | 'manage-devices' | 'device-priority' | 'buy-plan' | 'profile' | 'settings';
}

export const StudentDashboard: React.FC<StudentDashboardProps> = ({
  session,
  onLogout,
  onSessionExpired,
  onUpdateSession,
  showToast,
  initialTab = 'overview',
}) => {
  // Navigation tabs: 'overview' | 'manage-devices' | 'device-priority' | 'buy-plan' | 'profile' | 'settings'
  const [activeTab, setActiveTab] = useState<'overview' | 'manage-devices' | 'device-priority' | 'buy-plan' | 'profile' | 'settings'>(initialTab);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // Sync activeTab when initialTab prop changes (e.g. after newly registering)
  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  // Selected plan for checkout modal
  const [selectedPlanForPayment, setSelectedPlanForPayment] = useState<DataPlan | null>(null);
  const [selectedPaymentMode, setSelectedPaymentMode] = useState<'cash' | 'points'>('cash');
  const [selectedTargetDevice, setSelectedTargetDevice] = useState<LinkedDevice | null>(null);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);

  // Gated users have free access and never buy plans
  const canBuyPlans = session.userType !== 'gated';
  const [showMacModal, setShowMacModal] = useState(false);

  // New device modal / form state
  const [isAddingDevice, setIsAddingDevice] = useState(false);
  const [newDeviceName, setNewDeviceName] = useState('Study Laptop');
  const [newDeviceType, setNewDeviceType] = useState<'laptop' | 'phone' | 'tablet'>('laptop');
  const [newDeviceMac, setNewDeviceMac] = useState('58:91:CF:7B:33:0A');

  // Inline rename state
  const [editingDeviceId, setEditingDeviceId] = useState<string | null>(null);
  const [editingDeviceName, setEditingDeviceName] = useState('');

  // Device removal confirmation dialog state
  const [devicePendingRemoval, setDevicePendingRemoval] = useState<LinkedDevice | null>(null);
  const [isRemovingDevice, setIsRemovingDevice] = useState(false);
  const [removeDeviceError, setRemoveDeviceError] = useState<string | null>(null);
  const cancelRemoveBtnRef = React.useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (devicePendingRemoval) {
      cancelRemoveBtnRef.current?.focus();
    }
  }, [devicePendingRemoval]);

  // Device priority ordering state (PUT /api/devices/priority)
  const computeInitialPriorityOrder = (devices: LinkedDevice[]): number[] => {
    const withBackendId = devices.filter(
      (d): d is LinkedDevice & { backendId: number } => typeof d.backendId === 'number'
    );
    const hasExplicitPriority = withBackendId.some((d) => typeof d.priority === 'number');
    if (hasExplicitPriority) {
      return withBackendId
        .filter((d) => typeof d.priority === 'number')
        .sort((a, b) => (a.priority as number) - (b.priority as number))
        .map((d) => d.backendId);
    }
    return withBackendId.map((d) => d.backendId);
  };

  const [priorityOrderIds, setPriorityOrderIds] = useState<number[]>(() =>
    computeInitialPriorityOrder(session.linkedDevices || [])
  );
  const [isSavingPriority, setIsSavingPriority] = useState(false);
  const [priorityError, setPriorityError] = useState<string | null>(null);
  const [prioritySuccess, setPrioritySuccess] = useState<string | null>(null);

  useEffect(() => {
    setPriorityOrderIds(computeInitialPriorityOrder(session.linkedDevices || []));
  }, [session.linkedDevices]);

  // Auto-renew & Live Plans state (strictly populated from GET /api/plans)
  const [autoRenew, setAutoRenew] = useState(session.autoRenew ?? true);
  const [plans, setPlans] = useState<DataPlan[]>([]);
  const [isLoadingPlans, setIsLoadingPlans] = useState(true);
  const [plansError, setPlansError] = useState<string | null>(null);

  // Async action loading states
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const [isSubmittingDevice, setIsSubmittingDevice] = useState(false);

  // Profile Edit State
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profilePhone, setProfilePhone] = useState(session.phone || '');
  const [profileEmail, setProfileEmail] = useState(session.email || '');

  // Keep local form fields synced with updated backend session
  useEffect(() => {
    setAutoRenew(session.autoRenew ?? true);
    setProfilePhone(session.phone || '');
    setProfileEmail(session.email || '');
  }, [session.autoRenew, session.phone, session.email]);

  const mapBackendPlans = (backendPlans: PlanOut[]): DataPlan[] => {
    return backendPlans.map((bp) => {
      const days = Math.max(1, Math.round(bp.duration_hours / 24));
      const durationLabel = `${days} ${days === 1 ? 'Day' : 'Days'} (${bp.duration_hours} Hours)`;
      const category: DataPlan['category'] =
        days <= 1
          ? 'daily'
          : days <= 2
            ? '2-days'
            : days <= 7
              ? 'weekly'
              : days <= 14
                ? 'bi-weekly'
                : 'monthly';

      const template =
        DATA_PLANS.find((p) => p.id === bp.id) ||
        DATA_PLANS.find((p) => p.category === category);

      const pointsAward = typeof bp.points_award === 'number' ? bp.points_award : 0;
      const pointsCost = typeof bp.points_cost === 'number' ? bp.points_cost : null;
      const deviceCount =
        typeof bp.device_count === 'number' && bp.device_count > 0 ? bp.device_count : 1;

      if (template) {
        return {
          ...template,
          id: bp.id,
          title: bp.title || template.title,
          priceNaira: bp.price_naira,
          pointsAward,
          pointsCost,
          deviceCount,
          duration: durationLabel,
          validity: durationLabel,
          popular: bp.popular,
          category,
          speedLimit: bp.speed_limit_mbps ? `Up to ${bp.speed_limit_mbps} Mbps` : template.speedLimit,
        };
      }

      return {
        id: bp.id,
        title: bp.title,
        tagline: `Continuous ${bp.duration_hours}-hour unlimited campus internet access.`,
        duration: durationLabel,
        validity: durationLabel,
        priceNaira: bp.price_naira,
        pointsAward,
        pointsCost,
        deviceCount,
        popular: bp.popular,
        speedLimit: bp.speed_limit_mbps ? `Up to ${bp.speed_limit_mbps} Mbps` : 'High-Speed Unlimited',
        category,
        isUnlimited: true,
        features: [
          'Unlimited High-Speed Campus Internet',
          `Continuous ${bp.duration_hours} Hours Validity from Activation`,
          'No Data Limits or Megabyte Caps',
          'Works across covered devices on your account',
        ],
      };
    });
  };

  const fetchPlans = async () => {
    setIsLoadingPlans(true);
    setPlansError(null);
    try {
      const backendPlans = await apiListPlans();
      setPlans(Array.isArray(backendPlans) ? mapBackendPlans(backendPlans) : []);
    } catch (err) {
      setPlansError(
        err instanceof Error ? err.message : 'Unable to load internet plans from server.'
      );
      setPlans([]);
    } finally {
      setIsLoadingPlans(false);
    }
  };

  // Fetch live plans from FastAPI backend
  useEffect(() => {
    let active = true;
    setIsLoadingPlans(true);
    setPlansError(null);

    apiListPlans()
      .then((backendPlans) => {
        if (!active) return;
        setPlans(Array.isArray(backendPlans) ? mapBackendPlans(backendPlans) : []);
      })
      .catch((err) => {
        if (!active) return;
        setPlansError(
          err instanceof Error ? err.message : 'Unable to load internet plans from server.'
        );
        setPlans([]);
      })
      .finally(() => {
        if (active) setIsLoadingPlans(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const refreshSessionFromServer = async () => {
    const me = await apiGetMe();
    const updated = mapMeToSession(me, getCapturedDeviceInfo());
    onUpdateSession(updated);
    fetchPaymentHistory();
    return updated;
  };

  // Payment history state (GET /api/me/payments?limit=50)
  const [paymentHistory, setPaymentHistory] = useState<StudentPaymentItem[]>([]);
  const [isLoadingPayments, setIsLoadingPayments] = useState(true);
  const [paymentsError, setPaymentsError] = useState<string | null>(null);

  const fetchPaymentHistory = async () => {
    setIsLoadingPayments(true);
    setPaymentsError(null);
    try {
      const items = await apiGetMyPayments(50);
      setPaymentHistory(items);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        if (onSessionExpired) {
          onSessionExpired();
        } else {
          onLogout();
        }
        return;
      }
      setPaymentsError(
        err instanceof Error ? err.message : 'Unable to load payment history.'
      );
    } finally {
      setIsLoadingPayments(false);
    }
  };

  useEffect(() => {
    let active = true;
    setIsLoadingPayments(true);
    setPaymentsError(null);

    apiGetMyPayments(50)
      .then((items) => {
        if (active) setPaymentHistory(items);
      })
      .catch((err) => {
        if (!active) return;
        if (err instanceof ApiError && err.status === 401) {
          if (onSessionExpired) {
            onSessionExpired();
          } else {
            onLogout();
          }
          return;
        }
        setPaymentsError(
          err instanceof Error ? err.message : 'Unable to load payment history.'
        );
      })
      .finally(() => {
        if (active) setIsLoadingPayments(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const formatPaymentMethod = (method: string | null): string => {
    switch ((method || '').toLowerCase()) {
      case 'card':
        return 'Card';
      case 'transfer':
        return 'Bank transfer';
      case 'ussd':
        return 'USSD';
      case 'voucher':
        return 'Voucher';
      case 'points':
        return 'Points';
      case 'admin':
        return 'Granted by admin';
      default:
        return '—';
    }
  };

  const formatPaymentDate = (iso?: string | null): string => {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    const datePart = d.toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
    const timePart = d.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
    return `${datePart}, ${timePart}`;
  };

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

  // Handle Auto-Renew Toggle for primary/current device
  const handleToggleAutoRenew = async () => {
    const nextVal = !autoRenew;
    const currentDevice =
      session.linkedDevices.find((d) => d.isCurrentDevice || d.macAddress === session.macAddress) ||
      session.linkedDevices[0];

    try {
      if (currentDevice && typeof currentDevice.backendId === 'number') {
        await apiUpdateDevice(currentDevice.backendId, { auto_renew: nextVal });
        await refreshSessionFromServer();
      } else {
        setAutoRenew(nextVal);
        onUpdateSession({
          ...session,
          autoRenew: nextVal,
        });
      }
      showToast(
        nextVal
          ? 'Auto-Renew is now ON. Plan will renew automatically on expiry.'
          : 'Auto-Renew is now OFF. Plan will expire at the end of the period.'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update auto-renew setting.');
    }
  };

  // Handle Profile Save
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError(null);
    setIsSavingProfile(true);
    try {
      const updatedMe = await apiUpdateMe({
        phone: profilePhone.trim() || null,
        email: profileEmail.trim() || null,
      });
      onUpdateSession(mapMeToSession(updatedMe, getCapturedDeviceInfo()));
      setIsEditingProfile(false);
      showToast('Profile updated successfully!');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not update profile.';
      setProfileError(msg);
      showToast(msg);
    } finally {
      setIsSavingProfile(false);
    }
  };

  // Password Strength Calculation (8+ characters check)
  const isNewPasswordMinLength = newPassword.length >= 8;
  const hasLetters = /[a-zA-Z]/.test(newPassword);
  const hasNumbers = /[0-9]/.test(newPassword);
  const newPasswordsMatch = confirmNewPassword.length > 0 && newPassword === confirmNewPassword;

  const calculatePasswordStrength = () => {
    if (newPassword.length === 0) {
      return { score: 0, text: 'Enter new password', color: 'bg-[#D4D4D4]', textClass: 'text-[#777777]' };
    }
    if (newPassword.length < 8) {
      return {
        score: 1,
        text: `Too Short (${8 - newPassword.length} more chars needed)`,
        color: 'bg-[#F0A030]',
        textClass: 'text-[#1B2A4A] font-semibold',
      };
    }
    if (hasLetters && hasNumbers && newPassword.length >= 10) {
      return { score: 4, text: 'Strong Password', color: 'bg-[#3D1152]', textClass: 'text-[#3D1152] font-bold' };
    }
    if (hasLetters && hasNumbers) {
      return { score: 3, text: 'Good Password', color: 'bg-[#1B2A4A]', textClass: 'text-[#1B2A4A] font-semibold' };
    }
    return { score: 2, text: 'Fair (8+ chars)', color: 'bg-[#F0A030]', textClass: 'text-[#222222] font-medium' };
  };

  const strength = calculatePasswordStrength();

  // Handle Password Update Form Submit
  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordErrorMessage(null);
    setPasswordSuccessMessage(null);

    if (!currentPassword) {
      setPasswordErrorMessage('Please enter your current password.');
      return;
    }
    if (newPassword.length < 8) {
      setPasswordErrorMessage('New password must be at least 8 characters long.');
      return;
    }
    if (newPassword === currentPassword) {
      setPasswordErrorMessage('New password must be different from your current password.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPasswordErrorMessage('New passwords do not match. Please verify.');
      return;
    }

    setIsUpdatingPassword(true);
    try {
      await apiUpdateMyPassword({
        current_password: currentPassword,
        new_password: newPassword,
      });
      setPasswordSuccessMessage(
        'Your MAPOLY WiFi portal password has been updated successfully!'
      );
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      showToast('Password changed successfully.');
    } catch (err) {
      setPasswordErrorMessage(
        err instanceof Error ? err.message : 'Unable to update password. Please check your current password.'
      );
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  // Navigate to Buy Plan for current session
  const handleQuickRenewNow = () => {
    if (!canBuyPlans) return;
    setSelectedTargetDevice(null);
    setActiveTab('buy-plan');
    showToast('Select a plan to activate or extend your WiFi access.');
  };

  // Toggle Auto-Renew for any specific device on the account
  const handleToggleDeviceAutoRenew = async (device: LinkedDevice) => {
    const nextVal = !(device.autoRenew ?? true);
    try {
      if (typeof device.backendId === 'number') {
        await apiUpdateDevice(device.backendId, { auto_renew: nextVal });
        await refreshSessionFromServer();
      } else {
        const updatedDevices = (session.linkedDevices || []).map((d) =>
          d.id === device.id ? { ...d, autoRenew: nextVal } : d
        );
        onUpdateSession({
          ...session,
          linkedDevices: updatedDevices,
        });
      }
      showToast(
        nextVal
          ? `Auto-renew turned ON for "${device.name}".`
          : `Auto-renew turned OFF for "${device.name}".`
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not update device auto-renew.');
    }
  };

  // Trigger Plan Update / Purchase for this specific device
  const handleStartDevicePlanUpdate = (device: LinkedDevice) => {
    setSelectedTargetDevice(device);
    setActiveTab('buy-plan');
    showToast(`Select a duration pass below for "${device.name}" (MAC: ${device.macAddress}).`);
  };

  // Add a new device via FastAPI POST /api/devices
  const handleAddNewDevice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDeviceName.trim()) {
      showToast('Please provide a name for the device.');
      return;
    }

    const cleanMac = newDeviceMac.trim().toUpperCase();
    if (!cleanMac) {
      showToast('Please provide a valid MAC address.');
      return;
    }

    setIsSubmittingDevice(true);
    try {
      await apiAddDevice({
        name: newDeviceName.trim(),
        mac: cleanMac,
      });
      await refreshSessionFromServer();
      setIsAddingDevice(false);
      setNewDeviceName('Study Laptop');
      showToast(`Device "${newDeviceName.trim()}" added to account! You can now subscribe a plan for it.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to authorize new device.');
    } finally {
      setIsSubmittingDevice(false);
    }
  };

  // Request device removal (opens confirmation dialog)
  const handleRequestRemoveDevice = (device: LinkedDevice) => {
    setRemoveDeviceError(null);
    setDevicePendingRemoval(device);
  };

  // Confirm device removal via DELETE /api/devices/{device_id}?confirm=true
  const handleConfirmRemoveDevice = async () => {
    if (!devicePendingRemoval) return;
    setRemoveDeviceError(null);
    setIsRemovingDevice(true);

    try {
      if (typeof devicePendingRemoval.backendId === 'number') {
        await apiDeleteDevice(devicePendingRemoval.backendId);
        await refreshSessionFromServer();
      } else {
        const updated = (session.linkedDevices || []).filter(
          (d) => d.id !== devicePendingRemoval.id
        );
        onUpdateSession({
          ...session,
          activeDevices: updated.length,
          linkedDevices: updated,
        });
      }
      const removedName = devicePendingRemoval.name;
      setDevicePendingRemoval(null);
      showToast(`"${removedName}" removed from your account.`);
    } catch (err) {
      setRemoveDeviceError(
        err instanceof Error ? err.message : 'Could not remove device.'
      );
    } finally {
      setIsRemovingDevice(false);
    }
  };

  // Save renamed device via FastAPI PATCH /api/devices/{device_id}
  const handleSaveRename = async (device: LinkedDevice) => {
    const trimmed = editingDeviceName.trim();
    if (!trimmed) return;
    try {
      if (typeof device.backendId === 'number') {
        await apiUpdateDevice(device.backendId, { name: trimmed });
        await refreshSessionFromServer();
      } else {
        const updated = (session.linkedDevices || []).map((d) =>
          d.id === device.id ? { ...d, name: trimmed } : d
        );
        onUpdateSession({
          ...session,
          linkedDevices: updated,
        });
      }
      setEditingDeviceId(null);
      showToast('Device name updated.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not rename device.');
    }
  };

  const handleMovePriority = (deviceId: number, direction: 'up' | 'down') => {
    setPriorityError(null);
    setPrioritySuccess(null);
    setPriorityOrderIds((prev) => {
      const idx = prev.indexOf(deviceId);
      if (idx === -1) return prev;
      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= prev.length) return prev;
      const next = [...prev];
      const [moved] = next.splice(idx, 1);
      next.splice(targetIdx, 0, moved);
      return next;
    });
  };

  const handleExcludeFromPriority = (deviceId: number) => {
    setPriorityError(null);
    setPrioritySuccess(null);
    setPriorityOrderIds((prev) => prev.filter((id) => id !== deviceId));
  };

  const handleIncludeInPriority = (deviceId: number) => {
    setPriorityError(null);
    setPrioritySuccess(null);
    setPriorityOrderIds((prev) => (prev.includes(deviceId) ? prev : [...prev, deviceId]));
  };

  const handleSaveDevicePriority = async () => {
    setPriorityError(null);
    setPrioritySuccess(null);
    setIsSavingPriority(true);
    try {
      const res = await apiSetDevicePriority(priorityOrderIds);
      await refreshSessionFromServer();
      const msg =
        res?.message?.trim() ||
        'Device priority order saved. Account plans will connect devices in this order.';
      setPrioritySuccess(msg);
      showToast('Device priority saved.');
    } catch (err) {
      setPriorityError(
        err instanceof Error ? err.message : 'Could not save device priority.'
      );
    } finally {
      setIsSavingPriority(false);
    }
  };

  const handleOpenBuyPlan = (plan: DataPlan, mode: 'cash' | 'points' = 'cash') => {
    setSelectedPlanForPayment(plan);
    setSelectedPaymentMode(mode);
    setIsPaymentModalOpen(true);
  };

  const handlePaymentComplete = (receipt: PaymentReceipt, updatedSession: UserSession) => {
    setIsPaymentModalOpen(false);
    setSelectedTargetDevice(null);
    onUpdateSession(updatedSession);
    if (receipt.paymentMethod === 'points') {
      showToast(
        `Plan activated with ${(receipt.pointsSpent ?? 0).toLocaleString()} points! ${updatedSession.planName} is now active.`
      );
    } else {
      showToast(
        `Subscription activated! You earned ${(receipt.pointsAwarded ?? 0).toLocaleString()} points.`
      );
    }
    setActiveTab('manage-devices');
  };

  return (
    <div className="bg-white rounded-2xl shadow-xl shadow-[#1B2A4A]/10 border border-[#D4D4D4] overflow-hidden w-full mx-auto my-3 sm:my-6 flex flex-col md:flex-row min-h-[640px] relative text-[#222222]">
      {/* ========================================================================= */}
      {/* MOBILE TOP BAR (md:hidden) */}
      {/* ========================================================================= */}
      <div className="md:hidden flex items-center justify-between p-3.5 bg-[#3D1152] text-white border-b border-[#2C0B3C] shrink-0">
        <button
          type="button"
          onClick={() => setIsMobileSidebarOpen(true)}
          className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#1B2A4A] hover:bg-[#1B2A4A]/85 active:scale-95 text-white text-xs font-bold border border-white/20 cursor-pointer shadow-xs transition-all"
          aria-label="Open sidebar menu"
        >
          <Menu className="w-4 h-4 text-[#F0A030]" />
          <span>Menu</span>
        </button>

        <div className="flex items-center gap-2">
          <BrandLogo className="w-6 h-6 shadow-xs shrink-0" />
          <span className="font-display font-extrabold text-sm tracking-tight text-white">
            MAPOLY<span className="text-[#F0A030]">WiFi</span>
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
            session.daysLeft > 0 ? 'bg-[#1B2A4A] text-white border border-[#F0A030]/60' : 'bg-[#F0A030] text-[#222222]'
          }`}>
            {session.daysLeft > 0 ? `${session.daysLeft}d left` : 'No plan'}
          </span>
          <button
            type="button"
            onClick={() => setIsMobileSidebarOpen(true)}
            className="w-8 h-8 rounded-lg bg-white text-[#3D1152] border border-white flex items-center justify-center font-extrabold text-xs cursor-pointer"
            title="Open account menu"
          >
            {(session.email || 'M').charAt(0).toUpperCase()}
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
            className="fixed inset-0 bg-[#1B2A4A]/70 backdrop-blur-xs transition-opacity"
            onClick={() => setIsMobileSidebarOpen(false)}
          />

          {/* Drawer Panel */}
          <aside className="relative z-50 w-72 sm:w-80 bg-[#3D1152] text-white flex flex-col justify-between p-5 shadow-2xl border-r border-[#2C0B3C] h-full overflow-y-auto animate-in slide-in-from-left duration-200">
            <div className="space-y-5">
              {/* Drawer Header */}
              <div className="flex items-center justify-between pb-3.5 border-b border-white/20">
                <div className="flex items-center gap-2.5">
                  <BrandLogo className="w-7 h-7 shadow-xs shrink-0" />
                  <span className="font-display font-extrabold text-sm text-white">
                    MAPOLY<span className="text-[#F0A030]">WiFi</span>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsMobileSidebarOpen(false)}
                  className="p-1.5 rounded-lg text-white/90 hover:text-white hover:bg-[#1B2A4A] cursor-pointer"
                  aria-label="Close sidebar menu"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Student Identity Card */}
              <div className="flex items-center gap-3 p-3 bg-[#1B2A4A] rounded-xl border border-[#F0A030]/40">
                <div className="w-11 h-11 rounded-xl bg-white text-[#3D1152] flex items-center justify-center font-extrabold text-lg shrink-0">
                  {(session.email || 'M').charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-white truncate">{session.email}</h3>
                  <p className="text-[11px] font-mono text-white/85 truncate">{session.matricNo}</p>
                  <span className="inline-block px-1.5 py-0.5 rounded bg-[#F0A030] text-[#222222] font-bold uppercase text-[9px] tracking-wider mt-0.5">
                    {session.userType || 'student'}
                  </span>
                </div>
              </div>

              {/* Navigation Menu in Drawer */}
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-white/85 mb-2 px-1">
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
                        ? 'bg-white text-[#3D1152] font-bold shadow-sm'
                        : 'text-white/95 hover:text-white hover:bg-[#1B2A4A]/70'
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
                        ? 'bg-white text-[#3D1152] font-bold shadow-sm'
                        : 'text-white/95 hover:text-white hover:bg-[#1B2A4A]/70'
                    }`}
                  >
                    <span className="flex items-center gap-3 truncate">
                      <Laptop className="w-4 h-4 shrink-0" />
                      <span className="truncate">Manage Devices</span>
                    </span>
                    <span className={`px-1.5 py-0.5 rounded font-mono text-[10px] font-bold shrink-0 ${
                      activeTab === 'manage-devices'
                        ? 'bg-[#3D1152] text-white'
                        : 'bg-[#1B2A4A] text-white border border-white/20'
                    }`}>
                      {session.linkedDevices?.length ?? 0}
                    </span>
                  </button>

                  <button
                    onClick={() => {
                      setActiveTab('device-priority');
                      setIsMobileSidebarOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer text-left ${
                      activeTab === 'device-priority'
                        ? 'bg-white text-[#3D1152] font-bold shadow-sm'
                        : 'text-white/95 hover:text-white hover:bg-[#1B2A4A]/70'
                    }`}
                  >
                    <ArrowUpDown className="w-4 h-4 shrink-0" />
                    <span className="truncate">Device Priority</span>
                  </button>

                  {canBuyPlans && (<button
                    onClick={() => {
                      setActiveTab('buy-plan');
                      setIsMobileSidebarOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer text-left ${
                      activeTab === 'buy-plan'
                        ? 'bg-white text-[#3D1152] font-bold shadow-sm'
                        : 'text-white/95 hover:text-white hover:bg-[#1B2A4A]/70'
                    }`}
                  >
                    <span className="flex items-center gap-3 truncate">
                      <ShoppingCart className="w-4 h-4 shrink-0" />
                      <span className="truncate">Buy Internet Plan</span>
                    </span>
                    {canBuyPlans && (!session.daysLeft || session.daysLeft === 0) && (
                      <span className="px-1.5 py-0.5 rounded font-extrabold text-[9px] uppercase shrink-0 bg-[#F0A030] text-[#222222]">
                        Required
                      </span>
                    )}
                  </button>)}

                  <button
                    onClick={() => {
                      setActiveTab('profile');
                      setIsMobileSidebarOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer text-left ${
                      activeTab === 'profile'
                        ? 'bg-white text-[#3D1152] font-bold shadow-sm'
                        : 'text-white/95 hover:text-white hover:bg-[#1B2A4A]/70'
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
                        ? 'bg-white text-[#3D1152] font-bold shadow-sm'
                        : 'text-white/95 hover:text-white hover:bg-[#1B2A4A]/70'
                    }`}
                  >
                    <SettingsIcon className="w-4 h-4 shrink-0" />
                    <span className="truncate">Settings & Password</span>
                  </button>
                </nav>
              </div>

              {/* Hardware MAC & Expiry Card in Drawer */}
              <div className="p-3.5 bg-[#1B2A4A] rounded-xl border border-white/20 text-xs space-y-2">
                <div className="flex items-center justify-between text-[11px] text-white/90">
                  <span>Active Subscription</span>
                  <span className="font-bold text-[#F0A030]">
                    {session.daysLeft > 0 ? `${session.daysLeft}d left` : 'No plan'}
                  </span>
                </div>
                <p className="font-semibold text-white truncate text-xs">{session.planName}</p>
                <div className="pt-1 border-t border-white/20 text-[10px]">
                  <span className="font-mono text-white/90 truncate block">
                    {session.macAddress ? `MAC: ${session.macAddress}` : 'Web dashboard session'}
                  </span>
                </div>
              </div>
            </div>

            {/* Bottom Sign Out Button in Drawer */}
            <div className="pt-4 mt-6 border-t border-white/20">
              <button
                onClick={() => {
                  setIsMobileSidebarOpen(false);
                  onLogout();
                }}
                className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 text-xs font-bold text-[#3D1152] bg-white hover:bg-[#F2F2F2] rounded-xl transition-all cursor-pointer shadow-xs"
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
      <aside className="hidden md:flex md:w-64 bg-[#3D1152] text-white flex-col justify-between shrink-0 border-r border-[#2C0B3C] p-5 sm:p-6 transition-all">
        <div className="space-y-6">
          {/* Brand Logo Header */}
          <div className="flex items-center gap-2.5 pb-4 border-b border-white/20">
            <BrandLogo className="w-8 h-8 shadow-xs shrink-0" />
            <span className="font-display font-extrabold text-base tracking-tight text-white">
              MAPOLY<span className="text-[#F0A030]">WiFi</span>
            </span>
          </div>

          {/* User profile snippet at top of sidebar */}
          <div className="flex items-center gap-3 pb-5 border-b border-white/20">
            <div className="w-10 h-10 rounded-xl bg-white text-[#3D1152] flex items-center justify-center font-extrabold text-base shrink-0">
              {(session.email || 'M').charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-white truncate">{session.email}</h3>
              <p className="text-[11px] font-mono text-white/85 truncate">{session.matricNo}</p>
              <span className="inline-block px-1.5 py-0.5 rounded bg-[#F0A030] text-[#222222] font-bold uppercase text-[9px] tracking-wider mt-0.5">
                {session.userType || 'student'}
              </span>
            </div>
          </div>

          {/* Navigation Menu in Sidebar */}
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-white/85 mb-2 px-2">
              Menu
            </p>
            <nav className="space-y-1.5">
              <button
                onClick={() => setActiveTab('overview')}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer text-left ${
                  activeTab === 'overview'
                    ? 'bg-white text-[#3D1152] font-bold shadow-sm'
                    : 'text-white/95 hover:text-white hover:bg-[#1B2A4A]/70'
                }`}
              >
                <Radio className="w-4 h-4 shrink-0" />
                <span className="truncate">Active Device & Plan</span>
              </button>

              <button
                onClick={() => setActiveTab('manage-devices')}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer text-left ${
                  activeTab === 'manage-devices'
                    ? 'bg-white text-[#3D1152] font-bold shadow-sm'
                    : 'text-white/95 hover:text-white hover:bg-[#1B2A4A]/70'
                }`}
              >
                <Laptop className="w-4 h-4 shrink-0" />
                <span className="truncate">Manage Devices</span>
                <span className={`ml-auto px-1.5 py-0.5 rounded font-mono text-[10px] font-bold ${
                  activeTab === 'manage-devices'
                    ? 'bg-[#3D1152] text-white'
                    : 'bg-[#1B2A4A] text-white border border-white/20'
                }`}>
                  {session.linkedDevices?.length ?? 0}
                </span>
              </button>

              <button
                onClick={() => setActiveTab('device-priority')}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer text-left ${
                  activeTab === 'device-priority'
                    ? 'bg-white text-[#3D1152] font-bold shadow-sm'
                    : 'text-white/95 hover:text-white hover:bg-[#1B2A4A]/70'
                }`}
              >
                <ArrowUpDown className="w-4 h-4 shrink-0" />
                <span className="truncate">Device Priority</span>
              </button>

              {canBuyPlans && (<button
                onClick={() => setActiveTab('buy-plan')}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer text-left ${
                  activeTab === 'buy-plan'
                    ? 'bg-white text-[#3D1152] font-bold shadow-sm'
                    : 'text-white/95 hover:text-white hover:bg-[#1B2A4A]/70'
                }`}
              >
                <ShoppingCart className="w-4 h-4 shrink-0" />
                <span className="truncate">Buy Internet Plan</span>
                {canBuyPlans && (!session.daysLeft || session.daysLeft === 0) && (
                  <span className="ml-auto px-1.5 py-0.5 rounded font-extrabold text-[9px] uppercase bg-[#F0A030] text-[#222222]">
                    Required
                  </span>
                )}
              </button>)}

              <button
                onClick={() => setActiveTab('profile')}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer text-left ${
                  activeTab === 'profile'
                    ? 'bg-white text-[#3D1152] font-bold shadow-sm'
                    : 'text-white/95 hover:text-white hover:bg-[#1B2A4A]/70'
                }`}
              >
                <User className="w-4 h-4 shrink-0" />
                <span className="truncate">Profile Page</span>
              </button>

              <button
                onClick={() => setActiveTab('settings')}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer text-left ${
                  activeTab === 'settings'
                    ? 'bg-white text-[#3D1152] font-bold shadow-sm'
                    : 'text-white/95 hover:text-white hover:bg-[#1B2A4A]/70'
                }`}
              >
                <SettingsIcon className="w-4 h-4 shrink-0" />
                <span className="truncate">Settings & Password</span>
              </button>
            </nav>
          </div>

          {/* Compact Hardware MAC & Expiry status in sidebar */}
          <div className="p-3.5 bg-[#1B2A4A] rounded-xl border border-white/20 text-xs space-y-2">
            <div className="flex items-center justify-between text-[11px] text-white/90">
              <span>Active Plan</span>
              <span className="font-bold text-[#F0A030]">
                {session.daysLeft > 0 ? `${session.daysLeft}d left` : 'No plan'}
              </span>
            </div>
            <p className="font-semibold text-white truncate text-xs">{session.planName}</p>
            <div className="pt-1 border-t border-white/20 text-[10px]">
              <span className="font-mono text-white/90 truncate block">
                {session.macAddress ? `MAC: ${session.macAddress}` : 'Web dashboard session'}
              </span>
            </div>
          </div>
        </div>

        {/* Bottom of Sidebar - Sign Out Button */}
        <div className="pt-4 mt-6 border-t border-white/20">
          <button
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 text-xs font-bold text-[#3D1152] bg-white hover:bg-[#F2F2F2] rounded-xl transition-all cursor-pointer shadow-xs"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* ========================================================================= */}
      {/* MAIN CONTENT AREA */}
      {/* ========================================================================= */}
      <div className="flex-1 p-4 sm:p-6 md:p-8 pb-24 md:pb-8 bg-[#F2F2F2]/60 flex flex-col min-w-0">
        {/* Top Header of Content Area */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 sm:pb-5 mb-5 sm:mb-6 border-b border-[#D4D4D4] gap-2 sm:gap-4">
          <div>
            <h2 className="text-lg sm:text-xl md:text-2xl font-bold font-display text-[#1B2A4A]">
              {activeTab === 'overview' && 'Active Device & Plan'}
              {activeTab === 'manage-devices' && 'Manage Connected Devices'}
              {activeTab === 'device-priority' && 'Device Priority Order'}
              {activeTab === 'buy-plan' && 'Buy Internet Plan'}
              {activeTab === 'profile' && 'Student Profile'}
              {activeTab === 'settings' && 'Account Settings & Password'}
            </h2>
            <p className="text-xs text-[#555555] mt-0.5">
              {activeTab === 'overview' && 'Manage your active device, points balance, current plan, and automatic subscription renewal.'}
              {activeTab === 'manage-devices' && 'See all devices linked to this account, check their current plan, and update plans or toggle auto-renewal.'}
              {activeTab === 'device-priority' && 'Order your devices so multi-device or open account plans connect to your preferred devices first.'}
              {activeTab === 'buy-plan' && 'Choose an unlimited internet pass — pay with Paystack or redeem points.'}
              {activeTab === 'profile' && 'View and manage your registered student identity credentials.'}
              {activeTab === 'settings' && 'Update your WiFi portal password and security preferences.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {session.macAddress ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-[#1B2A4A] bg-white px-2.5 py-1 rounded-lg border border-[#D4D4D4] break-all">
                <span className="w-2 h-2 rounded-full bg-[#F0A030] animate-pulse shrink-0"></span>
                <span>MAC: {session.macAddress}</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#555555] bg-white px-2.5 py-1 rounded-lg border border-[#D4D4D4]">
                Dashboard session
              </span>
            )}
            {session.ipAddress && (
              <span className="text-xs font-mono font-bold text-[#222222] bg-white px-2.5 py-1 rounded-lg border border-[#D4D4D4]">
                IP: {session.ipAddress}
              </span>
            )}
          </div>
        </div>
        {/* ========================================================================= */}
        {/* TAB 1: OVERVIEW - ACTIVE DEVICE, CURRENT PLAN, MAC BINDING & DAYS LEFT */}
        {/* ========================================================================= */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* Top Grid: Days Left & Auto-Renew Feature Banner */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Card 1: Days Left for Current Plan to Expire */}
              <div className="p-5 bg-[#3D1152] text-white rounded-2xl shadow-md border border-[#2C0B3C] flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between text-xs text-white/90 mb-1">
                    <span className="flex items-center gap-1.5 uppercase tracking-wider font-semibold text-white">
                      <Clock className="w-4 h-4 text-[#F0A030]" />
                      Plan Expiry Countdown
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono ${
                      session.daysLeft > 0 ? 'bg-[#1B2A4A] text-white border border-white/20' : 'bg-[#F0A030] text-[#222222] font-bold'
                    }`}>
                      {session.daysLeft > 0 ? 'Active' : 'Expired / Inactive'}
                    </span>
                  </div>

                  <div className="my-3">
                    <div className="text-3xl sm:text-4xl font-extrabold font-display text-white tracking-tight">
                      {session.daysLeft > 0 ? `${session.daysLeft} Days Left` : '0 Days Left'}
                    </div>
                    <p className="text-xs text-white/90 mt-1 font-mono">
                      {session.daysLeft > 0
                        ? `Expires: ${session.expiryDateFormatted}`
                        : 'No active plan. Please purchase a plan to connect.'}
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-white/20 flex items-center justify-between text-xs gap-2">
                  <div className="min-w-0">
                    <span className="text-white/80 block text-[10px]">Current Plan:</span>
                    <span className="font-bold text-white font-mono truncate block">{session.planName}</span>
                  </div>
                  {canBuyPlans && (<button
                    onClick={() => setActiveTab('buy-plan')}
                    className="px-3.5 py-1.5 bg-[#F0A030] hover:bg-white active:scale-[0.98] text-[#222222] hover:text-[#3D1152] font-bold text-xs rounded-lg transition-all cursor-pointer whitespace-nowrap shrink-0 shadow-xs"
                  >
                    {session.daysLeft > 0 ? 'Change / Upgrade' : 'Buy Plan'}
                  </button>)}
                </div>
              </div>

              {/* Card 2: Auto-Renew Control Button (Explicitly Requested) */}
              <div className="p-5 bg-white border border-[#D4D4D4] rounded-2xl flex flex-col justify-between shadow-xs">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#1B2A4A] flex items-center gap-1.5">
                      <RefreshCw className="w-3.5 h-3.5 text-[#3D1152]" />
                      Subscription Renewal
                    </span>
                    <span
                      className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                        autoRenew
                          ? 'bg-[#3D1152] text-white'
                          : 'bg-[#F2F2F2] text-[#1B2A4A] border border-[#D4D4D4]'
                      }`}
                    >
                      {autoRenew ? 'Auto-Renew ON' : 'Auto-Renew OFF'}
                    </span>
                  </div>

                  <h4 className="text-base font-bold text-[#1B2A4A]">
                    Automatic Device Plan Renewal
                  </h4>
                  <p className="text-xs text-[#222222] mt-1 leading-relaxed">
                    {autoRenew
                      ? 'Your internet pass will automatically renew before expiration using your registered payment method or student voucher.'
                      : 'Auto-renewal is paused. You will manually renew your subscription when your current days expire.'}
                  </p>
                </div>

                <div className="pt-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                  <button
                    onClick={handleToggleAutoRenew}
                    className="flex items-center justify-center gap-2 px-4 py-2 bg-white hover:bg-[#F2F2F2] text-[#1B2A4A] text-xs font-bold rounded-xl border border-[#CCCCCC] shadow-xs transition-all cursor-pointer"
                  >
                    {autoRenew ? (
                      <>
                        <ToggleRight className="w-5 h-5 text-[#3D1152]" />
                        <span>Disable Auto-Renew</span>
                      </>
                    ) : (
                      <>
                        <ToggleLeft className="w-5 h-5 text-[#777777]" />
                        <span>Enable Auto-Renew</span>
                      </>
                    )}
                  </button>

                  {canBuyPlans && (
                    <button
                      onClick={handleQuickRenewNow}
                      className="px-3.5 py-2 bg-[#F0A030] hover:bg-[#3D1152] active:scale-[0.98] text-[#222222] hover:text-white text-xs font-bold rounded-xl shadow-xs transition-all cursor-pointer whitespace-nowrap text-center"
                    >
                      Renew / Buy Plan
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Points Balance Card */}
            <div className="p-4 sm:p-5 bg-white border border-[#D4D4D4] rounded-2xl shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-xl bg-[#3D1152] text-white flex items-center justify-center shrink-0 shadow-xs">
                  <Coins className="w-5 h-5 text-[#F0A030]" />
                </div>
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#1B2A4A] block">
                    Rewards & Points Wallet
                  </span>
                  <div className="text-base sm:text-lg font-extrabold font-display text-[#1B2A4A]">
                    Your points: {(session.points ?? 0).toLocaleString()} (1 point = ₦1)
                  </div>
                  <p className="text-xs text-[#555555]">
                    Cash value: <strong className="text-[#222222]">₦{(session.points ?? 0).toLocaleString()}</strong> · Earn points on cash plan purchases and redeem them on eligible plans.
                  </p>
                </div>
              </div>
              {canBuyPlans && (
                <button
                  type="button"
                  onClick={() => setActiveTab('buy-plan')}
                  className="px-4 py-2 bg-[#1B2A4A] hover:bg-[#3D1152] text-white text-xs font-bold rounded-xl transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto"
                >
                  Use Points on Plans
                </button>
              )}
            </div>

            {/* Open Plan Slots Block (only shown when open_slots > 0) */}
            {(session.openSlots ?? 0) > 0 && (
              <div className="border border-[#3D1152]/30 rounded-2xl p-4 sm:p-5 bg-white text-[#222222] space-y-3 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Zap className="w-4 h-4 text-[#F0A030] shrink-0" />
                    <h4 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-[#1B2A4A]">
                      Open plan slots
                    </h4>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#3D1152] text-white text-[11px] font-bold">
                    {session.openSlots} open {session.openSlots === 1 ? 'slot' : 'slots'}
                  </span>
                </div>

                {(() => {
                  const activeCredits = (session.planCredits || []).filter(
                    (credit) => credit.slotsLeft > 0
                  );
                  if (activeCredits.length === 0) return null;
                  return (
                    <div className="space-y-2">
                      {activeCredits.map((credit) => (
                        <div
                          key={credit.id}
                          className="p-3 bg-[#F2F2F2]/70 border border-[#D4D4D4] rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <p className="text-xs sm:text-sm font-bold text-[#1B2A4A] truncate">
                              {credit.planTitle}
                            </p>
                            <p className="text-[11px] text-[#555555]">
                              {credit.expiresAt
                                ? `Expires: ${formatPaymentDate(credit.expiresAt)}`
                                : 'No expiry'}
                            </p>
                          </div>
                          <span className="px-2.5 py-1 rounded-lg bg-[#F0A030]/25 border border-[#F0A030]/50 text-[#1B2A4A] text-xs font-bold self-start sm:self-auto shrink-0">
                            {credit.slotsLeft} {credit.slotsLeft === 1 ? 'slot' : 'slots'} left
                          </span>
                        </div>
                      ))}
                    </div>
                  );
                })()}
              </div>
            )}

            {/* Linked Devices List */}
            <div className="border border-[#D4D4D4] rounded-2xl p-4 sm:p-5 bg-white text-[#222222]">
              <div className="flex items-center justify-between gap-2 mb-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#1B2A4A]">
                  Registered Devices on This Account ({session.linkedDevices.length})
                </h4>
                <button
                  type="button"
                  onClick={() => setActiveTab('manage-devices')}
                  className="text-xs font-bold text-[#3D1152] hover:underline cursor-pointer shrink-0"
                >
                  Manage
                </button>
              </div>

              {session.linkedDevices.length === 0 ? (
                <div className="p-4 bg-[#F2F2F2]/70 border border-[#D4D4D4] rounded-xl text-xs text-[#555555]">
                  No devices connected yet. Sign in on a device on MAPOLY WiFi to connect it.
                </div>
              ) : (
                <div className="space-y-2">
                  {session.linkedDevices.map((device) => (
                    <div
                      key={device.id}
                      className="p-3 bg-[#F2F2F2] border border-[#D4D4D4] rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {device.deviceType === 'laptop' ? (
                          <Laptop className="w-5 h-5 text-[#1B2A4A] shrink-0" />
                        ) : device.deviceType === 'tablet' ? (
                          <Tablet className="w-5 h-5 text-[#1B2A4A] shrink-0" />
                        ) : (
                          <Smartphone className="w-5 h-5 text-[#3D1152] shrink-0" />
                        )}
                        <div className="min-w-0">
                          <span className="text-xs font-bold text-[#222222] block truncate">
                            {device.name}
                            {device.isCurrentDevice ? ' (Current Device)' : ''}
                          </span>
                          <span className="text-[11px] font-mono text-[#555555] break-all block">
                            MAC: {device.macAddress}
                            {device.ipAddress && device.ipAddress !== '—' ? ` · IP: ${device.ipAddress}` : ''}
                          </span>
                        </div>
                      </div>
                      <span
                        className={`text-[11px] font-bold px-2.5 py-0.5 rounded border self-start sm:self-auto shrink-0 ${
                          device.isCurrentDevice
                            ? 'bg-[#3D1152] text-white border-[#3D1152]'
                            : 'text-[#1B2A4A] bg-white border-[#CCCCCC]'
                        }`}
                      >
                        {device.isCurrentDevice
                          ? 'Active Session'
                          : device.status === 'active'
                            ? 'Active'
                            : 'Registered'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Payment History Card */}
            <div className="border border-[#D4D4D4] rounded-2xl p-4 sm:p-5 bg-white text-[#222222] space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-[#3D1152]" />
                  <h4 className="text-sm font-bold text-[#1B2A4A]">Payment history</h4>
                </div>
                <button
                  type="button"
                  onClick={fetchPaymentHistory}
                  disabled={isLoadingPayments}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#3D1152] hover:text-[#1B2A4A] cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isLoadingPayments ? 'animate-spin' : ''}`} />
                  Refresh
                </button>
              </div>

              {paymentsError && (
                <div className="p-3 bg-[#F2F2F2] border-2 border-[#1B2A4A] rounded-xl text-xs text-[#222222] flex items-center gap-2 font-semibold">
                  <AlertCircle className="w-4 h-4 text-[#1B2A4A] shrink-0" />
                  <span>{paymentsError}</span>
                </div>
              )}

              {isLoadingPayments ? (
                <div className="space-y-2.5 animate-pulse">
                  <div className="h-12 bg-[#F2F2F2] rounded-xl" />
                  <div className="h-12 bg-[#F2F2F2] rounded-xl" />
                </div>
              ) : paymentHistory.length === 0 ? (
                <div className="py-6 text-center text-xs text-[#555555] bg-[#F2F2F2]/60 rounded-xl border border-[#E5E5E5]">
                  No payments yet.
                </div>
              ) : (
                <>
                  {/* Phone Layout (no horizontal scroll) */}
                  <div className="sm:hidden space-y-2.5">
                    {paymentHistory.map((p) => {
                      const st = p.status.toLowerCase();
                      const statusStyle =
                        st === 'success'
                          ? 'bg-emerald-100 text-emerald-800'
                          : st === 'failed'
                            ? 'bg-red-100 text-red-800'
                            : 'bg-amber-100 text-amber-800';
                      return (
                        <div
                          key={p.reference}
                          className="p-3.5 bg-[#F2F2F2]/70 border border-[#D4D4D4] rounded-xl space-y-2 text-xs"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="font-bold text-[#1B2A4A] truncate">{p.plan_title}</p>
                              <p className="text-[11px] text-[#555555]">
                                {formatPaymentDate(p.paid_at || p.created_at)}
                              </p>
                            </div>
                            <span className="font-mono tabular-nums font-extrabold text-sm text-[#1B2A4A] shrink-0">
                              ₦{p.amount_naira.toLocaleString()}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#E0E0E0]">
                            <span className="text-[11px] font-medium text-[#222222]">
                              {formatPaymentMethod(p.method)}
                            </span>
                            <div className="flex items-center gap-1.5">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold capitalize ${statusStyle}`}
                              >
                                {st}
                              </span>
                              {p.refunded_at && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#3D1152] text-white">
                                  Refunded
                                </span>
                              )}
                            </div>
                          </div>
                          <p className="text-[10px] font-mono text-[#555555] truncate">
                            Ref: {p.reference}
                          </p>
                        </div>
                      );
                    })}
                  </div>

                  {/* Tablet / Desktop Table */}
                  <div className="hidden sm:block w-full overflow-x-auto border border-[#E5E5E5] rounded-xl">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-[#F2F2F2] border-b border-[#D4D4D4] text-[#1B2A4A] font-bold">
                          <th className="py-2.5 px-3">Date</th>
                          <th className="py-2.5 px-3">Plan</th>
                          <th className="py-2.5 px-3">Method</th>
                          <th className="py-2.5 px-3">Reference</th>
                          <th className="py-2.5 px-3 text-right">Amount</th>
                          <th className="py-2.5 px-3">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E5E5E5]">
                        {paymentHistory.map((p) => {
                          const st = p.status.toLowerCase();
                          const statusStyle =
                            st === 'success'
                              ? 'bg-emerald-100 text-emerald-800'
                              : st === 'failed'
                                ? 'bg-red-100 text-red-800'
                                : 'bg-amber-100 text-amber-800';
                          return (
                            <tr key={p.reference}>
                              <td className="py-2.5 px-3 text-[#555555] whitespace-nowrap">
                                {formatPaymentDate(p.paid_at || p.created_at)}
                              </td>
                              <td className="py-2.5 px-3 font-semibold text-[#1B2A4A]">
                                {p.plan_title}
                              </td>
                              <td className="py-2.5 px-3 text-[#222222] whitespace-nowrap">
                                {formatPaymentMethod(p.method)}
                              </td>
                              <td className="py-2.5 px-3 font-mono text-[11px] text-[#555555]">
                                {p.reference}
                              </td>
                              <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-[#1B2A4A] whitespace-nowrap">
                                ₦{p.amount_naira.toLocaleString()}
                              </td>
                              <td className="py-2.5 px-3 whitespace-nowrap">
                                <div className="inline-flex items-center gap-1.5">
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold capitalize ${statusStyle}`}
                                  >
                                    {st}
                                  </span>
                                  {p.refunded_at && (
                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#3D1152] text-white">
                                      Refunded
                                    </span>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 2: MANAGE DEVICES - VIEW ALL DEVICES, PLANS, AND TOGGLE AUTO-RENEW */}
        {/* ========================================================================= */}
        {activeTab === 'manage-devices' && (
          <div className="space-y-6">
            {/* Account Devices Overview Banner */}
            <div className="p-5 bg-[#3D1152] text-white rounded-2xl shadow-md border border-[#2C0B3C] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="px-2 py-0.5 rounded-full bg-[#1B2A4A] text-white font-mono text-[10px] font-bold uppercase tracking-wider border border-[#F0A030]/60">
                    {session.linkedDevices?.length ?? 0} Linked
                  </span>
                  <span className="text-xs text-white/90">· {session.userType || 'student'} Account</span>
                </div>
                <h3 className="text-lg font-bold text-white">Active Device Management</h3>
                <p className="text-xs text-white/90 max-w-xl mt-0.5">
                  View all devices linked to this account, check their current duration plans, toggle individual auto-renewals, or assign new plans.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => setActiveTab('device-priority')}
                  className="px-3.5 py-2.5 bg-[#1B2A4A] hover:bg-white text-white hover:text-[#3D1152] border border-white/25 font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <ArrowUpDown className="w-4 h-4 text-[#F0A030]" />
                  <span>Device Priority</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsAddingDevice(!isAddingDevice)}
                  className="px-4 py-2.5 bg-[#F0A030] hover:bg-white active:scale-[0.98] text-[#222222] hover:text-[#3D1152] font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  <span>{isAddingDevice ? 'Cancel Adding' : 'Add Device'}</span>
                </button>
              </div>
            </div>

            {/* Inline Add Device Form Modal/Card */}
            {isAddingDevice && (
              <form onSubmit={handleAddNewDevice} className="p-5 bg-[#F2F2F2] border border-[#D4D4D4] rounded-2xl space-y-4 animate-in fade-in duration-150 text-[#222222]">
                <div className="flex items-center justify-between pb-2 border-b border-[#D4D4D4]">
                  <div className="flex items-center gap-2">
                    <Plus className="w-4 h-4 text-[#3D1152]" />
                    <h4 className="text-sm font-bold text-[#1B2A4A]">Add New Device to Account</h4>
                  </div>
                  <span className="text-[11px] bg-[#F0A030] text-[#222222] px-2 py-0.5 rounded-full font-bold">
                    Device #{(session.linkedDevices?.length ?? 0) + 1}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#1B2A4A] mb-1">
                      Device Name
                    </label>
                    <input
                      type="text"
                      required
                      value={newDeviceName}
                      onChange={(e) => setNewDeviceName(e.target.value)}
                      placeholder="e.g. HP Pavilion Laptop"
                      className="w-full px-3 py-2 bg-white border border-[#CCCCCC] rounded-lg text-xs text-[#222222] placeholder:text-[#777777] focus:outline-none focus:ring-2 focus:ring-[#3D1152] focus:border-[#3D1152]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#1B2A4A] mb-1">
                      Device Type
                    </label>
                    <select
                      value={newDeviceType}
                      onChange={(e) => setNewDeviceType(e.target.value as any)}
                      className="w-full px-3 py-2 bg-white border border-[#CCCCCC] rounded-lg text-xs text-[#222222] focus:outline-none focus:ring-2 focus:ring-[#3D1152] focus:border-[#3D1152] cursor-pointer"
                    >
                      <option value="laptop">Laptop / PC</option>
                      <option value="phone">Smartphone</option>
                      <option value="tablet">Tablet / iPad</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#1B2A4A] mb-1">
                      Hardware MAC Address
                    </label>
                    <input
                      type="text"
                      required
                      value={newDeviceMac}
                      onChange={(e) => setNewDeviceMac(e.target.value)}
                      placeholder="e.g. 58:91:CF:7B:33:0A"
                      className="w-full px-3 py-2 bg-white border border-[#CCCCCC] rounded-lg text-xs font-mono uppercase text-[#222222] placeholder:text-[#777777] focus:outline-none focus:ring-2 focus:ring-[#3D1152] focus:border-[#3D1152]"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setIsAddingDevice(false)}
                    className="px-3.5 py-2 text-xs font-bold text-[#1B2A4A] bg-white hover:bg-[#F2F2F2] border border-[#CCCCCC] rounded-lg cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmittingDevice}
                    className="px-4 py-2 text-xs font-bold text-[#222222] hover:text-white bg-[#F0A030] hover:bg-[#3D1152] rounded-lg shadow-xs cursor-pointer flex items-center gap-1.5 disabled:opacity-50 transition-colors"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>{isSubmittingDevice ? 'Authorizing...' : 'Confirm & Authorize Device'}</span>
                  </button>
                </div>
              </form>
            )}

            {/* List of Connected Devices */}
            <div className="space-y-4">
              {(!session.linkedDevices || session.linkedDevices.length === 0) ? (
                <div className="p-6 bg-white rounded-2xl border border-[#D4D4D4] text-center space-y-2">
                  <Smartphone className="w-8 h-8 text-[#3D1152] mx-auto" />
                  <h4 className="text-sm font-bold text-[#1B2A4A]">No devices connected yet</h4>
                  <p className="text-xs text-[#555555] max-w-md mx-auto">
                    Sign in from a device while connected to MAPOLY WiFi to register it, or add a device MAC address manually above.
                  </p>
                </div>
              ) : (
                session.linkedDevices.map((device) => {
                  const isCurrent =
                    Boolean(session.macAddress) &&
                    (device.isCurrentDevice ||
                      device.macAddress.toUpperCase() === session.macAddress.toUpperCase());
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
                        ? 'border-[#3D1152] ring-2 ring-[#3D1152]/15'
                        : 'border-[#D4D4D4] hover:border-[#1B2A4A]/50'
                    }`}
                  >
                    {/* Top Row: Device Identity & Status */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E2E2E2]">
                      <div className="flex items-center gap-3">
                        <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                          isCurrent
                            ? 'bg-[#3D1152] text-white shadow-sm shadow-[#3D1152]/20'
                            : 'bg-[#F2F2F2] text-[#1B2A4A] border border-[#D4D4D4]'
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
                                className="px-2.5 py-1 text-sm font-bold border border-[#CCCCCC] rounded-lg text-[#222222] focus:outline-none focus:ring-1 focus:ring-[#3D1152]"
                              />
                              <button
                                type="button"
                                onClick={() => handleSaveRename(device)}
                                className="p-1 bg-[#3D1152] text-white rounded hover:bg-[#1B2A4A] cursor-pointer"
                                title="Save name"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2">
                              <h4 className="text-base font-bold text-[#1B2A4A]">{device.name}</h4>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingDeviceId(device.id);
                                  setEditingDeviceName(device.name);
                                }}
                                className="text-[#777777] hover:text-[#3D1152] p-0.5 cursor-pointer"
                                title="Rename device"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}

                          <div className="flex flex-wrap items-center gap-2 mt-0.5 text-xs">
                            <span className="font-mono text-[#555555]">
                              MAC: <strong className="text-[#222222]">{device.macAddress}</strong>
                            </span>
                            <span className="text-[#999999]">·</span>
                            <span className="font-mono text-[#555555]">IP: {device.ipAddress}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 self-start sm:self-auto">
                        {isCurrent && (
                          <span className="px-2.5 py-1 rounded-full bg-[#F2F2F2] text-[#3D1152] border border-[#3D1152]/30 text-[11px] font-bold flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#3D1152] animate-pulse"></span>
                            Current Device
                          </span>
                        )}
                        <span className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                          effectiveDays > 0 ? 'bg-[#F0A030] text-[#222222] font-bold' : 'bg-[#F2F2F2] text-[#222222] border border-[#CCCCCC]'
                        }`}>
                          {effectiveDays > 0 ? 'Online & Authenticated' : 'Idle / Inactive'}
                        </span>
                      </div>
                    </div>

                    {/* Middle Row: Current Plan & Days Left Details */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 my-4 p-4 bg-[#F2F2F2] rounded-xl border border-[#D4D4D4] text-xs">
                      <div>
                        <span className="text-[#1B2A4A] uppercase tracking-wider text-[10px] block font-bold">
                          Current Plan
                        </span>
                        <span className="font-bold text-[#222222] text-sm block mt-0.5 truncate">
                          {effectivePlan}
                        </span>
                        <span className="text-[11px] text-[#555555] font-semibold">
                          Unlimited High-Speed Internet
                        </span>
                      </div>

                      <div>
                        <span className="text-[#1B2A4A] uppercase tracking-wider text-[10px] block font-bold">
                          Duration Remaining
                        </span>
                        <span className="font-display font-extrabold text-base block mt-0.5 text-[#222222]">
                          {effectiveDays > 0 ? `${effectiveDays} Days Left` : '0 Days (Expired)'}
                        </span>
                        <span className="text-[11px] text-[#555555] truncate block">
                          {effectiveDays > 0 ? `Expires: ${effectiveExpiry}` : 'No active pass'}
                        </span>
                      </div>

                      <div>
                        <span className="text-[#1B2A4A] uppercase tracking-wider text-[10px] block font-bold">
                          Auto-Renew Status
                        </span>
                        <div className="flex items-center gap-1.5 mt-1">
                          <span className={`font-bold text-xs ${effectiveAutoRenew ? 'text-[#3D1152]' : 'text-[#222222]'}`}>
                            {effectiveAutoRenew ? 'Auto-Renew ON' : 'Auto-Renew OFF'}
                          </span>
                        </div>
                        <span className="text-[10px] text-[#555555] block mt-0.5">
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
                            handleToggleDeviceAutoRenew(device);
                          }
                        }}
                        className="flex items-center gap-2 px-3.5 py-2 bg-white hover:bg-[#F2F2F2] text-[#1B2A4A] text-xs font-bold rounded-xl border border-[#CCCCCC] shadow-2xs transition-all cursor-pointer"
                        title="Toggle automatic renewal for this device"
                      >
                        {effectiveAutoRenew ? (
                          <>
                            <ToggleRight className="w-5 h-5 text-[#3D1152]" />
                            <span>Auto-Renew: Enabled</span>
                          </>
                        ) : (
                          <>
                            <ToggleLeft className="w-5 h-5 text-[#777777]" />
                            <span>Auto-Renew: Disabled</span>
                          </>
                        )}
                      </button>

                      {/* Right: Actions Group */}
                      <div className="flex items-center gap-2">
                        {/* Update / Change Plan for this Device */}
                        {canBuyPlans && (
                          <button
                            type="button"
                            onClick={() => handleStartDevicePlanUpdate(device)}
                            className="px-4 py-2 bg-[#F0A030] hover:bg-[#3D1152] active:scale-[0.98] text-[#222222] hover:text-white text-xs font-bold rounded-xl shadow-xs transition-all cursor-pointer flex items-center gap-1.5"
                          >
                            <CreditCard className="w-3.5 h-3.5" />
                            <span>{effectiveDays > 0 ? 'Update Plan' : 'Subscribe Plan'}</span>
                          </button>
                        )}

                        {/* Remove Device button */}
                        <button
                          type="button"
                          onClick={() => handleRequestRemoveDevice(device)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 text-[#1B2A4A] hover:text-[#3D1152] bg-[#F2F2F2] hover:bg-[#E5E5E5] rounded-xl text-xs font-bold transition-colors cursor-pointer"
                          title="Remove this device"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Remove</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
              )}
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 2B: DEVICE PRIORITY - ORDER DEVICES FOR AUTOMATIC PLAN LINKING */}
        {/* ========================================================================= */}
        {activeTab === 'device-priority' && (() => {
          const accountDevices = (session.linkedDevices || []).filter(
            (d): d is LinkedDevice & { backendId: number } => typeof d.backendId === 'number'
          );
          const deviceById = new Map(accountDevices.map((d) => [d.backendId, d]));
          const prioritizedDevices = priorityOrderIds
            .map((id) => deviceById.get(id))
            .filter((d): d is LinkedDevice & { backendId: number } => Boolean(d));
          const unprioritizedDevices = accountDevices.filter(
            (d) => !priorityOrderIds.includes(d.backendId)
          );

          return (
            <div className="space-y-5">
              <div className="p-5 bg-[#3D1152] text-white rounded-2xl shadow-md border border-[#2C0B3C] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="px-2 py-0.5 rounded-full bg-[#1B2A4A] text-white font-mono text-[10px] font-bold uppercase tracking-wider border border-[#F0A030]/60">
                      Priority Order
                    </span>
                    <span className="text-xs text-white/90">
                      · {prioritizedDevices.length} Prioritized
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-white">Order Your Devices</h3>
                  <p className="text-xs text-white/90 max-w-xl mt-0.5">
                    The first device gets priority 1, the second gets priority 2, and so on. Devices left out are cleared and come last.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveTab('manage-devices')}
                  className="px-3.5 py-2 bg-[#1B2A4A] hover:bg-white text-white hover:text-[#3D1152] border border-white/25 font-bold text-xs rounded-xl transition-all cursor-pointer whitespace-nowrap self-start sm:self-auto"
                >
                  Back to Devices
                </button>
              </div>

              {priorityError && (
                <div className="p-3.5 bg-white border-2 border-[#F4364A] rounded-xl text-xs text-[#222222] flex items-start gap-2.5 font-semibold">
                  <AlertCircle className="w-4 h-4 text-[#F4364A] shrink-0 mt-0.5" />
                  <span>{priorityError}</span>
                </div>
              )}

              {prioritySuccess && (
                <div className="p-3.5 bg-white border border-[#3D1152] rounded-xl text-xs text-[#222222] flex items-start gap-2.5 font-semibold">
                  <CheckCircle2 className="w-4 h-4 text-[#3D1152] shrink-0 mt-0.5" />
                  <span>{prioritySuccess}</span>
                </div>
              )}

              {accountDevices.length === 0 ? (
                <div className="p-6 bg-white rounded-2xl border border-[#D4D4D4] text-center space-y-2">
                  <ArrowUpDown className="w-8 h-8 text-[#3D1152] mx-auto" />
                  <h4 className="text-sm font-bold text-[#1B2A4A]">No devices to order yet</h4>
                  <p className="text-xs text-[#555555] max-w-md mx-auto">
                    Sign in on a device on MAPOLY WiFi or add one under Manage Devices before setting device priority.
                  </p>
                </div>
              ) : (
                <>
                  <div className="bg-white border border-[#D4D4D4] rounded-2xl p-4 sm:p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#E5E5E5]">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-[#1B2A4A]">
                        Priority Order ({prioritizedDevices.length})
                      </h4>
                      <span className="text-[11px] text-[#555555]">
                        Position #1 receives plan slots first
                      </span>
                    </div>

                    {prioritizedDevices.length === 0 ? (
                      <div className="p-4 bg-[#F2F2F2] border border-[#D4D4D4] rounded-xl text-xs text-[#555555]">
                        No devices selected in the priority order. Saving now clears priority on all devices.
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {prioritizedDevices.map((device, index) => (
                          <div
                            key={device.backendId}
                            className="p-3.5 bg-[#F2F2F2]/70 border border-[#D4D4D4] rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span className="w-8 h-8 rounded-lg bg-[#3D1152] text-white font-mono font-extrabold text-xs flex items-center justify-center shrink-0">
                                #{index + 1}
                              </span>
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-sm font-bold text-[#1B2A4A] truncate">
                                    {device.name}
                                  </span>
                                  {device.isCurrentDevice && (
                                    <span className="px-2 py-0.5 rounded-full bg-white text-[#3D1152] border border-[#3D1152]/30 text-[10px] font-bold">
                                      Current
                                    </span>
                                  )}
                                  {typeof device.priority === 'number' && (
                                    <span className="px-2 py-0.5 rounded-full bg-[#F0A030]/25 text-[#1B2A4A] text-[10px] font-bold">
                                      Saved: #{device.priority}
                                    </span>
                                  )}
                                </div>
                                <p className="text-[11px] font-mono text-[#555555] break-all">
                                  {device.macAddress}
                                  {device.boundPlan && device.boundPlan !== 'No Active Plan'
                                    ? ` · ${device.boundPlan}`
                                    : ''}
                                </p>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 self-end sm:self-auto shrink-0">
                              <button
                                type="button"
                                disabled={index === 0 || isSavingPriority}
                                onClick={() => handleMovePriority(device.backendId, 'up')}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-white hover:bg-[#3D1152] text-[#1B2A4A] hover:text-white border border-[#CCCCCC] rounded-lg text-xs font-bold transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                                aria-label={`Move ${device.name} up`}
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                                <span>Up</span>
                              </button>
                              <button
                                type="button"
                                disabled={index === prioritizedDevices.length - 1 || isSavingPriority}
                                onClick={() => handleMovePriority(device.backendId, 'down')}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-white hover:bg-[#3D1152] text-[#1B2A4A] hover:text-white border border-[#CCCCCC] rounded-lg text-xs font-bold transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                                aria-label={`Move ${device.name} down`}
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                                <span>Down</span>
                              </button>
                              <button
                                type="button"
                                disabled={isSavingPriority}
                                onClick={() => handleExcludeFromPriority(device.backendId)}
                                className="px-2.5 py-1.5 bg-white hover:bg-[#E5E5E5] text-[#555555] hover:text-[#222222] border border-[#CCCCCC] rounded-lg text-xs font-semibold transition-colors cursor-pointer disabled:opacity-40"
                                title="Clear priority for this device"
                              >
                                Clear
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {unprioritizedDevices.length > 0 && (
                    <div className="bg-white border border-[#D4D4D4] rounded-2xl p-4 sm:p-5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#E5E5E5]">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-[#555555]">
                          Unprioritized Devices ({unprioritizedDevices.length})
                        </h4>
                        <span className="text-[11px] text-[#555555]">
                          Priority cleared (comes last)
                        </span>
                      </div>

                      <div className="space-y-2">
                        {unprioritizedDevices.map((device) => (
                          <div
                            key={device.backendId}
                            className="p-3 bg-[#F2F2F2]/50 border border-[#D4D4D4] rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <span className="text-xs font-bold text-[#1B2A4A] block truncate">
                                {device.name}
                              </span>
                              <span className="text-[11px] font-mono text-[#555555] break-all block">
                                {device.macAddress}
                              </span>
                            </div>
                            <button
                              type="button"
                              disabled={isSavingPriority}
                              onClick={() => handleIncludeInPriority(device.backendId)}
                              className="px-3 py-1.5 bg-[#1B2A4A] hover:bg-[#3D1152] text-white text-xs font-bold rounded-lg transition-colors cursor-pointer self-start sm:self-auto shrink-0 disabled:opacity-50"
                            >
                              Add to priority
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="flex flex-col sm:flex-row sm:items-center justify-end gap-2.5">
                    <button
                      type="button"
                      disabled={isSavingPriority}
                      onClick={() => {
                        setPriorityError(null);
                        setPrioritySuccess(null);
                        setPriorityOrderIds(
                          computeInitialPriorityOrder(session.linkedDevices || [])
                        );
                      }}
                      className="px-4 py-2.5 bg-white hover:bg-[#F2F2F2] text-[#1B2A4A] border border-[#CCCCCC] font-bold text-xs rounded-xl cursor-pointer disabled:opacity-50"
                    >
                      Reset
                    </button>
                    <button
                      type="button"
                      disabled={isSavingPriority}
                      onClick={handleSaveDevicePriority}
                      className="px-5 py-2.5 bg-[#F0A030] hover:bg-[#3D1152] text-[#222222] hover:text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      <Save className="w-4 h-4" />
                      <span>{isSavingPriority ? 'Saving Order...' : 'Save Priority'}</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          );
        })()}

        {/* ========================================================================= */}
        {/* TAB 3: BUY PLAN - AUTOMATICALLY APPLIES TO CURRENT LOGGED-IN DEVICE */}
        {/* ========================================================================= */}
        {activeTab === 'buy-plan' && canBuyPlans && (() => {
          const currentLoginDevice =
            session.linkedDevices.find(
              (d) =>
                d.isCurrentDevice ||
                (Boolean(session.macAddress) &&
                  d.macAddress.toUpperCase() === session.macAddress.toUpperCase())
            ) || null;
          const activeDisplayDevice = selectedTargetDevice || currentLoginDevice;

          return (
          <div className="space-y-6">
            {(activeDisplayDevice || session.macAddress) && (
              <div className="p-4 bg-[#F2F2F2] border border-[#D4D4D4] rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#3D1152] text-white flex items-center justify-center shrink-0">
                    <Smartphone className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-sm font-bold text-[#1B2A4A]">
                      {activeDisplayDevice?.name || session.deviceName || 'Current Device'}
                    </h4>
                    <p className="text-xs text-[#222222] break-all">
                      Purchases apply automatically to this logged-in device:{' '}
                      <span className="font-mono font-extrabold text-[#1B2A4A]">
                        {activeDisplayDevice?.macAddress || session.macAddress}
                      </span>
                    </p>
                  </div>
                </div>
                {session.macAddress && (
                  <button
                    type="button"
                    onClick={() => setShowMacModal(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#1B2A4A] hover:bg-[#3D1152] text-white text-xs font-semibold rounded-lg shadow-xs cursor-pointer self-start sm:self-auto transition-colors shrink-0"
                    title="Inspect how MAC address is captured"
                  >
                    <CheckCircle2 className="w-4 h-4 text-[#F0A030]" />
                    <span>MAC Verified (Inspect)</span>
                  </button>
                )}
              </div>
            )}

            {/* Points Balance Summary Strip */}
            <div className="p-3.5 sm:p-4 bg-white border border-[#D4D4D4] rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-2 shadow-xs">
              <div className="flex items-center gap-2.5 text-xs sm:text-sm font-bold text-[#1B2A4A]">
                <Coins className="w-4 h-4 text-[#3D1152] shrink-0" />
                <span>
                  Your points: {(session.points ?? 0).toLocaleString()} (1 point = ₦1)
                </span>
              </div>
              <span className="text-xs font-semibold text-[#555555]">
                Redeemable value: <strong className="text-[#222222]">₦{(session.points ?? 0).toLocaleString()}</strong>
              </span>
            </div>

            {/* Plans Grid (Strictly synced from GET /api/plans) */}
            {isLoadingPlans ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {[1, 2, 3, 4].map((skeleton) => (
                  <div
                    key={skeleton}
                    className="bg-white rounded-2xl p-6 border border-[#D4D4D4] animate-pulse space-y-4 h-72"
                  >
                    <div className="h-4 bg-[#F2F2F2] rounded w-1/3"></div>
                    <div className="h-6 bg-[#F2F2F2] rounded w-2/3"></div>
                    <div className="h-10 bg-[#F2F2F2] rounded w-1/2"></div>
                    <div className="space-y-2 pt-2">
                      <div className="h-3 bg-[#F2F2F2] rounded w-full"></div>
                      <div className="h-3 bg-[#F2F2F2] rounded w-5/6"></div>
                    </div>
                  </div>
                ))}
              </div>
            ) : plansError ? (
              <div className="p-6 bg-white border border-[#D4D4D4] rounded-2xl text-center space-y-3">
                <AlertCircle className="w-8 h-8 text-[#3D1152] mx-auto" />
                <p className="text-sm font-bold text-[#1B2A4A]">{plansError}</p>
                <button
                  type="button"
                  onClick={fetchPlans}
                  className="px-4 py-2 bg-[#F0A030] hover:bg-[#3D1152] text-[#222222] hover:text-white text-xs font-bold rounded-xl transition-colors cursor-pointer"
                >
                  Retry Loading Plans
                </button>
              </div>
            ) : plans.length === 0 ? (
              <div className="p-6 bg-white border border-[#D4D4D4] rounded-2xl text-center text-sm text-[#555555]">
                No internet plans are currently available.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {plans.map((plan) => {
                  const deviceCount = plan.deviceCount ?? 1;
                  const coversLabel =
                    deviceCount === 1 ? 'Covers 1 device' : `Covers ${deviceCount} devices`;

                  return (
                    <div
                      key={plan.id}
                      className={`bg-white rounded-2xl p-5 sm:p-6 border transition-all flex flex-col justify-between shadow-xs relative ${
                        plan.popular
                          ? 'border-[#F0A030] ring-2 ring-[#F0A030]/30 shadow-md'
                          : 'border-[#D4D4D4] hover:border-[#3D1152]/70 hover:shadow-md'
                      }`}
                    >
                      {plan.popular && (
                        <div className="absolute -top-3 right-6 bg-[#F0A030] text-[#222222] text-[10px] font-extrabold uppercase tracking-wider px-3 py-0.5 rounded-full shadow-sm">
                          Most Popular Pass
                        </div>
                      )}

                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                          <span className="px-2.5 py-0.5 rounded-md bg-[#F2F2F2] text-[#1B2A4A] font-bold text-xs border border-[#D4D4D4]">
                            {plan.duration}
                          </span>
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-[#F2F2F2] text-[#3D1152] font-bold text-[11px] border border-[#D4D4D4]">
                            <Sparkles className="w-3 h-3" />
                            <span>Earn {plan.pointsAward.toLocaleString()} points</span>
                          </span>
                        </div>

                        <h3 className="text-lg font-bold text-[#1B2A4A] mt-1">{plan.title}</h3>
                        <p className="text-xs font-bold text-[#3D1152] mt-1">{coversLabel}</p>
                        <p className="text-xs text-[#555555] mt-1 leading-relaxed">{plan.tagline}</p>

                        <div className="mt-4 pt-3 border-t border-[#E2E2E2]">
                          <div className="flex items-baseline gap-2">
                            <span className="text-3xl font-extrabold font-display text-[#222222]">
                              ₦{plan.priceNaira.toLocaleString()}
                            </span>
                            <span className="text-xs text-[#555555] font-medium">/ {plan.duration} (Unlimited)</span>
                          </div>
                          <p className="text-[11px] text-[#555555] mt-1.5 leading-snug">
                            The plan starts when you buy it. Devices that connect before it ends share its time.
                          </p>
                        </div>

                        <ul className="space-y-2 my-5">
                          {plan.features.map((feat, idx) => (
                            <li key={idx} className="flex items-start gap-2 text-xs text-[#222222]">
                              <Check className="w-3.5 h-3.5 text-[#3D1152] shrink-0 mt-0.5" />
                              <span>{feat}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="space-y-2">
                        <button
                          type="button"
                          onClick={() => handleOpenBuyPlan(plan, 'cash')}
                          className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-xs active:scale-[0.98] ${
                            plan.popular
                              ? 'bg-[#F0A030] hover:bg-[#3D1152] text-[#222222] hover:text-white'
                              : 'bg-[#1B2A4A] hover:bg-[#3D1152] text-white'
                          }`}
                        >
                          <CreditCard className="w-4 h-4" />
                          <span>Subscribe & Pay ₦{plan.priceNaira.toLocaleString()}</span>
                        </button>

                        {plan.pointsCost !== null && plan.pointsCost !== undefined && (
                          <button
                            type="button"
                            onClick={() => handleOpenBuyPlan(plan, 'points')}
                            className="w-full py-2.5 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer bg-[#3D1152] hover:bg-[#1B2A4A] text-white shadow-xs active:scale-[0.98]"
                          >
                            <Coins className="w-4 h-4 text-[#F0A030]" />
                            <span>Buy with {plan.pointsCost.toLocaleString()} points</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
          );
        })()}

        {/* ========================================================================= */}
        {/* TAB 4: PROFILE PAGE - USER PROFILE DETAILS & EDITING */}
        {/* ========================================================================= */}
        {activeTab === 'profile' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-[#D4D4D4]">
              <div>
                <h3 className="text-xl font-bold font-display text-[#1B2A4A]">Student / User Profile</h3>
                <p className="text-xs text-[#555555] mt-0.5">
                  Your official Moshood Abiola Polytechnic identity credentials and registered device.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsEditingProfile(!isEditingProfile)}
                className="px-3.5 py-2 text-xs font-bold rounded-xl border transition-all cursor-pointer bg-white hover:bg-[#F2F2F2] text-[#1B2A4A] border-[#CCCCCC]"
              >
                {isEditingProfile ? 'Cancel Editing' : 'Edit Profile'}
              </button>
            </div>

            {isEditingProfile ? (
              <form onSubmit={handleSaveProfile} className="space-y-4 bg-white p-6 rounded-2xl border border-[#D4D4D4]">
                {profileError && (
                  <div className="p-3 bg-[#F2F2F2] border-2 border-[#3D1152] rounded-xl text-[#222222] text-xs flex items-center gap-2 font-semibold">
                    <AlertCircle className="w-4 h-4 text-[#3D1152] shrink-0" />
                    <span>{profileError}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#1B2A4A] mb-1.5">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      value={profilePhone}
                      onChange={(e) => setProfilePhone(e.target.value)}
                      placeholder="e.g. 08123456789"
                      className="w-full px-3.5 py-2.5 bg-white border border-[#CCCCCC] rounded-xl text-sm text-[#222222] placeholder:text-[#777777] focus:outline-none focus:ring-2 focus:ring-[#3D1152] focus:border-[#3D1152] font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#1B2A4A] mb-1.5">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={profileEmail}
                    onChange={(e) => setProfileEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-white border border-[#CCCCCC] rounded-xl text-sm text-[#222222] focus:outline-none focus:ring-2 focus:ring-[#3D1152] focus:border-[#3D1152]"
                  />
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={isSavingProfile}
                    className="px-5 py-2.5 bg-[#F0A030] hover:bg-[#3D1152] text-[#222222] hover:text-white font-bold text-xs rounded-xl shadow-sm transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    <Save className="w-4 h-4" />
                    <span>{isSavingProfile ? 'Saving...' : 'Save Profile Changes'}</span>
                  </button>
                </div>
              </form>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 bg-white border border-[#D4D4D4] rounded-xl">
                  <span className="text-[11px] text-[#666666] font-semibold uppercase tracking-wider block">User Type</span>
                  <span className="text-base font-bold text-[#1B2A4A] capitalize">
                    {session.userType || 'Student'} Member
                  </span>
                </div>

                <div className="p-4 bg-white border border-[#D4D4D4] rounded-xl">
                  <span className="text-[11px] text-[#666666] font-semibold uppercase tracking-wider block">
                    Matric No / Identifier
                  </span>
                  <span className="text-base font-bold font-mono text-[#222222] break-all">
                    {session.matricNo || '—'}
                  </span>
                </div>

                <div className="p-4 bg-white border border-[#D4D4D4] rounded-xl">
                  <span className="text-[11px] text-[#666666] font-semibold uppercase tracking-wider block">Registered Email</span>
                  <span className="text-base font-bold text-[#222222] break-all">{session.email || 'N/A'}</span>
                </div>

                <div className="p-4 bg-white border border-[#D4D4D4] rounded-xl">
                  <span className="text-[11px] text-[#666666] font-semibold uppercase tracking-wider block">Department / Faculty</span>
                  <span className="text-base font-bold text-[#222222]">{session.department || '—'}</span>
                </div>

                <div className="p-4 bg-white border border-[#D4D4D4] rounded-xl">
                  <span className="text-[11px] text-[#666666] font-semibold uppercase tracking-wider block">Phone Number</span>
                  <span className="text-base font-bold font-mono text-[#222222]">{session.phone || 'Not set'}</span>
                </div>

                <div className="p-4 bg-white border border-[#D4D4D4] rounded-xl">
                  <span className="text-[11px] text-[#666666] font-semibold uppercase tracking-wider block">Current Device MAC</span>
                  <span className="text-base font-bold font-mono text-[#1B2A4A] break-all">
                    {session.macAddress || 'Not connected'}
                  </span>
                </div>

                <div className="p-4 bg-white border border-[#D4D4D4] rounded-xl">
                  <span className="text-[11px] text-[#666666] font-semibold uppercase tracking-wider block">Account Status</span>
                  <span className="text-base font-bold text-[#1B2A4A] flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-[#3D1152]" /> Verified MAPOLY Network Identity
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
              <h3 className="text-xl font-bold font-display text-[#1B2A4A]">Account & Security Settings</h3>
              <p className="text-xs text-[#555555] mt-0.5">
                Update your login password and manage campus connection preferences.
              </p>
            </div>

            {/* PASSWORD UPDATE FORM (EXPLICIT USER REQUIREMENT) */}
            <div className="bg-white border border-[#D4D4D4] rounded-2xl p-6">
              <div className="flex items-center gap-2 mb-4 pb-3 border-b border-[#E2E2E2]">
                <KeyRound className="w-5 h-5 text-[#3D1152]" />
                <h4 className="text-sm font-bold text-[#1B2A4A]">Change WiFi Portal Password</h4>
              </div>

              {passwordSuccessMessage && (
                <div className="mb-4 p-3 bg-[#F2F2F2] border border-[#3D1152] rounded-xl text-[#222222] text-xs flex items-center gap-2 font-medium">
                  <CheckCircle2 className="w-4 h-4 text-[#3D1152] shrink-0" />
                  <span>{passwordSuccessMessage}</span>
                </div>
              )}

              {passwordErrorMessage && (
                <div className="mb-4 p-3 bg-[#F2F2F2] border-2 border-[#1B2A4A] rounded-xl text-[#222222] text-xs flex items-center gap-2 font-semibold">
                  <AlertCircle className="w-4 h-4 text-[#1B2A4A] shrink-0" />
                  <span>{passwordErrorMessage}</span>
                </div>
              )}

              <form onSubmit={handleUpdatePassword} className="space-y-4">
                {/* Current Password with Preview */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#1B2A4A] mb-1.5">
                    Current Password
                  </label>
                  <div className="relative max-w-md">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#777777]">
                      <Lock className="w-4 h-4" />
                    </div>
                    <input
                      type={showCurrentPassword ? 'text' : 'password'}
                      required
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="Enter existing password"
                      className="w-full pl-10 pr-11 py-2.5 bg-white border border-[#CCCCCC] rounded-xl text-sm text-[#222222] placeholder:text-[#777777] focus:outline-none focus:ring-2 focus:ring-[#3D1152] focus:border-[#3D1152]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                      className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-[#777777] hover:text-[#3D1152] cursor-pointer"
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
                      <label className="text-xs font-bold uppercase tracking-wider text-[#1B2A4A]">
                        New Password
                      </label>
                      <span className={`text-[11px] font-semibold ${strength.textClass}`}>
                        {strength.text}
                      </span>
                    </div>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#777777]">
                        <Lock className="w-4 h-4" />
                      </div>
                      <input
                        type={showNewPassword ? 'text' : 'password'}
                        required
                        minLength={8}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Min 8 characters"
                        className="w-full pl-10 pr-11 py-2.5 bg-white border border-[#CCCCCC] rounded-xl text-sm text-[#222222] placeholder:text-[#777777] focus:outline-none focus:ring-2 focus:ring-[#3D1152] focus:border-[#3D1152]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword(!showNewPassword)}
                        className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-[#777777] hover:text-[#3D1152] cursor-pointer"
                        title={showNewPassword ? 'Hide password' : 'Show password'}
                      >
                        {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>

                    {/* 8-character meter bar */}
                    <div className="mt-2 space-y-1">
                      <div className="grid grid-cols-4 gap-1 h-1.5">
                        <div className={`h-full rounded-full ${strength.score >= 1 ? strength.color : 'bg-[#E2E2E2]'}`}></div>
                        <div className={`h-full rounded-full ${strength.score >= 2 ? strength.color : 'bg-[#E2E2E2]'}`}></div>
                        <div className={`h-full rounded-full ${strength.score >= 3 ? strength.color : 'bg-[#E2E2E2]'}`}></div>
                        <div className={`h-full rounded-full ${strength.score >= 4 ? strength.color : 'bg-[#E2E2E2]'}`}></div>
                      </div>
                      <span className="text-[11px] text-[#555555] flex items-center gap-1">
                        {isNewPasswordMinLength ? (
                          <span className="text-[#1B2A4A] font-bold flex items-center gap-1">
                            <Check className="w-3 h-3 stroke-[3] text-[#3D1152]" /> 8+ characters (strength met)
                          </span>
                        ) : (
                          'Must contain at least 8 characters'
                        )}
                      </span>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs font-bold uppercase tracking-wider text-[#1B2A4A]">
                        Confirm New Password
                      </label>
                      {newPasswordsMatch && (
                        <span className="text-[11px] text-[#1B2A4A] font-bold flex items-center gap-1">
                          <Check className="w-3 h-3 stroke-[3] text-[#3D1152]" /> Passwords match
                        </span>
                      )}
                    </div>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#777777]">
                        <Lock className="w-4 h-4" />
                      </div>
                      <input
                        type={showConfirmNewPassword ? 'text' : 'password'}
                        required
                        value={confirmNewPassword}
                        onChange={(e) => setConfirmNewPassword(e.target.value)}
                        placeholder="Re-enter new password"
                        className="w-full pl-10 pr-11 py-2.5 bg-white border border-[#CCCCCC] rounded-xl text-sm text-[#222222] placeholder:text-[#777777] focus:outline-none focus:ring-2 focus:ring-[#3D1152] focus:border-[#3D1152]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmNewPassword(!showConfirmNewPassword)}
                        className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-[#777777] hover:text-[#3D1152] cursor-pointer"
                        title={showConfirmNewPassword ? 'Hide password' : 'Show password'}
                      >
                        {showConfirmNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    <p className="text-[11px] text-[#555555] mt-2">
                      Retype your new password exactly as entered.
                    </p>
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={isUpdatingPassword}
                    className="px-5 py-2.5 bg-[#F0A030] hover:bg-[#3D1152] active:scale-[0.98] text-[#222222] hover:text-white font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer disabled:opacity-50"
                  >
                    {isUpdatingPassword ? 'Updating Password...' : 'Update Password'}
                  </button>
                </div>
              </form>
            </div>

            {/* Notification & MAC Preferences */}
            <div className="bg-white border border-[#D4D4D4] rounded-2xl p-6 space-y-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#1B2A4A]">
                Plan Expiry & Network Notifications
              </h4>

              <div className="flex items-center justify-between p-3.5 bg-[#F2F2F2] rounded-xl border border-[#D4D4D4]">
                <div>
                  <span className="text-xs font-bold text-[#222222] block">
                    SMS Plan Expiry Alerts
                  </span>
                  <span className="text-[11px] text-[#555555]">
                    Receive SMS reminder 24 hours before your device plan expires.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setSmsAlerts(!smsAlerts)}
                  className="cursor-pointer text-[#3D1152]"
                >
                  {smsAlerts ? <ToggleRight className="w-6 h-6" /> : <ToggleLeft className="w-6 h-6 text-[#777777]" />}
                </button>
              </div>

              <div className="flex items-center justify-between p-3.5 bg-[#F2F2F2] rounded-xl border border-[#D4D4D4]">
                <div>
                  <span className="text-xs font-bold text-[#222222] block">
                    Auto-Renewal Email Receipts
                  </span>
                  <span className="text-[11px] text-[#555555]">
                    Send breakdown receipt to registered email upon subscription renewal.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setEmailReceipts(!emailReceipts)}
                  className="cursor-pointer text-[#3D1152]"
                >
                  {emailReceipts ? <ToggleRight className="w-6 h-6" /> : <ToggleLeft className="w-6 h-6 text-[#777777]" />}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Mobile Bottom Navigation Bar (md:hidden) */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-[#D4D4D4] py-1 px-2 flex items-center justify-around shadow-[0_-4px_20px_rgba(27,42,74,0.10)]"
      >
        <button
          type="button"
          onClick={() => setActiveTab('overview')}
          className={`flex flex-col items-center justify-center py-1.5 px-2 rounded-xl text-[10px] font-semibold transition-all cursor-pointer select-none min-w-[56px] ${
            activeTab === 'overview'
              ? 'text-[#3D1152] font-bold bg-[#F2F2F2]'
              : 'text-[#555555] hover:text-[#1B2A4A] active:scale-95'
          }`}
        >
          <Radio className={`w-4 h-4 mb-0.5 ${activeTab === 'overview' ? 'text-[#3D1152] stroke-[2.5]' : 'text-[#555555]'}`} />
          <span>Plan</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('manage-devices')}
          className={`flex flex-col items-center justify-center py-1.5 px-2 rounded-xl text-[10px] font-semibold transition-all cursor-pointer select-none relative min-w-[56px] ${
            activeTab === 'manage-devices'
              ? 'text-[#3D1152] font-bold bg-[#F2F2F2]'
              : 'text-[#555555] hover:text-[#1B2A4A] active:scale-95'
          }`}
        >
          <div className="relative">
            <Laptop className={`w-4 h-4 mb-0.5 ${activeTab === 'manage-devices' ? 'text-[#3D1152] stroke-[2.5]' : 'text-[#555555]'}`} />
            <span className="absolute -top-1 -right-2 px-1 py-0.2 bg-[#3D1152] text-white rounded-full text-[8px] font-mono font-bold leading-tight">
              {session.linkedDevices?.length ?? 0}
            </span>
          </div>
          <span>Devices</span>
        </button>

        {canBuyPlans && (<button
          type="button"
          onClick={() => setActiveTab('buy-plan')}
          className={`flex flex-col items-center justify-center py-1.5 px-2 rounded-xl text-[10px] font-semibold transition-all cursor-pointer select-none relative min-w-[56px] ${
            activeTab === 'buy-plan'
              ? 'text-[#3D1152] font-bold bg-[#F2F2F2]'
              : 'text-[#555555] hover:text-[#1B2A4A] active:scale-95'
          }`}
        >
          <div className="relative">
            <ShoppingCart className={`w-4 h-4 mb-0.5 ${activeTab === 'buy-plan' ? 'text-[#3D1152] stroke-[2.5]' : 'text-[#555555]'}`} />
            {canBuyPlans && (!session.daysLeft || session.daysLeft === 0) && (
              <span className="absolute -top-1 -right-2 w-2 h-2 rounded-full bg-[#F0A030] ring-2 ring-white animate-pulse" />
            )}
          </div>
          <span>Buy</span>
        </button>)}

        <button
          type="button"
          onClick={() => setActiveTab('profile')}
          className={`flex flex-col items-center justify-center py-1.5 px-2 rounded-xl text-[10px] font-semibold transition-all cursor-pointer select-none min-w-[56px] ${
            activeTab === 'profile'
              ? 'text-[#3D1152] font-bold bg-[#F2F2F2]'
              : 'text-[#555555] hover:text-[#1B2A4A] active:scale-95'
          }`}
        >
          <User className={`w-4 h-4 mb-0.5 ${activeTab === 'profile' ? 'text-[#3D1152] stroke-[2.5]' : 'text-[#555555]'}`} />
          <span>Profile</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('settings')}
          className={`flex flex-col items-center justify-center py-1.5 px-2 rounded-xl text-[10px] font-semibold transition-all cursor-pointer select-none min-w-[56px] ${
            activeTab === 'settings'
              ? 'text-[#3D1152] font-bold bg-[#F2F2F2]'
              : 'text-[#555555] hover:text-[#1B2A4A] active:scale-95'
          }`}
        >
          <SettingsIcon className={`w-4 h-4 mb-0.5 ${activeTab === 'settings' ? 'text-[#3D1152] stroke-[2.5]' : 'text-[#555555]'}`} />
          <span>Settings</span>
        </button>
      </nav>
      {(() => {
        const currentLoginDevice =
          session.linkedDevices.find(
            (d) =>
              d.isCurrentDevice ||
              (Boolean(session.macAddress) &&
                d.macAddress.toUpperCase() === session.macAddress.toUpperCase())
          ) || null;
        const effectiveDevice = selectedTargetDevice || currentLoginDevice;
        return (
          <PaymentModal
            isOpen={isPaymentModalOpen}
            plan={selectedPlanForPayment}
            initialMode={selectedPaymentMode}
            currentSession={session}
            targetDeviceId={effectiveDevice?.id}
            targetDeviceBackendId={effectiveDevice?.backendId}
            targetDeviceMac={effectiveDevice?.macAddress}
            targetDeviceName={effectiveDevice?.name}
            onClose={() => {
              setIsPaymentModalOpen(false);
              setSelectedTargetDevice(null);
            }}
            onPaymentSuccess={handlePaymentComplete}
          />
        );
      })()}

      {/* Device Removal Confirmation Dialog */}
      {devicePendingRemoval && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="remove-device-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1B2A4A]/70 backdrop-blur-xs animate-in fade-in duration-150"
        >
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full border border-[#D4D4D4] overflow-hidden text-[#222222]">
            <div className="bg-[#3D1152] text-white px-5 py-3.5 border-b border-[#2C0B3C] flex items-center justify-between gap-2">
              <h3 id="remove-device-dialog-title" className="text-sm font-bold">
                Remove device
              </h3>
              <button
                type="button"
                disabled={isRemovingDevice}
                onClick={() => {
                  setDevicePendingRemoval(null);
                  setRemoveDeviceError(null);
                }}
                className="text-white/80 hover:text-white p-1 rounded-lg cursor-pointer disabled:opacity-50"
                aria-label="Close dialog"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div className="p-3 bg-[#F2F2F2] border border-[#D4D4D4] rounded-xl text-xs">
                <p className="font-bold text-[#1B2A4A]">{devicePendingRemoval.name}</p>
                <p className="font-mono text-[#555555] break-all mt-0.5">
                  MAC: {devicePendingRemoval.macAddress}
                </p>
              </div>
              <p className="text-sm text-[#222222] leading-relaxed font-medium">
                Remove this device? Any time left on its plan is lost. This cannot be undone.
              </p>

              {removeDeviceError && (
                <div className="p-3 bg-[#F2F2F2] border-2 border-[#3D1152] rounded-xl text-xs text-[#222222] flex items-start gap-2 font-semibold">
                  <AlertCircle className="w-4 h-4 text-[#3D1152] shrink-0 mt-0.5" />
                  <span>{removeDeviceError}</span>
                </div>
              )}

              <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
                <button
                  ref={cancelRemoveBtnRef}
                  type="button"
                  autoFocus
                  disabled={isRemovingDevice}
                  onClick={() => {
                    setDevicePendingRemoval(null);
                    setRemoveDeviceError(null);
                  }}
                  className="w-full sm:w-auto px-4 py-2.5 bg-white hover:bg-[#F2F2F2] text-[#1B2A4A] border border-[#CCCCCC] font-bold text-xs rounded-xl cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#3D1152] disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isRemovingDevice}
                  onClick={handleConfirmRemoveDevice}
                  className="w-full sm:w-auto px-4 py-2.5 bg-[#F4364A] hover:bg-[#3D1152] text-white font-bold text-xs rounded-xl cursor-pointer transition-colors disabled:opacity-50"
                >
                  {isRemovingDevice ? 'Removing...' : 'Remove device'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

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
