import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Coins,
  CreditCard,
  Eye,
  EyeOff,
  FileText,
  KeyRound,
  Layers,
  LayoutDashboard,
  Loader2,
  Lock,
  Megaphone,
  Plus,
  Radio,
  RefreshCw,
  ShieldBan,
  ShieldPlus,
  Trash2,
  X,
} from 'lucide-react';
import {
  AdminAnnouncementItem,
  AdminAuditActionItem,
  AdminBlockItem,
  AdminLoginAuditItem,
  AdminOnlineDevice,
  AdminPaymentItem,
  AdminPlanItem,
  AdminPointsSummary,
  AdminReportsSummary,
  AdminUserCountsResponse,
  apiAdminCreateAdmin,
  apiAdminCreateAnnouncement,
  apiAdminCreateBlock,
  apiAdminCreatePlan,
  apiAdminDeleteBlock,
  apiAdminDeletePlan,
  apiAdminGetOnlineNetwork,
  apiAdminGetPointsSummary,
  apiAdminGetReportsSummary,
  apiAdminGetUserCounts,
  apiAdminListAnnouncements,
  apiAdminListAudit,
  apiAdminListBlocks,
  apiAdminListLoginAudit,
  apiAdminListPayments,
  apiAdminListPlans,
  apiAdminPatchPlan,
  apiAdminRefundPayment,
  apiAdminResetDatabase,
  apiAdminToggleAnnouncement,
} from '../../lib/adminApi';
import { ApiError, apiUpdateMyPassword } from '../../lib/api';

function formatDateTime(value?: string | null): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

// ============================================================================
// ADMIN DASHBOARD: USER COUNTS
// ============================================================================
export const AdminOverviewCountsSection: React.FC<{ refreshTrigger?: number }> = ({
  refreshTrigger = 0,
}) => {
  const [counts, setCounts] = useState<AdminUserCountsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadCounts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiAdminGetUserCounts();
      setCounts(data);
    } catch (err) {
      if (err instanceof ApiError && err.status === 403) {
        setError('Admins only.');
      } else {
        setError(err instanceof Error ? err.message : 'Unable to load user counts.');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCounts();
  }, [loadCounts, refreshTrigger]);

  return (
    <div className="space-y-6 min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold font-display text-[#1B2A4A] flex items-center gap-2">
            <LayoutDashboard className="w-5 h-5 text-[#3D1152]" />
            Dashboard
          </h2>
          <p className="text-xs text-[#555555]">
            Live user counts across account statuses, types, and paid access.
          </p>
        </div>
        <button
          type="button"
          onClick={loadCounts}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#3D1152] hover:bg-[#1B2A4A] text-white font-bold text-xs rounded-xl whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="p-3 bg-[#F2F2F2] border-2 border-[#1B2A4A] rounded-xl text-xs text-[#222222] flex items-center gap-2 font-semibold">
          <AlertCircle className="w-4 h-4 text-[#1B2A4A] shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="space-y-5 animate-pulse">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-24 bg-white border border-[#D4D4D4] rounded-xl p-4">
                <div className="h-3 w-20 bg-[#E5E5E5] rounded" />
                <div className="h-7 w-16 bg-[#E5E5E5] rounded mt-3" />
              </div>
            ))}
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-24 bg-white border border-[#D4D4D4] rounded-xl p-4">
                <div className="h-3 w-20 bg-[#E5E5E5] rounded" />
                <div className="h-7 w-16 bg-[#E5E5E5] rounded mt-3" />
              </div>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            {[0, 1].map((i) => (
              <div key={i} className="h-24 bg-white border border-[#D4D4D4] rounded-xl p-4">
                <div className="h-3 w-20 bg-[#E5E5E5] rounded" />
                <div className="h-7 w-16 bg-[#E5E5E5] rounded mt-3" />
              </div>
            ))}
          </div>
        </div>
      ) : counts ? (
        <div className="space-y-6">
          {/* Top row: Total users, Active, Disabled, Admins */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div className="bg-[#3D1152] text-white border border-[#2C0B3C] rounded-xl p-4 sm:p-5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-white/80">
                Total users
              </p>
              <p className="text-2xl sm:text-3xl font-bold font-display tabular-nums mt-1.5">
                {counts.total.toLocaleString()}
              </p>
            </div>
            <div className="bg-white border border-[#D4D4D4] rounded-xl p-4 sm:p-5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#555555]">
                Active
              </p>
              <p className="text-2xl sm:text-3xl font-bold font-display text-[#16A34A] tabular-nums mt-1.5">
                {counts.active.toLocaleString()}
              </p>
            </div>
            <div className="bg-white border border-[#D4D4D4] rounded-xl p-4 sm:p-5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#555555]">
                Disabled
              </p>
              <p className="text-2xl sm:text-3xl font-bold font-display text-[#DC2626] tabular-nums mt-1.5">
                {counts.disabled.toLocaleString()}
              </p>
            </div>
            <div className="bg-white border border-[#D4D4D4] rounded-xl p-4 sm:p-5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#555555]">
                Admins
              </p>
              <p className="text-2xl sm:text-3xl font-bold font-display text-[#1B2A4A] tabular-nums mt-1.5">
                {counts.admins.toLocaleString()}
              </p>
            </div>
          </div>

          {/* Second row: By user type */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#1B2A4A]">
              By user type
            </h3>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <div className="bg-white border border-[#D4D4D4] rounded-xl p-4 sm:p-5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#555555]">
                  Students
                </p>
                <p className="text-2xl font-bold font-display text-[#1B2A4A] tabular-nums mt-1">
                  {counts.by_type.student.toLocaleString()}
                </p>
              </div>
              <div className="bg-white border border-[#D4D4D4] rounded-xl p-4 sm:p-5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#555555]">
                  Lecturers
                </p>
                <p className="text-2xl font-bold font-display text-[#1B2A4A] tabular-nums mt-1">
                  {counts.by_type.lecturer.toLocaleString()}
                </p>
              </div>
              <div className="bg-white border border-[#D4D4D4] rounded-xl p-4 sm:p-5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#555555]">
                  Guests
                </p>
                <p className="text-2xl font-bold font-display text-[#1B2A4A] tabular-nums mt-1">
                  {counts.by_type.guest.toLocaleString()}
                </p>
              </div>
              <div className="bg-white border border-[#D4D4D4] rounded-xl p-4 sm:p-5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#555555]">
                  Gated
                </p>
                <p className="text-2xl font-bold font-display text-[#3D1152] tabular-nums mt-1">
                  {counts.by_type.gated.toLocaleString()}
                </p>
              </div>
            </div>
          </div>

          {/* Third row: Paid and Free counts */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            <div className="bg-white border border-[#D4D4D4] rounded-xl p-4 sm:p-5 flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#555555]">
                  Paid
                </p>
                <p className="text-2xl font-bold font-display text-[#3D1152] tabular-nums mt-1">
                  {counts.paid.toLocaleString()}
                </p>
              </div>
              <span className="px-2.5 py-1 bg-[#F0A030] text-[#222222] text-[11px] font-bold rounded-lg">
                Paid access
              </span>
            </div>
            <div className="bg-white border border-[#D4D4D4] rounded-xl p-4 sm:p-5 flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#555555]">
                  Free
                </p>
                <p className="text-2xl font-bold font-display text-[#1B2A4A] tabular-nums mt-1">
                  {counts.free.toLocaleString()}
                </p>
              </div>
              <span className="px-2.5 py-1 bg-[#F2F2F2] text-[#1B2A4A] text-[11px] font-bold rounded-lg border border-[#D4D4D4]">
                Free / unpaid
              </span>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
};

// ============================================================================
// CREATE ADMIN (Admins page)
// ============================================================================
export const AdminAdminsSection: React.FC<{ isAdmin?: boolean }> = ({
  isAdmin = false,
}) => {
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [temporaryPassword, setTemporaryPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  if (!isAdmin) {
    return (
      <div className="p-4 bg-[#F2F2F2] border-2 border-[#1B2A4A] rounded-xl text-xs text-[#222222] flex items-center gap-2 font-semibold">
        <AlertCircle className="w-4 h-4 text-[#1B2A4A] shrink-0" />
        <span>Admins only.</span>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const trimmedEmail = email.trim();
    const trimmedName = fullName.trim();

    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (trimmedName.length < 2 || trimmedName.length > 100) {
      setError('Full name must be between 2 and 100 characters.');
      return;
    }
    if (temporaryPassword.length < 8 || temporaryPassword.length > 256) {
      setError('Temporary password must be between 8 and 256 characters.');
      return;
    }

    setSubmitting(true);
    try {
      await apiAdminCreateAdmin({
        email: trimmedEmail,
        full_name: trimmedName,
        temporary_password: temporaryPassword,
      });
      setEmail('');
      setFullName('');
      setTemporaryPassword('');
      setShowPassword(false);
      setSuccess('Admin created. They must change the password at first sign-in.');
    } catch (err) {
      if (err instanceof ApiError && err.status === 403) {
        setError('Admins only.');
      } else {
        setError(err instanceof Error ? err.message : 'Unable to create admin account.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5 min-w-0 max-w-xl">
      <div>
        <h2 className="text-xl font-bold font-display text-[#1B2A4A] flex items-center gap-2">
          <ShieldPlus className="w-5 h-5 text-[#3D1152]" />
          Create admin
        </h2>
        <p className="text-xs text-[#555555]">
          Add a new administrator account. They will be required to choose a new password on their
          first sign-in.
        </p>
      </div>

      {error && (
        <div className="p-3 bg-[#F2F2F2] border-2 border-[#1B2A4A] rounded-xl text-xs text-[#222222] flex items-center gap-2 font-semibold">
          <AlertCircle className="w-4 h-4 text-[#1B2A4A] shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {success && (
        <div className="p-3 bg-[#F2F2F2] border border-[#3D1152] rounded-xl text-xs text-[#222222] flex items-center gap-2 font-semibold">
          <CheckCircle2 className="w-4 h-4 text-[#3D1152] shrink-0" />
          <span>{success}</span>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-[#D4D4D4] rounded-xl p-5 space-y-4"
      >
        <div>
          <label className="block text-xs font-bold uppercase text-[#1B2A4A] mb-1">
            Email *
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="newadmin@mapoly.edu.ng"
            className="w-full px-3 py-2 bg-white border border-[#CCCCCC] rounded-xl text-sm text-[#222222]"
          />
        </div>

        <div>
          <label className="block text-xs font-bold uppercase text-[#1B2A4A] mb-1">
            Full Name (2–100 characters) *
          </label>
          <input
            type="text"
            required
            minLength={2}
            maxLength={100}
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Administrator Full Name"
            className="w-full px-3 py-2 bg-white border border-[#CCCCCC] rounded-xl text-sm text-[#222222]"
          />
        </div>

        <div>
          <label className="block text-xs font-bold uppercase text-[#1B2A4A] mb-1">
            Temporary Password (8–256 characters) *
          </label>
          <div className="relative">
            <Lock className="w-4 h-4 text-[#777777] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type={showPassword ? 'text' : 'password'}
              required
              minLength={8}
              maxLength={256}
              value={temporaryPassword}
              onChange={(e) => setTemporaryPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              className="w-full pl-9 pr-10 py-2 bg-white border border-[#CCCCCC] rounded-xl text-sm text-[#222222]"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#777777] cursor-pointer"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="px-4 py-2.5 bg-[#3D1152] hover:bg-[#1B2A4A] text-white font-bold text-xs rounded-xl cursor-pointer disabled:opacity-50"
        >
          {submitting ? 'Creating admin...' : 'Create admin'}
        </button>
      </form>
    </div>
  );
};

// ============================================================================
// d) LIVE NETWORK
// ============================================================================
export const AdminNetworkSection: React.FC = () => {
  const [devices, setDevices] = useState<AdminOnlineDevice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await apiAdminGetOnlineNetwork();
      setDevices(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not fetch online devices.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-5 min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold font-display text-[#1B2A4A] flex items-center gap-2">
            <Radio className="w-5 h-5 text-[#3D1152]" />
            Live Network
          </h2>
          <p className="text-xs text-[#555555]">
            Devices currently authenticated on the MikroTik gateway.
          </p>
        </div>
        <button
          type="button"
          onClick={load}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#3D1152] hover:bg-[#1B2A4A] text-white font-bold text-xs rounded-xl whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="p-3 bg-[#F2F2F2] border-2 border-[#1B2A4A] rounded-xl text-xs text-[#222222] flex items-center gap-2 font-semibold">
          <AlertCircle className="w-4 h-4 text-[#1B2A4A] shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="bg-white border border-[#D4D4D4] rounded-xl overflow-hidden">
        <div className="w-full overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm min-w-[540px]">
            <thead>
              <tr className="bg-[#F2F2F2] border-b border-[#D4D4D4] text-[#1B2A4A] text-xs font-bold">
                <th className="py-3 px-4">Username</th>
                <th className="py-3 px-4">MAC Address</th>
                <th className="py-3 px-4">IP Address</th>
                <th className="py-3 px-4">Started At</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E5E5]">
              {loading ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-xs text-[#555555]">
                    <Loader2 className="w-5 h-5 animate-spin mx-auto mb-1 text-[#3D1152]" />
                    Loading active sessions...
                  </td>
                </tr>
              ) : devices.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-xs text-[#555555]">
                    No devices are currently online.
                  </td>
                </tr>
              ) : (
                devices.map((d, idx) => (
                  <tr key={`${d.mac}-${idx}`}>
                    <td className="py-3 px-4 font-semibold text-[#1B2A4A]">{d.username}</td>
                    <td className="py-3 px-4 font-mono text-xs text-[#222222]">{d.mac}</td>
                    <td className="py-3 px-4 font-mono text-xs text-[#555555]">{d.ip}</td>
                    <td className="py-3 px-4 font-mono tabular-nums text-xs text-[#555555]">
                      {formatDateTime(d.started_at)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// e) BLOCKS
// ============================================================================
export const AdminBlocksSection: React.FC = () => {
  const [blocks, setBlocks] = useState<AdminBlockItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [mac, setMac] = useState('');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const list = await apiAdminListBlocks();
      setBlocks(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not fetch blocked MACs.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleAddBlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    if (!mac.trim()) {
      setError('Enter a MAC address to block.');
      return;
    }

    setSubmitting(true);
    try {
      await apiAdminCreateBlock({ mac: mac.trim(), reason: reason.trim() || undefined });
      setMac('');
      setReason('');
      setSuccess('MAC address blocked.');
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to block MAC address.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUnblock = async (targetMac: string) => {
    setError(null);
    setSuccess(null);
    try {
      await apiAdminDeleteBlock(targetMac);
      setBlocks((prev) => prev.filter((b) => b.mac !== targetMac));
      setSuccess(`Unblocked ${targetMac}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to unblock MAC.');
    }
  };

  return (
    <div className="space-y-5 min-w-0">
      <div>
        <h2 className="text-xl font-bold font-display text-[#1B2A4A] flex items-center gap-2">
          <ShieldBan className="w-5 h-5 text-[#3D1152]" />
          MAC Blocks
        </h2>
        <p className="text-xs text-[#555555]">
          Block abusive device MAC addresses from authenticating on campus WiFi.
        </p>
      </div>

      {error && (
        <div className="p-3 bg-[#F2F2F2] border-2 border-[#1B2A4A] rounded-xl text-xs text-[#222222] flex items-center gap-2 font-semibold">
          <AlertCircle className="w-4 h-4 text-[#1B2A4A] shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {success && (
        <div className="p-3 bg-[#F2F2F2] border border-[#3D1152] rounded-xl text-xs text-[#222222] flex items-center gap-2 font-semibold">
          <CheckCircle2 className="w-4 h-4 text-[#3D1152] shrink-0" />
          <span>{success}</span>
        </div>
      )}

      <form
        onSubmit={handleAddBlock}
        className="bg-white border border-[#D4D4D4] rounded-xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-3"
      >
        <div>
          <label className="block text-[11px] font-bold uppercase text-[#1B2A4A] mb-1">
            MAC Address *
          </label>
          <input
            type="text"
            required
            value={mac}
            onChange={(e) => setMac(e.target.value)}
            placeholder="AA:BB:CC:DD:EE:FF"
            className="w-full px-3 py-2 bg-white border border-[#CCCCCC] rounded-xl text-sm font-mono"
          />
        </div>
        <div>
          <label className="block text-[11px] font-bold uppercase text-[#1B2A4A] mb-1">
            Reason
          </label>
          <input
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Reason for blocking"
            className="w-full px-3 py-2 bg-white border border-[#CCCCCC] rounded-xl text-sm"
          />
        </div>
        <div className="flex items-end">
          <button
            type="submit"
            disabled={submitting}
            className="w-full sm:w-auto px-4 py-2 bg-[#DC2626] hover:bg-[#B91C1C] text-white font-bold text-xs rounded-xl cursor-pointer disabled:opacity-50"
          >
            {submitting ? 'Blocking...' : 'Block MAC'}
          </button>
        </div>
      </form>

      <div className="bg-white border border-[#D4D4D4] rounded-xl overflow-hidden">
        <div className="w-full overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm min-w-[520px]">
            <thead>
              <tr className="bg-[#F2F2F2] border-b border-[#D4D4D4] text-[#1B2A4A] text-xs font-bold">
                <th className="py-3 px-4">MAC Address</th>
                <th className="py-3 px-4">Reason</th>
                <th className="py-3 px-4">Blocked At</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E5E5]">
              {loading ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-xs text-[#555555]">
                    Loading blocked MACs...
                  </td>
                </tr>
              ) : blocks.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-xs text-[#555555]">
                    No MAC addresses are currently blocked.
                  </td>
                </tr>
              ) : (
                blocks.map((b) => (
                  <tr key={b.mac}>
                    <td className="py-3 px-4 font-mono font-semibold text-[#1B2A4A]">
                      {b.mac}
                    </td>
                    <td className="py-3 px-4 text-[#222222]">{b.reason || '—'}</td>
                    <td className="py-3 px-4 font-mono tabular-nums text-xs text-[#555555]">
                      {formatDateTime(b.created_at)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleUnblock(b.mac)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#1B2A4A] hover:bg-[#3D1152] text-white text-xs font-bold rounded-lg whitespace-nowrap cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        Unblock
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// f) POINTS SUMMARY
// ============================================================================
export const AdminPointsSummarySection: React.FC<{ onGoToUsers: () => void }> = ({
  onGoToUsers,
}) => {
  const [summary, setSummary] = useState<AdminPointsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiAdminGetPointsSummary();
      setSummary(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not fetch points summary.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-5 min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold font-display text-[#1B2A4A] flex items-center gap-2">
            <Coins className="w-5 h-5 text-[#3D1152]" />
            Points Summary
          </h2>
          <p className="text-xs text-[#555555]">
            Total loyalty points across all accounts (1 point = ₦1). To inspect or adjust a
            user&apos;s points, open their record in Users.
          </p>
        </div>
        <button
          type="button"
          onClick={onGoToUsers}
          className="px-4 py-2 bg-[#3D1152] hover:bg-[#1B2A4A] text-white text-xs font-bold rounded-xl whitespace-nowrap shrink-0 cursor-pointer"
        >
          Manage user points
        </button>
      </div>

      {error && (
        <div className="p-3 bg-[#F2F2F2] border-2 border-[#1B2A4A] rounded-xl text-xs text-[#222222] flex items-center gap-2 font-semibold">
          <AlertCircle className="w-4 h-4 text-[#1B2A4A] shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="bg-white border border-[#D4D4D4] rounded-xl p-8 text-center text-xs text-[#555555]">
          Loading points summary...
        </div>
      ) : summary ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-white border border-[#D4D4D4] rounded-xl p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-[#555555]">
              Total Points Held
            </p>
            <p className="text-3xl font-bold font-display text-[#3D1152] tabular-nums mt-1">
              {summary.total_points.toLocaleString()} pts
            </p>
            <p className="text-xs text-[#555555] mt-1 font-mono tabular-nums">
              Equivalent value: ₦{summary.total_points.toLocaleString()}
            </p>
          </div>

          <div className="bg-white border border-[#D4D4D4] rounded-xl p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-[#555555]">
              Accounts With Points
            </p>
            <p className="text-3xl font-bold font-display text-[#1B2A4A] tabular-nums mt-1">
              {summary.accounts_with_points.toLocaleString()}
            </p>
            <p className="text-xs text-[#555555] mt-1">
              Active balances above zero
            </p>
          </div>
        </div>
      ) : null}
    </div>
  );
};

// ============================================================================
// g) PAYMENTS
// ============================================================================
export const AdminPaymentsSection: React.FC = () => {
  const [statusFilter, setStatusFilter] = useState<'' | 'pending' | 'success' | 'failed'>('');
  const [payments, setPayments] = useState<AdminPaymentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [refundingRef, setRefundingRef] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await apiAdminListPayments(statusFilter || undefined);
      setPayments(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load payments.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const handleMarkRefunded = async (payment: AdminPaymentItem) => {
    const confirmed = window.confirm(
      `Mark payment ${payment.reference} (₦${payment.amount_naira.toLocaleString()}) as refunded in the portal?\n\nNote: This records the refund in the portal only. Actual money must be returned through Paystack.`
    );
    if (!confirmed) return;

    setRefundingRef(payment.reference);
    setError(null);
    setSuccess(null);
    try {
      await apiAdminRefundPayment(payment.reference);
      setPayments((prev) =>
        prev.map((p) => (p.reference === payment.reference ? { ...p, refunded: true } : p))
      );
      setSuccess(
        `Payment ${payment.reference} marked refunded in portal. Remember to process the actual refund in Paystack if not already done.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not mark payment as refunded.');
    } finally {
      setRefundingRef(null);
    }
  };

  return (
    <div className="space-y-5 min-w-0">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold font-display text-[#1B2A4A] flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-[#3D1152]" />
            Payments
          </h2>
          <p className="text-xs text-[#555555]">
            Marking a payment refunded updates portal records only; actual funds must be returned
            through Paystack.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#F2F2F2] border border-[#D4D4D4] rounded-xl self-start">
          {(['', 'pending', 'success', 'failed'] as const).map((st) => (
            <button
              key={st || 'all'}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg capitalize whitespace-nowrap cursor-pointer ${
                statusFilter === st
                  ? 'bg-[#3D1152] text-white'
                  : 'text-[#555555] hover:text-[#1B2A4A]'
              }`}
            >
              {st || 'All'}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="p-3 bg-[#F2F2F2] border-2 border-[#1B2A4A] rounded-xl text-xs text-[#222222] flex items-center gap-2 font-semibold">
          <AlertCircle className="w-4 h-4 text-[#1B2A4A] shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {success && (
        <div className="p-3 bg-[#F2F2F2] border border-[#3D1152] rounded-xl text-xs text-[#222222] flex items-center gap-2 font-semibold">
          <CheckCircle2 className="w-4 h-4 text-[#3D1152] shrink-0" />
          <span>{success}</span>
        </div>
      )}

      <div className="bg-white border border-[#D4D4D4] rounded-xl overflow-hidden">
        <div className="w-full overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm min-w-[760px]">
            <thead>
              <tr className="bg-[#F2F2F2] border-b border-[#D4D4D4] text-[#1B2A4A] text-xs font-bold">
                <th className="py-3 px-4">Reference</th>
                <th className="py-3 px-4">Email</th>
                <th className="py-3 px-4">Plan</th>
                <th className="py-3 px-4 text-right">Amount (₦)</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Paid</th>
                <th className="py-3 px-4">Refunded</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E5E5]">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-xs text-[#555555]">
                    Loading payments...
                  </td>
                </tr>
              ) : payments.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-xs text-[#555555]">
                    No payments found for this filter.
                  </td>
                </tr>
              ) : (
                payments.map((p) => {
                  const isSuccess = p.status.toLowerCase() === 'success';
                  return (
                    <tr key={p.reference}>
                      <td className="py-3 px-4 font-mono text-xs text-[#1B2A4A]">
                        {p.reference}
                      </td>
                      <td className="py-3 px-4 text-[#222222]">{p.email}</td>
                      <td className="py-3 px-4 text-[#222222]">{p.plan}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-[#1B2A4A]">
                        ₦{p.amount_naira.toLocaleString()}
                      </td>
                      <td className="py-3 px-4 capitalize font-semibold">
                        <span
                          className={
                            isSuccess
                              ? 'text-[#16A34A]'
                              : p.status.toLowerCase() === 'failed'
                                ? 'text-[#DC2626]'
                                : 'text-[#D97706]'
                          }
                        >
                          {p.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-xs text-[#555555]">
                        {formatDateTime(p.paid_at)}
                      </td>
                      <td className="py-3 px-4 text-xs font-semibold">
                        {p.refunded ? 'Yes (Portal)' : 'No'}
                      </td>
                      <td className="py-3 px-4 text-right">
                        {isSuccess && !p.refunded ? (
                          <button
                            type="button"
                            disabled={refundingRef === p.reference}
                            onClick={() => handleMarkRefunded(p)}
                            title="Records refund in portal only; actual money must be returned through Paystack"
                            className="px-3 py-1.5 bg-[#F0A030] hover:bg-[#3D1152] text-[#222222] hover:text-white text-xs font-bold rounded-lg whitespace-nowrap cursor-pointer disabled:opacity-50"
                          >
                            {refundingRef === p.reference ? 'Saving...' : 'Mark refunded'}
                          </button>
                        ) : (
                          <span className="text-xs text-[#888888]">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// h) PLANS
// ============================================================================
interface PlanDraft {
  title: string;
  duration_hours: string;
  price_naira: string;
  speed_limit_mbps: string;
  points_award: string;
  points_cost: string;
  device_count: string;
  on_sale: boolean;
}

export const AdminPlansSection: React.FC = () => {
  const [plans, setPlans] = useState<AdminPlanItem[]>([]);
  const [drafts, setDrafts] = useState<Record<string, PlanDraft>>({});
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [planPendingDelete, setPlanPendingDelete] = useState<AdminPlanItem | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Create plan form state
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [creatingPlan, setCreatingPlan] = useState(false);
  const [newPlanId, setNewPlanId] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newDurationHours, setNewDurationHours] = useState('24');
  const [newPriceNaira, setNewPriceNaira] = useState('');
  const [newDeviceCount, setNewDeviceCount] = useState('1');
  const [newSpeedLimit, setNewSpeedLimit] = useState('');
  const [newPointsAward, setNewPointsAward] = useState('0');
  const [newPointsCost, setNewPointsCost] = useState('');
  const [newIsActive, setNewIsActive] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await apiAdminListPlans();
      setPlans(list);
      const nextDrafts: Record<string, PlanDraft> = {};
      for (const p of list) {
        nextDrafts[p.id] = {
          title: p.title,
          duration_hours: String(p.duration_hours),
          price_naira: String(p.price_naira),
          speed_limit_mbps:
            p.speed_limit_mbps === null ? '' : String(p.speed_limit_mbps),
          points_award: String(p.points_award),
          points_cost: p.points_cost === null ? '' : String(p.points_cost),
          device_count: String(p.device_count >= 1 ? p.device_count : 1),
          on_sale: p.on_sale,
        };
      }
      setDrafts(nextDrafts);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load plans.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreatePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const idTrimmed = newPlanId.trim();
    const titleTrimmed = newTitle.trim();
    const durationNum = Number(newDurationHours);
    const priceNum = Number(newPriceNaira);
    const deviceCountNum = Number(newDeviceCount);
    const pointsAwardNum = newPointsAward.trim() === '' ? 0 : Number(newPointsAward);
    const speedNum = newSpeedLimit.trim() === '' ? null : Number(newSpeedLimit);
    const pointsCostNum = newPointsCost.trim() === '' ? null : Number(newPointsCost);

    if (!/^[a-z][a-z0-9_]{2,29}$/.test(idTrimmed)) {
      setError('Plan ID must be 3–30 characters: start with a lowercase letter, using lowercase letters, numbers, or underscores.');
      return;
    }
    if (titleTrimmed.length < 2 || titleTrimmed.length > 100) {
      setError('Title must be 2–100 characters.');
      return;
    }
    if (!Number.isInteger(durationNum) || durationNum < 1 || durationNum > 8760) {
      setError('Duration must be a whole number of hours (1 to 8760).');
      return;
    }
    if (newPriceNaira.trim() === '' || !Number.isFinite(priceNum) || priceNum < 0) {
      setError('Price must be a valid non-negative number.');
      return;
    }
    if (!Number.isInteger(deviceCountNum) || deviceCountNum < 1 || deviceCountNum > 50) {
      setError('Devices covered must be a whole number between 1 and 50.');
      return;
    }
    if (!Number.isInteger(pointsAwardNum) || pointsAwardNum < 0) {
      setError('Points earned must be a non-negative whole number.');
      return;
    }
    if (speedNum !== null && (!Number.isInteger(speedNum) || speedNum < 1 || speedNum > 10000)) {
      setError('Speed limit must be a positive whole number or blank.');
      return;
    }
    if (pointsCostNum !== null && (!Number.isInteger(pointsCostNum) || pointsCostNum < 0)) {
      setError('Points to buy must be a non-negative whole number or blank.');
      return;
    }

    setCreatingPlan(true);
    try {
      await apiAdminCreatePlan({
        id: idTrimmed,
        title: titleTrimmed,
        duration_hours: durationNum,
        price_kobo: Math.round(priceNum * 100),
        speed_limit_mbps: speedNum,
        points_award: pointsAwardNum,
        points_cost: pointsCostNum,
        device_count: deviceCountNum,
        is_active: newIsActive,
      });
      setSuccess(`Created plan "${titleTrimmed}".`);
      setNewPlanId('');
      setNewTitle('');
      setNewDurationHours('24');
      setNewPriceNaira('');
      setNewDeviceCount('1');
      setNewSpeedLimit('');
      setNewPointsAward('0');
      setNewPointsCost('');
      setNewIsActive(true);
      setShowCreateForm(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create plan.');
    } finally {
      setCreatingPlan(false);
    }
  };

  const handleSavePlan = async (plan: AdminPlanItem) => {
    const draft = drafts[plan.id];
    if (!draft) return;
    setError(null);
    setSuccess(null);

    const trimmedTitle = draft.title.trim();
    if (!trimmedTitle) {
      setError(`Title cannot be empty for plan ${plan.id}.`);
      return;
    }
    if (draft.duration_hours.trim() === '') {
      setError(`Duration cannot be empty for ${trimmedTitle}.`);
      return;
    }
    if (draft.price_naira.trim() === '') {
      setError(`Price cannot be empty for ${trimmedTitle}.`);
      return;
    }
    if (draft.points_award.trim() === '') {
      setError(`Points earned cannot be empty for ${trimmedTitle}.`);
      return;
    }
    if (draft.device_count.trim() === '') {
      setError(`Devices covered cannot be empty for ${trimmedTitle}.`);
      return;
    }

    const durationNum = Number(draft.duration_hours);
    const priceNum = Number(draft.price_naira);
    const pointsAwardNum = Number(draft.points_award);
    const deviceCountNum = Number(draft.device_count);
    const speedNum =
      draft.speed_limit_mbps.trim() === '' ? null : Number(draft.speed_limit_mbps);
    const pointsCostNum =
      draft.points_cost.trim() === '' ? null : Number(draft.points_cost);

    if (!Number.isInteger(durationNum) || durationNum < 1 || durationNum > 8760) {
      setError('Duration must be a whole number of hours (1 to 8760).');
      return;
    }
    if (!Number.isFinite(priceNum) || priceNum < 0) {
      setError('Price must be a valid non-negative number.');
      return;
    }
    if (!Number.isInteger(deviceCountNum) || deviceCountNum < 1 || deviceCountNum > 50) {
      setError('Devices covered must be a whole number between 1 and 50.');
      return;
    }
    if (!Number.isInteger(pointsAwardNum) || pointsAwardNum < 0) {
      setError('Points earned must be a valid non-negative whole number.');
      return;
    }
    if (speedNum !== null && (!Number.isFinite(speedNum) || speedNum <= 0)) {
      setError('Speed limit must be a positive number or blank.');
      return;
    }
    if (pointsCostNum !== null && (!Number.isInteger(pointsCostNum) || pointsCostNum <= 0)) {
      setError('Points to buy must be a positive whole number or blank.');
      return;
    }

    const patchPayload: Record<string, string | number | boolean | null> = {};
    if (trimmedTitle !== plan.title) patchPayload.title = trimmedTitle;
    if (durationNum !== plan.duration_hours) patchPayload.duration_hours = durationNum;
    if (priceNum !== plan.price_naira) patchPayload.price_kobo = Math.round(priceNum * 100);
    if (speedNum !== plan.speed_limit_mbps) patchPayload.speed_limit_mbps = speedNum;
    if (pointsAwardNum !== plan.points_award) patchPayload.points_award = pointsAwardNum;
    if (pointsCostNum !== plan.points_cost) patchPayload.points_cost = pointsCostNum;
    if (deviceCountNum !== plan.device_count) patchPayload.device_count = deviceCountNum;
    if (draft.on_sale !== plan.on_sale) {
      patchPayload[plan.saleFieldKey] = draft.on_sale;
    }

    if (Object.keys(patchPayload).length === 0) {
      setSuccess(`No changes to save for ${plan.title}.`);
      return;
    }

    setSavingId(plan.id);
    try {
      await apiAdminPatchPlan(plan.id, patchPayload);
      setSuccess(`Updated ${trimmedTitle}.`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update plan.');
    } finally {
      setSavingId(null);
    }
  };

  const handleConfirmDeletePlan = async () => {
    if (!planPendingDelete) return;
    const targetPlan = planPendingDelete;
    setError(null);
    setSuccess(null);
    setDeletingId(targetPlan.id);

    try {
      await apiAdminDeletePlan(targetPlan.id);
      setPlans((prev) => prev.filter((item) => item.id !== targetPlan.id));
      setDrafts((prev) => {
        const next = { ...prev };
        delete next[targetPlan.id];
        return next;
      });
      setPlanPendingDelete(null);
      setSuccess('Plan deleted.');
    } catch (err) {
      setPlanPendingDelete(null);
      if (err instanceof ApiError && err.status === 404) {
        setError('Plan not found.');
        await load();
      } else {
        setError(err instanceof Error ? err.message : 'Could not delete plan.');
      }
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-5 min-w-0">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold font-display text-[#1B2A4A] flex items-center gap-2">
            <Layers className="w-5 h-5 text-[#3D1152]" />
            Plans
          </h2>
          <p className="text-xs text-[#555555]">
            Create plans or edit titles, pricing, devices covered, speed limits, points rewards, and sale availability.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setShowCreateForm((prev) => !prev);
            setError(null);
          }}
          className="px-4 py-2 bg-[#F0A030] hover:bg-[#3D1152] text-[#222222] hover:text-white text-xs font-bold rounded-xl transition-colors cursor-pointer inline-flex items-center gap-1.5 self-start sm:self-auto shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>{showCreateForm ? 'Cancel New Plan' : 'Create Plan'}</span>
        </button>
      </div>

      {error && (
        <div className="p-3 bg-[#F2F2F2] border-2 border-[#1B2A4A] rounded-xl text-xs text-[#222222] flex items-center gap-2 font-semibold">
          <AlertCircle className="w-4 h-4 text-[#1B2A4A] shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {success && (
        <div className="p-3 bg-[#F2F2F2] border border-[#3D1152] rounded-xl text-xs text-[#222222] flex items-center gap-2 font-semibold">
          <CheckCircle2 className="w-4 h-4 text-[#3D1152] shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {showCreateForm && (
        <form
          onSubmit={handleCreatePlan}
          className="bg-white border border-[#D4D4D4] rounded-xl p-4 sm:p-5 space-y-4"
        >
          <div className="flex items-center justify-between pb-2 border-b border-[#E5E5E5]">
            <h3 className="text-sm font-bold text-[#1B2A4A]">Create New Plan</h3>
            <span className="text-[11px] text-[#555555]">ID cannot be changed later</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div>
              <label
                htmlFor="new-plan-id"
                className="block font-bold text-[#1B2A4A] mb-1"
              >
                Plan ID
              </label>
              <input
                id="new-plan-id"
                type="text"
                required
                value={newPlanId}
                onChange={(e) => setNewPlanId(e.target.value)}
                placeholder="e.g. family_week"
                className="w-full px-3 py-2 bg-white border border-[#CCCCCC] rounded-lg font-mono text-xs"
              />
            </div>

            <div>
              <label
                htmlFor="new-plan-title"
                className="block font-bold text-[#1B2A4A] mb-1"
              >
                Title
              </label>
              <input
                id="new-plan-title"
                type="text"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g. Family Weekly"
                className="w-full px-3 py-2 bg-white border border-[#CCCCCC] rounded-lg text-xs"
              />
            </div>

            <div>
              <label
                htmlFor="new-plan-duration"
                className="block font-bold text-[#1B2A4A] mb-1"
              >
                Duration (Hours)
              </label>
              <input
                id="new-plan-duration"
                type="number"
                min={1}
                max={8760}
                step={1}
                required
                value={newDurationHours}
                onChange={(e) => setNewDurationHours(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-[#CCCCCC] rounded-lg font-mono text-xs"
              />
            </div>

            <div>
              <label
                htmlFor="new-plan-price"
                className="block font-bold text-[#1B2A4A] mb-1"
              >
                Price (₦)
              </label>
              <input
                id="new-plan-price"
                type="number"
                min={0}
                required
                value={newPriceNaira}
                onChange={(e) => setNewPriceNaira(e.target.value)}
                placeholder="e.g. 2500"
                className="w-full px-3 py-2 bg-white border border-[#CCCCCC] rounded-lg font-mono text-xs"
              />
            </div>

            <div>
              <label
                htmlFor="new-plan-device-count"
                className="block font-bold text-[#1B2A4A] mb-1"
              >
                Devices covered
              </label>
              <input
                id="new-plan-device-count"
                type="number"
                min={1}
                max={50}
                required
                value={newDeviceCount}
                onChange={(e) => setNewDeviceCount(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-[#CCCCCC] rounded-lg font-mono text-xs"
              />
            </div>

            <div>
              <label
                htmlFor="new-plan-speed"
                className="block font-bold text-[#1B2A4A] mb-1"
              >
                Speed (Mbps)
              </label>
              <input
                id="new-plan-speed"
                type="number"
                min={1}
                max={10000}
                value={newSpeedLimit}
                onChange={(e) => setNewSpeedLimit(e.target.value)}
                placeholder="Unlimited"
                className="w-full px-3 py-2 bg-white border border-[#CCCCCC] rounded-lg font-mono text-xs"
              />
            </div>

            <div>
              <label
                htmlFor="new-plan-points-award"
                className="block font-bold text-[#1B2A4A] mb-1"
              >
                Points Earned
              </label>
              <input
                id="new-plan-points-award"
                type="number"
                min={0}
                value={newPointsAward}
                onChange={(e) => setNewPointsAward(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-[#CCCCCC] rounded-lg font-mono text-xs"
              />
            </div>

            <div>
              <label
                htmlFor="new-plan-points-cost"
                className="block font-bold text-[#1B2A4A] mb-1"
              >
                Points to Buy
              </label>
              <input
                id="new-plan-points-cost"
                type="number"
                min={0}
                value={newPointsCost}
                onChange={(e) => setNewPointsCost(e.target.value)}
                placeholder="Cash only"
                className="w-full px-3 py-2 bg-white border border-[#CCCCCC] rounded-lg font-mono text-xs"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#1B2A4A] cursor-pointer">
              <input
                type="checkbox"
                checked={newIsActive}
                onChange={(e) => setNewIsActive(e.target.checked)}
              />
              <span>On Sale (active on storefront)</span>
            </label>

            <button
              type="submit"
              disabled={creatingPlan}
              className="px-4 py-2 bg-[#3D1152] hover:bg-[#1B2A4A] text-white text-xs font-bold rounded-lg cursor-pointer disabled:opacity-50"
            >
              {creatingPlan ? 'Creating...' : 'Create Plan'}
            </button>
          </div>
        </form>
      )}

      {/* Mobile Cards (< sm) */}
      <div className="sm:hidden space-y-3">
        {loading ? (
          <div className="bg-white border border-[#D4D4D4] rounded-xl py-8 text-center text-xs text-[#555555]">
            Loading plans...
          </div>
        ) : (
          plans.map((p) => {
            const d = drafts[p.id];
            if (!d) return null;
            return (
              <div
                key={p.id}
                className="bg-white border border-[#D4D4D4] rounded-xl p-4 space-y-3 text-xs"
              >
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E5E5E5]">
                  <span className="font-mono font-bold text-[#3D1152]">{p.id}</span>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer font-semibold text-[#1B2A4A]">
                    <input
                      type="checkbox"
                      checked={d.on_sale}
                      onChange={(e) =>
                        setDrafts((prev) => ({
                          ...prev,
                          [p.id]: { ...d, on_sale: e.target.checked },
                        }))
                      }
                    />
                    <span>On Sale: {d.on_sale ? 'Yes' : 'No'}</span>
                  </label>
                </div>

                <div>
                  <label className="block font-bold text-[#1B2A4A] mb-1">Title</label>
                  <input
                    type="text"
                    value={d.title}
                    onChange={(e) =>
                      setDrafts((prev) => ({
                        ...prev,
                        [p.id]: { ...d, title: e.target.value },
                      }))
                    }
                    className="w-full px-2.5 py-1.5 bg-white border border-[#CCCCCC] rounded-lg text-xs"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block font-bold text-[#1B2A4A] mb-1">
                      Duration (Hours)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={8760}
                      step={1}
                      value={d.duration_hours}
                      onChange={(e) =>
                        setDrafts((prev) => ({
                          ...prev,
                          [p.id]: { ...d, duration_hours: e.target.value },
                        }))
                      }
                      className="w-full px-2.5 py-1.5 bg-white border border-[#CCCCCC] rounded-lg text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-[#1B2A4A] mb-1">Price (₦)</label>
                    <input
                      type="number"
                      min={0}
                      value={d.price_naira}
                      onChange={(e) =>
                        setDrafts((prev) => ({
                          ...prev,
                          [p.id]: { ...d, price_naira: e.target.value },
                        }))
                      }
                      className="w-full px-2.5 py-1.5 bg-white border border-[#CCCCCC] rounded-lg text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-[#1B2A4A] mb-1">
                      Devices covered
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={50}
                      value={d.device_count}
                      onChange={(e) =>
                        setDrafts((prev) => ({
                          ...prev,
                          [p.id]: { ...d, device_count: e.target.value },
                        }))
                      }
                      className="w-full px-2.5 py-1.5 bg-white border border-[#CCCCCC] rounded-lg text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-[#1B2A4A] mb-1">
                      Speed (Mbps)
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={d.speed_limit_mbps}
                      placeholder="Unlimited"
                      onChange={(e) =>
                        setDrafts((prev) => ({
                          ...prev,
                          [p.id]: { ...d, speed_limit_mbps: e.target.value },
                        }))
                      }
                      className="w-full px-2.5 py-1.5 bg-white border border-[#CCCCCC] rounded-lg text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-[#1B2A4A] mb-1">
                      Points Earned
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={d.points_award}
                      onChange={(e) =>
                        setDrafts((prev) => ({
                          ...prev,
                          [p.id]: { ...d, points_award: e.target.value },
                        }))
                      }
                      className="w-full px-2.5 py-1.5 bg-white border border-[#CCCCCC] rounded-lg text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-[#1B2A4A] mb-1">
                      Points to Buy
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={d.points_cost}
                      placeholder="Cash only"
                      onChange={(e) =>
                        setDrafts((prev) => ({
                          ...prev,
                          [p.id]: { ...d, points_cost: e.target.value },
                        }))
                      }
                      className="w-full px-2.5 py-1.5 bg-white border border-[#CCCCCC] rounded-lg text-xs font-mono"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    disabled={savingId === p.id || deletingId === p.id}
                    onClick={() => handleSavePlan(p)}
                    className="flex-1 px-3 py-2 bg-[#3D1152] hover:bg-[#1B2A4A] text-white font-bold rounded-lg cursor-pointer disabled:opacity-50"
                  >
                    {savingId === p.id ? 'Saving...' : 'Save'}
                  </button>
                  <button
                    type="button"
                    disabled={savingId === p.id || deletingId === p.id}
                    onClick={() => {
                      setError(null);
                      setSuccess(null);
                      setPlanPendingDelete(p);
                    }}
                    className="px-3 py-2 bg-white hover:bg-[#F4364A] text-[#F4364A] hover:text-white border border-[#F4364A] font-bold rounded-lg cursor-pointer disabled:opacity-50 inline-flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Tablet / Desktop Table (>= sm) */}
      <div className="hidden sm:block bg-white border border-[#D4D4D4] rounded-xl overflow-hidden">
        <div className="w-full overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs min-w-[1040px]">
            <thead>
              <tr className="bg-[#F2F2F2] border-b border-[#D4D4D4] text-[#1B2A4A] font-bold">
                <th className="py-3 px-3">Title</th>
                <th className="py-3 px-3">Duration (Hours)</th>
                <th className="py-3 px-3">Price (₦)</th>
                <th className="py-3 px-3">Devices covered</th>
                <th className="py-3 px-3">Speed (Mbps)</th>
                <th className="py-3 px-3">Points Earned</th>
                <th className="py-3 px-3">Points to Buy</th>
                <th className="py-3 px-3">On Sale</th>
                <th className="py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E5E5]">
              {loading ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-[#555555]">
                    Loading plans...
                  </td>
                </tr>
              ) : (
                plans.map((p) => {
                  const d = drafts[p.id];
                  if (!d) return null;
                  return (
                    <tr key={p.id}>
                      <td className="py-2.5 px-3">
                        <input
                          type="text"
                          value={d.title}
                          aria-label={`Title for ${p.title}`}
                          onChange={(e) =>
                            setDrafts((prev) => ({
                              ...prev,
                              [p.id]: { ...d, title: e.target.value },
                            }))
                          }
                          className="w-40 px-2.5 py-1.5 bg-white border border-[#CCCCCC] rounded-lg text-xs"
                        />
                      </td>
                      <td className="py-2.5 px-3">
                        <input
                          type="number"
                          min={1}
                          max={8760}
                          step={1}
                          value={d.duration_hours}
                          aria-label={`Duration hours for ${p.title}`}
                          onChange={(e) =>
                            setDrafts((prev) => ({
                              ...prev,
                              [p.id]: { ...d, duration_hours: e.target.value },
                            }))
                          }
                          className="w-24 px-2.5 py-1.5 bg-white border border-[#CCCCCC] rounded-lg text-xs font-mono"
                        />
                      </td>
                      <td className="py-2.5 px-3">
                        <input
                          type="number"
                          min={0}
                          value={d.price_naira}
                          aria-label={`Price for ${p.title}`}
                          onChange={(e) =>
                            setDrafts((prev) => ({
                              ...prev,
                              [p.id]: { ...d, price_naira: e.target.value },
                            }))
                          }
                          className="w-24 px-2.5 py-1.5 bg-white border border-[#CCCCCC] rounded-lg text-xs font-mono"
                        />
                      </td>
                      <td className="py-2.5 px-3">
                        <input
                          type="number"
                          min={1}
                          max={50}
                          value={d.device_count}
                          aria-label={`Devices covered for ${p.title}`}
                          onChange={(e) =>
                            setDrafts((prev) => ({
                              ...prev,
                              [p.id]: { ...d, device_count: e.target.value },
                            }))
                          }
                          className="w-20 px-2.5 py-1.5 bg-white border border-[#CCCCCC] rounded-lg text-xs font-mono"
                        />
                      </td>
                      <td className="py-2.5 px-3">
                        <input
                          type="number"
                          min={1}
                          value={d.speed_limit_mbps}
                          placeholder="Unlimited"
                          aria-label={`Speed limit for ${p.title}`}
                          onChange={(e) =>
                            setDrafts((prev) => ({
                              ...prev,
                              [p.id]: { ...d, speed_limit_mbps: e.target.value },
                            }))
                          }
                          className="w-24 px-2.5 py-1.5 bg-white border border-[#CCCCCC] rounded-lg text-xs font-mono"
                        />
                      </td>
                      <td className="py-2.5 px-3">
                        <input
                          type="number"
                          min={0}
                          value={d.points_award}
                          aria-label={`Points earned for ${p.title}`}
                          onChange={(e) =>
                            setDrafts((prev) => ({
                              ...prev,
                              [p.id]: { ...d, points_award: e.target.value },
                            }))
                          }
                          className="w-24 px-2.5 py-1.5 bg-white border border-[#CCCCCC] rounded-lg text-xs font-mono"
                        />
                      </td>
                      <td className="py-2.5 px-3">
                        <input
                          type="number"
                          min={1}
                          value={d.points_cost}
                          placeholder="Cash only"
                          aria-label={`Points to buy ${p.title}`}
                          onChange={(e) =>
                            setDrafts((prev) => ({
                              ...prev,
                              [p.id]: { ...d, points_cost: e.target.value },
                            }))
                          }
                          className="w-24 px-2.5 py-1.5 bg-white border border-[#CCCCCC] rounded-lg text-xs font-mono"
                        />
                      </td>
                      <td className="py-2.5 px-3">
                        <label className="inline-flex items-center gap-1.5 cursor-pointer font-semibold text-[#1B2A4A]">
                          <input
                            type="checkbox"
                            checked={d.on_sale}
                            onChange={(e) =>
                              setDrafts((prev) => ({
                                ...prev,
                                [p.id]: { ...d, on_sale: e.target.checked },
                              }))
                            }
                          />
                          {d.on_sale ? 'Yes' : 'No'}
                        </label>
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <div className="inline-flex items-center justify-end gap-2">
                          <button
                            type="button"
                            disabled={savingId === p.id || deletingId === p.id}
                            onClick={() => handleSavePlan(p)}
                            className="px-3 py-1.5 bg-[#3D1152] hover:bg-[#1B2A4A] text-white font-bold rounded-lg whitespace-nowrap cursor-pointer disabled:opacity-50"
                          >
                            {savingId === p.id ? 'Saving...' : 'Save'}
                          </button>
                          <button
                            type="button"
                            disabled={savingId === p.id || deletingId === p.id}
                            onClick={() => {
                              setError(null);
                              setSuccess(null);
                              setPlanPendingDelete(p);
                            }}
                            className="px-2.5 py-1.5 bg-white hover:bg-[#F4364A] text-[#F4364A] hover:text-white border border-[#F4364A] font-bold rounded-lg whitespace-nowrap cursor-pointer disabled:opacity-50 inline-flex items-center gap-1"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Delete Plan Confirmation Modal */}
      {planPendingDelete && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-plan-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1B2A4A]/70 backdrop-blur-xs animate-in fade-in duration-150"
        >
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full border border-[#D4D4D4] overflow-hidden text-[#222222]">
            <div className="bg-[#3D1152] text-white px-5 py-3.5 border-b border-[#2C0B3C] flex items-center justify-between gap-2">
              <h3 id="delete-plan-dialog-title" className="text-sm font-bold">
                Delete plan
              </h3>
              <button
                type="button"
                disabled={deletingId === planPendingDelete.id}
                onClick={() => setPlanPendingDelete(null)}
                className="text-white/80 hover:text-white p-1 rounded-lg cursor-pointer disabled:opacity-50"
                aria-label="Close dialog"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div className="p-3 bg-[#F2F2F2] border border-[#D4D4D4] rounded-xl text-xs">
                <p className="font-bold text-[#1B2A4A]">{planPendingDelete.title}</p>
                <p className="font-mono text-[#555555] mt-0.5">
                  ID: {planPendingDelete.id}
                </p>
              </div>
              <p className="text-sm text-[#222222] leading-relaxed font-medium">
                Delete this plan? This cannot be undone.
              </p>
              <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={deletingId === planPendingDelete.id}
                  onClick={() => setPlanPendingDelete(null)}
                  className="w-full sm:w-auto px-4 py-2.5 bg-white hover:bg-[#F2F2F2] text-[#1B2A4A] border border-[#CCCCCC] font-bold text-xs rounded-xl cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={deletingId === planPendingDelete.id}
                  onClick={handleConfirmDeletePlan}
                  className="w-full sm:w-auto px-4 py-2.5 bg-[#F4364A] hover:bg-[#3D1152] text-white font-bold text-xs rounded-xl cursor-pointer transition-colors disabled:opacity-50"
                >
                  {deletingId === planPendingDelete.id ? 'Deleting...' : 'Delete'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// i) ANNOUNCEMENTS
// ============================================================================
export const AdminAnnouncementsSection: React.FC = () => {
  const [items, setItems] = useState<AdminAnnouncementItem[]>([]);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const list = await apiAdminListAnnouncements();
      setItems(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load announcements.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const trimmed = message.trim();
    if (trimmed.length < 3 || trimmed.length > 300) {
      setError('Announcement message must be between 3 and 300 characters.');
      return;
    }

    setCreating(true);
    try {
      await apiAdminCreateAnnouncement(trimmed);
      setMessage('');
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not publish announcement.');
    } finally {
      setCreating(false);
    }
  };

  const handleToggle = async (item: AdminAnnouncementItem) => {
    setError(null);
    try {
      const updated = await apiAdminToggleAnnouncement(item.id, !item.active);
      setItems((prev) =>
        prev.map((a) =>
          a.id === item.id ? { ...a, active: updated.active ?? !item.active } : a
        )
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update announcement.');
    }
  };

  return (
    <div className="space-y-5 min-w-0">
      <div>
        <h2 className="text-xl font-bold font-display text-[#1B2A4A] flex items-center gap-2">
          <Megaphone className="w-5 h-5 text-[#3D1152]" />
          Announcements
        </h2>
        <p className="text-xs text-[#555555]">
          Active announcements appear publicly in a banner on the MAPOLY WiFi home page.
        </p>
      </div>

      {error && (
        <div className="p-3 bg-[#F2F2F2] border-2 border-[#1B2A4A] rounded-xl text-xs text-[#222222] flex items-center gap-2 font-semibold">
          <AlertCircle className="w-4 h-4 text-[#1B2A4A] shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form
        onSubmit={handleCreate}
        className="bg-white border border-[#D4D4D4] rounded-xl p-4 space-y-3"
      >
        <label className="block text-xs font-bold uppercase text-[#1B2A4A]">
          New Announcement (3–300 chars)
        </label>
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            minLength={3}
            maxLength={300}
            required
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="e.g. Scheduled WiFi maintenance tonight from 11:00 PM to 11:30 PM."
            className="flex-1 px-3 py-2 bg-white border border-[#CCCCCC] rounded-xl text-sm"
          />
          <button
            type="submit"
            disabled={creating}
            className="px-4 py-2 bg-[#3D1152] hover:bg-[#1B2A4A] text-white font-bold text-xs rounded-xl whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
          >
            {creating ? 'Posting...' : 'Post announcement'}
          </button>
        </div>
      </form>

      <div className="bg-white border border-[#D4D4D4] rounded-xl overflow-hidden">
        <div className="w-full overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm min-w-[560px]">
            <thead>
              <tr className="bg-[#F2F2F2] border-b border-[#D4D4D4] text-[#1B2A4A] text-xs font-bold">
                <th className="py-3 px-4">Message</th>
                <th className="py-3 px-4">Created</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Toggle</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E5E5]">
              {loading ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-xs text-[#555555]">
                    Loading announcements...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-xs text-[#555555]">
                    No announcements yet.
                  </td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr key={item.id}>
                    <td className="py-3 px-4 text-[#222222]">{item.message}</td>
                    <td className="py-3 px-4 font-mono tabular-nums text-xs text-[#555555]">
                      {formatDateTime(item.created_at)}
                    </td>
                    <td className="py-3 px-4 font-bold text-xs">
                      <span className={item.active ? 'text-[#16A34A]' : 'text-[#777777]'}>
                        {item.active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleToggle(item)}
                        className={`px-3 py-1.5 text-xs font-bold rounded-lg whitespace-nowrap cursor-pointer ${
                          item.active
                            ? 'bg-[#F2F2F2] hover:bg-[#E5E5E5] text-[#222222]'
                            : 'bg-[#3D1152] hover:bg-[#1B2A4A] text-white'
                        }`}
                      >
                        {item.active ? 'Turn off' : 'Turn on'}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// j) REPORTS
// ============================================================================
export const AdminReportsSection: React.FC = () => {
  const [days, setDays] = useState<1 | 7 | 30>(7);
  const [summary, setSummary] = useState<AdminReportsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    apiAdminGetReportsSummary(days)
      .then((data) => {
        if (active) setSummary(data);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Failed to load reports.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [days]);

  return (
    <div className="space-y-5 min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold font-display text-[#1B2A4A] flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-[#3D1152]" />
            Reports
          </h2>
          <p className="text-xs text-[#555555]">
            Portal revenue, user growth, and live campus device counts.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#F2F2F2] border border-[#D4D4D4] rounded-xl">
          {([1, 7, 30] as const).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDays(d)}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg whitespace-nowrap cursor-pointer ${
                days === d
                  ? 'bg-[#3D1152] text-white'
                  : 'text-[#555555] hover:text-[#1B2A4A]'
              }`}
            >
              {d === 1 ? '1 Day' : `${d} Days`}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="p-3 bg-[#F2F2F2] border-2 border-[#1B2A4A] rounded-xl text-xs text-[#222222] flex items-center gap-2 font-semibold">
          <AlertCircle className="w-4 h-4 text-[#1B2A4A] shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="bg-white border border-[#D4D4D4] rounded-xl p-8 text-center text-xs text-[#555555]">
          Loading summary cards...
        </div>
      ) : summary ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="bg-white border border-[#D4D4D4] rounded-xl p-5">
            <p className="text-xs font-bold uppercase text-[#555555]">
              Payments ({summary.days}d)
            </p>
            <p className="text-2xl font-bold font-display text-[#3D1152] tabular-nums mt-1">
              ₦{summary.payments_total_naira.toLocaleString()}
            </p>
            <p className="text-xs text-[#555555] font-mono tabular-nums mt-1">
              {summary.payments_count.toLocaleString()} successful payments
            </p>
          </div>

          <div className="bg-white border border-[#D4D4D4] rounded-xl p-5">
            <p className="text-xs font-bold uppercase text-[#555555]">
              New Users ({summary.days}d)
            </p>
            <p className="text-2xl font-bold font-display text-[#1B2A4A] tabular-nums mt-1">
              {summary.new_users.toLocaleString()}
            </p>
            <p className="text-xs text-[#555555] mt-1">Registrations in window</p>
          </div>

          <div className="bg-white border border-[#D4D4D4] rounded-xl p-5">
            <p className="text-xs font-bold uppercase text-[#555555]">Total Users</p>
            <p className="text-2xl font-bold font-display text-[#1B2A4A] tabular-nums mt-1">
              {summary.total_users.toLocaleString()}
            </p>
            <p className="text-xs text-[#555555] font-mono tabular-nums mt-1">
              Gated accounts: {summary.gated_users.toLocaleString()}
            </p>
          </div>

          <div className="bg-white border border-[#D4D4D4] rounded-xl p-5">
            <p className="text-xs font-bold uppercase text-[#555555]">
              Devices Seen (Last 15 Mins)
            </p>
            <p className="text-2xl font-bold font-display text-[#1B2A4A] tabular-nums mt-1">
              {summary.devices_seen_last_15_mins.toLocaleString()}
            </p>
            <p className="text-xs text-[#555555] mt-1">Recent portal/gateway activity</p>
          </div>

          <div className="bg-white border border-[#D4D4D4] rounded-xl p-5">
            <p className="text-xs font-bold uppercase text-[#555555]">
              Devices Connected Now
            </p>
            <p className="text-2xl font-bold font-display text-[#3D1152] tabular-nums mt-1">
              {summary.devices_connected_now.toLocaleString()}
            </p>
            <p className="text-xs text-[#555555] mt-1">Active online hotspot sessions</p>
          </div>
        </div>
      ) : null}
    </div>
  );
};

// ============================================================================
// k) AUDIT
// ============================================================================
export const AdminAuditSection: React.FC = () => {
  const [subTab, setSubTab] = useState<'actions' | 'logins'>('actions');
  const [actions, setActions] = useState<AdminAuditActionItem[]>([]);
  const [logins, setLogins] = useState<AdminLoginAuditItem[]>([]);
  const [userIdFilter, setUserIdFilter] = useState('');
  const [macFilter, setMacFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadActions = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await apiAdminListAudit();
      setActions(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load audit log.');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadLogins = useCallback(
    async (opts?: { user_id?: string; mac?: string }) => {
      setLoading(true);
      setError(null);
      try {
        const list = await apiAdminListLoginAudit(opts);
        setLogins(list);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load sign-in log.');
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    if (subTab === 'actions') {
      loadActions();
    } else {
      loadLogins({ user_id: userIdFilter, mac: macFilter });
    }
  }, [subTab, loadActions, loadLogins]);

  const handleLoginFilterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadLogins({ user_id: userIdFilter, mac: macFilter });
  };

  return (
    <div className="space-y-5 min-w-0">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold font-display text-[#1B2A4A] flex items-center gap-2">
            <FileText className="w-5 h-5 text-[#3D1152]" />
            Audit Logs
          </h2>
          <p className="text-xs text-[#555555]">
            Review admin actions and portal sign-in attempts.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#F2F2F2] border border-[#D4D4D4] rounded-xl self-start">
          <button
            type="button"
            onClick={() => setSubTab('actions')}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg whitespace-nowrap cursor-pointer ${
              subTab === 'actions'
                ? 'bg-[#3D1152] text-white'
                : 'text-[#555555] hover:text-[#1B2A4A]'
            }`}
          >
            Admin Actions
          </button>
          <button
            type="button"
            onClick={() => setSubTab('logins')}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg whitespace-nowrap cursor-pointer ${
              subTab === 'logins'
                ? 'bg-[#3D1152] text-white'
                : 'text-[#555555] hover:text-[#1B2A4A]'
            }`}
          >
            Sign-in Log
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 bg-[#F2F2F2] border-2 border-[#1B2A4A] rounded-xl text-xs text-[#222222] flex items-center gap-2 font-semibold">
          <AlertCircle className="w-4 h-4 text-[#1B2A4A] shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {subTab === 'actions' ? (
        <div className="bg-white border border-[#D4D4D4] rounded-xl overflow-hidden">
          <div className="w-full overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm min-w-[600px]">
              <thead>
                <tr className="bg-[#F2F2F2] border-b border-[#D4D4D4] text-[#1B2A4A] text-xs font-bold">
                  <th className="py-3 px-4">Who</th>
                  <th className="py-3 px-4">What</th>
                  <th className="py-3 px-4">Target</th>
                  <th className="py-3 px-4">When</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E5E5]">
                {loading ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-xs text-[#555555]">
                      Loading admin audit log...
                    </td>
                  </tr>
                ) : actions.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-xs text-[#555555]">
                      No admin audit records yet.
                    </td>
                  </tr>
                ) : (
                  actions.map((row, idx) => (
                    <tr key={row.id ?? idx}>
                      <td className="py-3 px-4 font-semibold text-[#1B2A4A]">{row.who}</td>
                      <td className="py-3 px-4 text-[#222222]">{row.what}</td>
                      <td className="py-3 px-4 font-mono text-xs text-[#555555]">
                        {row.target}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-xs text-[#555555]">
                        {formatDateTime(row.when)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <form
            onSubmit={handleLoginFilterSubmit}
            className="bg-white border border-[#D4D4D4] rounded-xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-3"
          >
            <div>
              <label className="block text-[11px] font-bold uppercase text-[#1B2A4A] mb-1">
                Filter User ID (Optional)
              </label>
              <input
                type="text"
                value={userIdFilter}
                onChange={(e) => setUserIdFilter(e.target.value)}
                placeholder="e.g. 42"
                className="w-full px-3 py-2 bg-white border border-[#CCCCCC] rounded-xl text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase text-[#1B2A4A] mb-1">
                Filter MAC (Optional)
              </label>
              <input
                type="text"
                value={macFilter}
                onChange={(e) => setMacFilter(e.target.value)}
                placeholder="AA:BB:CC:DD:EE:FF"
                className="w-full px-3 py-2 bg-white border border-[#CCCCCC] rounded-xl text-sm font-mono"
              />
            </div>
            <div className="flex items-end">
              <button
                type="submit"
                className="w-full sm:w-auto px-4 py-2 bg-[#3D1152] hover:bg-[#1B2A4A] text-white font-bold text-xs rounded-xl cursor-pointer"
              >
                Apply filter
              </button>
            </div>
          </form>

          <div className="bg-white border border-[#D4D4D4] rounded-xl overflow-hidden">
            <div className="w-full overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm min-w-[680px]">
                <thead>
                  <tr className="bg-[#F2F2F2] border-b border-[#D4D4D4] text-[#1B2A4A] text-xs font-bold">
                    <th className="py-3 px-4">User / Email</th>
                    <th className="py-3 px-4">MAC</th>
                    <th className="py-3 px-4">IP</th>
                    <th className="py-3 px-4">Outcome</th>
                    <th className="py-3 px-4">When</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E5E5]">
                  {loading ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-xs text-[#555555]">
                        Loading sign-in log...
                      </td>
                    </tr>
                  ) : logins.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-xs text-[#555555]">
                        No sign-in records found.
                      </td>
                    </tr>
                  ) : (
                    logins.map((row, idx) => (
                      <tr key={row.id ?? idx}>
                        <td className="py-3 px-4 text-[#1B2A4A] font-semibold">
                          {row.email || (row.user_id ? `User #${row.user_id}` : '—')}
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-[#222222]">
                          {row.mac || '—'}
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-[#555555]">
                          {row.ip || '—'}
                        </td>
                        <td className="py-3 px-4 text-xs font-bold">
                          {row.success === false ? (
                            <span className="text-[#DC2626]">
                              {row.reason || 'Failed'}
                            </span>
                          ) : (
                            <span className="text-[#16A34A]">
                              {row.reason || 'Success'}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 font-mono tabular-nums text-xs text-[#555555]">
                          {formatDateTime(row.when)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// ADMIN SETTINGS (Change password + Danger zone Reset database)
// ============================================================================
export const AdminSettingsSection: React.FC<{ onDatabaseReset?: () => void }> = ({
  onDatabaseReset,
}) => {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Danger zone: Reset database state
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [resetConfirmText, setResetConfirmText] = useState('');
  const [resettingDb, setResettingDb] = useState(false);
  const [resetModalError, setResetModalError] = useState<string | null>(null);
  const [resetSuccessMessage, setResetSuccessMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!currentPassword) {
      setError('Please enter your current password.');
      return;
    }
    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters long.');
      return;
    }
    if (newPassword === currentPassword) {
      setError('New password must differ from current password.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('New passwords do not match.');
      return;
    }

    setSaving(true);
    try {
      await apiUpdateMyPassword({
        current_password: currentPassword,
        new_password: newPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setSuccess('Your admin password has been updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update password.');
    } finally {
      setSaving(false);
    }
  };

  const handleOpenResetModal = () => {
    setResetConfirmText('');
    setResetModalError(null);
    setResetModalOpen(true);
  };

  const handleConfirmResetDatabase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (resetConfirmText !== 'RESET') return;

    setResettingDb(true);
    setResetModalError(null);
    setResetSuccessMessage(null);
    try {
      const res = await apiAdminResetDatabase();
      setResetModalOpen(false);
      setResetConfirmText('');
      setResetSuccessMessage(`Reset done. ${res.accounts_deleted} accounts deleted.`);
      onDatabaseReset?.();
    } catch (err) {
      setResetModalError(
        err instanceof Error ? err.message : 'Unable to reset database.'
      );
    } finally {
      setResettingDb(false);
    }
  };

  return (
    <div className="space-y-8 min-w-0 max-w-2xl">
      <div className="space-y-5">
        <div>
          <h2 className="text-xl font-bold font-display text-[#1B2A4A] flex items-center gap-2">
            <KeyRound className="w-5 h-5 text-[#3D1152]" />
            Settings
          </h2>
          <p className="text-xs text-[#555555]">
            Update your admin account password (minimum 8 characters).
          </p>
        </div>

        {error && (
          <div className="p-3 bg-[#F2F2F2] border-2 border-[#1B2A4A] rounded-xl text-xs text-[#222222] flex items-center gap-2 font-semibold">
            <AlertCircle className="w-4 h-4 text-[#1B2A4A] shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {success && (
          <div className="p-3 bg-[#F2F2F2] border border-[#3D1152] rounded-xl text-xs text-[#222222] flex items-center gap-2 font-semibold">
            <CheckCircle2 className="w-4 h-4 text-[#3D1152] shrink-0" />
            <span>{success}</span>
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="bg-white border border-[#D4D4D4] rounded-xl p-5 space-y-4"
        >
          <div>
            <label className="block text-xs font-bold uppercase text-[#1B2A4A] mb-1">
              Current Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#777777] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type={showCurrent ? 'text' : 'password'}
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full pl-9 pr-10 py-2 bg-white border border-[#CCCCCC] rounded-xl text-sm"
              />
              <button
                type="button"
                onClick={() => setShowCurrent((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#777777] cursor-pointer"
              >
                {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-[#1B2A4A] mb-1">
              New Password (8+ characters)
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#777777] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type={showNew ? 'text' : 'password'}
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full pl-9 pr-10 py-2 bg-white border border-[#CCCCCC] rounded-xl text-sm"
              />
              <button
                type="button"
                onClick={() => setShowNew((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#777777] cursor-pointer"
              >
                {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-[#1B2A4A] mb-1">
              Confirm New Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#777777] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type={showNew ? 'text' : 'password'}
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full pl-9 pr-3 py-2 bg-white border border-[#CCCCCC] rounded-xl text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2.5 bg-[#F0A030] hover:bg-[#3D1152] text-[#222222] hover:text-white font-bold text-xs rounded-xl cursor-pointer disabled:opacity-50"
          >
            {saving ? 'Updating...' : 'Change password'}
          </button>
        </form>
      </div>

      {/* Red Danger Zone: Reset Database */}
      <div className="p-5 bg-red-50 border border-red-200 rounded-xl space-y-4">
        <div className="flex items-start gap-2.5">
          <AlertTriangle className="w-5 h-5 text-red-700 shrink-0 mt-0.5" />
          <div className="space-y-1.5">
            <h3 className="text-sm font-bold text-red-800">Danger zone</h3>
            <p className="text-xs text-red-700 leading-relaxed">
              This deletes every account except admin accounts, along with their devices, points, sessions and RADIUS records. Plans, announcements, blocked devices and the audit log are kept. Payment records are kept but unlinked. This cannot be undone.
            </p>
          </div>
        </div>

        {resetSuccessMessage && (
          <div className="p-3 bg-white border border-[#3D1152] rounded-xl text-xs text-[#222222] flex items-center gap-2 font-semibold">
            <CheckCircle2 className="w-4 h-4 text-[#3D1152] shrink-0" />
            <span>{resetSuccessMessage}</span>
          </div>
        )}

        <div>
          <button
            type="button"
            onClick={handleOpenResetModal}
            className="px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white font-bold text-xs rounded-xl cursor-pointer"
          >
            Reset database
          </button>
        </div>
      </div>

      {/* Reset Database Confirmation Dialog */}
      {resetModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="reset-db-dialog-title"
            className="w-full max-w-md bg-white border border-red-200 rounded-2xl shadow-xl overflow-hidden"
          >
            <div className="bg-red-600 text-white px-5 py-4 flex items-center justify-between gap-3">
              <h3 id="reset-db-dialog-title" className="text-sm font-bold">
                Reset database
              </h3>
              <button
                type="button"
                onClick={() => setResetModalOpen(false)}
                className="p-1 text-white/85 hover:text-white cursor-pointer"
                aria-label="Close dialog"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmResetDatabase} className="p-5 space-y-4">
              <p className="text-xs sm:text-sm text-[#222222] leading-relaxed">
                This deletes every account except admin accounts, along with their devices, points, sessions and RADIUS records. Plans, announcements, blocked devices and the audit log are kept. Payment records are kept but unlinked. This cannot be undone.
              </p>

              {resetModalError && (
                <div className="p-3 bg-red-50 border border-red-300 rounded-xl text-xs text-red-800 flex items-start gap-2 font-semibold">
                  <AlertCircle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
                  <span>{resetModalError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-[#1B2A4A] mb-1.5">
                  Type <span className="font-mono text-red-700">RESET</span> to confirm
                </label>
                <input
                  type="text"
                  required
                  value={resetConfirmText}
                  onChange={(e) => setResetConfirmText(e.target.value)}
                  placeholder="RESET"
                  className="w-full px-3 py-2 bg-white border border-[#CCCCCC] rounded-xl text-sm font-mono text-[#222222] focus:outline-none focus:ring-2 focus:ring-red-600"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setResetModalOpen(false)}
                  disabled={resettingDb}
                  className="px-4 py-2 bg-[#F2F2F2] hover:bg-[#E5E5E5] text-[#222222] font-semibold text-xs rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={resettingDb || resetConfirmText !== 'RESET'}
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-bold text-xs rounded-xl cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {resettingDb ? 'Resetting...' : 'Reset'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
