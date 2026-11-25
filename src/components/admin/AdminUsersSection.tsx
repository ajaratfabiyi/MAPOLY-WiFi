import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Coins,
  Cpu,
  KeyRound,
  Laptop,
  Loader2,
  PowerOff,
  Search,
  Trash2,
  UserCheck,
  UserX,
  WifiOff,
  X,
} from 'lucide-react';
import {
  AdminDeviceItem,
  AdminPlanItem,
  AdminUserItem,
  AdminUserPointsResponse,
  apiAdminAdjustUserPoints,
  apiAdminDeleteDevice,
  apiAdminDeleteUser,
  apiAdminDisconnectDevice,
  apiAdminDisconnectUser,
  apiAdminGetUserDevices,
  apiAdminGetUserPoints,
  apiAdminGrantDevicePlan,
  apiAdminListPlans,
  apiAdminListUsers,
  apiAdminPatchUser,
  apiAdminResetUserPassword,
} from '../../lib/adminApi';

interface AdminUsersSectionProps {
  currentAdminId?: number;
  currentAdminEmail?: string;
}

const PAGE_LIMIT = 20;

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

export const AdminUsersSection: React.FC<AdminUsersSectionProps> = ({
  currentAdminId,
  currentAdminEmail,
}) => {
  const [query, setQuery] = useState('');
  const [appliedQuery, setAppliedQuery] = useState('');
  const [offset, setOffset] = useState(0);
  const [users, setUsers] = useState<AdminUserItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Detail state
  const [selectedUser, setSelectedUser] = useState<AdminUserItem | null>(null);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [detailSuccess, setDetailSuccess] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);

  // Max devices editor
  const [maxDevicesMode, setMaxDevicesMode] = useState<'unlimited' | 'limit'>('unlimited');
  const [maxDevicesInput, setMaxDevicesInput] = useState('2');

  // Reset password
  const [tempPassword, setTempPassword] = useState('');

  // Devices + plans
  const [devices, setDevices] = useState<AdminDeviceItem[]>([]);
  const [devicesLoading, setDevicesLoading] = useState(false);
  const [plans, setPlans] = useState<AdminPlanItem[]>([]);
  const [selectedPlanByDevice, setSelectedPlanByDevice] = useState<Record<number, string>>({});
  const [grantedExpiryByDevice, setGrantedExpiryByDevice] = useState<Record<number, string>>({});

  // Points
  const [pointsData, setPointsData] = useState<AdminUserPointsResponse | null>(null);
  const [pointsLoading, setPointsLoading] = useState(false);
  const [pointsDelta, setPointsDelta] = useState('');
  const [pointsReason, setPointsReason] = useState('');

  // Danger zone: Delete account confirmation modal
  const [accountDeletedMessage, setAccountDeletedMessage] = useState<string | null>(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteConfirmEmail, setDeleteConfirmEmail] = useState('');
  const [deleteModalError, setDeleteModalError] = useState<string | null>(null);
  const [deletingAccount, setDeletingAccount] = useState(false);

  const isAdminAccount = (user: AdminUserItem): boolean =>
    Boolean(user.is_admin || user.user_type.toLowerCase() === 'admin');

  const isOwnAccount = (user: AdminUserItem): boolean => {
    if (typeof currentAdminId === 'number' && user.id === currentAdminId) return true;
    if (
      currentAdminEmail &&
      user.email.toLowerCase() === currentAdminEmail.toLowerCase()
    ) {
      return true;
    }
    return false;
  };

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiAdminListUsers({
        q: appliedQuery,
        limit: PAGE_LIMIT,
        offset,
      });
      setUsers(res.items);
      setTotal(res.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load users.');
    } finally {
      setLoading(false);
    }
  }, [appliedQuery, offset]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  useEffect(() => {
    apiAdminListPlans()
      .then((list) => setPlans(list))
      .catch(() => {});
  }, []);

  const loadUserDetailsExtras = useCallback(async (user: AdminUserItem) => {
    setDevicesLoading(true);
    setPointsLoading(true);
    setGrantedExpiryByDevice({});
    try {
      const [devList, pts] = await Promise.all([
        apiAdminGetUserDevices(user.id),
        apiAdminGetUserPoints(user.id),
      ]);
      setDevices(devList);
      setPointsData(pts);
    } catch (err) {
      setDetailError(
        err instanceof Error ? err.message : 'Failed to load user devices or points.'
      );
    } finally {
      setDevicesLoading(false);
      setPointsLoading(false);
    }
  }, []);

  const handleSelectUser = (user: AdminUserItem) => {
    setSelectedUser(user);
    setAccountDeletedMessage(null);
    setDetailError(null);
    setDetailSuccess(null);
    setDeleteModalOpen(false);
    setDeleteConfirmEmail('');
    setDeleteModalError(null);
    setTempPassword('');
    setPointsDelta('');
    setPointsReason('');
    if (user.max_devices === null || user.max_devices === undefined) {
      setMaxDevicesMode('unlimited');
      setMaxDevicesInput('2');
    } else {
      setMaxDevicesMode('limit');
      setMaxDevicesInput(String(user.max_devices));
    }
    loadUserDetailsExtras(user);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setOffset(0);
    setAppliedQuery(query.trim());
  };

  const updateUserInList = (updated: AdminUserItem) => {
    setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
    setSelectedUser(updated);
  };

  const handleToggleActive = async (user: AdminUserItem) => {
    if (isOwnAccount(user)) return;
    if (user.is_active) {
      const confirmed = window.confirm(
        `Disable ${user.email}? This user will not be able to sign in or use campus WiFi.`
      );
      if (!confirmed) return;
    }

    setBusyAction('toggle-active');
    setDetailError(null);
    setDetailSuccess(null);
    try {
      const updated = await apiAdminPatchUser(user.id, {
        is_active: !user.is_active,
      });
      updateUserInList(updated);
      setDetailSuccess(
        updated.is_active ? 'Account enabled.' : 'Account disabled.'
      );
    } catch (err) {
      setDetailError(err instanceof Error ? err.message : 'Failed to update account status.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleSaveMaxDevices = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) return;

    let nextLimit: number | null = null;
    if (maxDevicesMode === 'limit') {
      const parsed = Number(maxDevicesInput);
      if (!Number.isInteger(parsed) || parsed < 1) {
        setDetailError('Max devices must be a whole number of 1 or higher.');
        return;
      }
      nextLimit = parsed;
    }

    setBusyAction('max-devices');
    setDetailError(null);
    setDetailSuccess(null);
    try {
      const updated = await apiAdminPatchUser(selectedUser.id, {
        max_devices: nextLimit,
      });
      updateUserInList(updated);
      setDetailSuccess(
        nextLimit === null
          ? 'Device limit removed (no limit).'
          : `Max devices set to ${nextLimit}.`
      );
    } catch (err) {
      setDetailError(err instanceof Error ? err.message : 'Failed to update device limit.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) return;
    if (tempPassword.length < 8) {
      setDetailError('Temporary password must be at least 8 characters.');
      return;
    }

    setBusyAction('reset-password');
    setDetailError(null);
    setDetailSuccess(null);
    try {
      await apiAdminResetUserPassword(selectedUser.id, tempPassword);
      setTempPassword('');
      setDetailSuccess(
        `Password reset for ${selectedUser.email}. User will be asked to choose a new password on next sign-in.`
      );
    } catch (err) {
      setDetailError(err instanceof Error ? err.message : 'Could not reset password.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleDisconnectAllUserDevices = async () => {
    if (!selectedUser) return;
    setBusyAction('disconnect-all');
    setDetailError(null);
    setDetailSuccess(null);
    try {
      const res = await apiAdminDisconnectUser(selectedUser.id);
      setDetailSuccess(res.message || `All devices disconnected for ${selectedUser.email}.`);
      const refreshed = await apiAdminGetUserDevices(selectedUser.id);
      setDevices(refreshed);
    } catch (err) {
      setDetailError(err instanceof Error ? err.message : 'Failed to disconnect devices.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleDisconnectDevice = async (deviceId: number) => {
    if (!selectedUser) return;
    setBusyAction(`disc-dev-${deviceId}`);
    setDetailError(null);
    setDetailSuccess(null);
    try {
      await apiAdminDisconnectDevice(deviceId);
      setDetailSuccess('Device disconnected from router.');
      const refreshed = await apiAdminGetUserDevices(selectedUser.id);
      setDevices(refreshed);
    } catch (err) {
      setDetailError(err instanceof Error ? err.message : 'Failed to disconnect device.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleRemoveDevice = async (device: AdminDeviceItem) => {
    if (!selectedUser) return;
    const confirmed = window.confirm(
      `Remove device "${device.name || device.mac_address}" (${device.mac_address}) from ${selectedUser.email}?`
    );
    if (!confirmed) return;

    setBusyAction(`del-dev-${device.id}`);
    setDetailError(null);
    setDetailSuccess(null);
    try {
      await apiAdminDeleteDevice(device.id);
      setDevices((prev) => prev.filter((d) => d.id !== device.id));
      setDetailSuccess(`Device ${device.mac_address} removed.`);
    } catch (err) {
      setDetailError(err instanceof Error ? err.message : 'Failed to remove device.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleGrantPlan = async (deviceId: number) => {
    if (!selectedUser) return;
    const planId = selectedPlanByDevice[deviceId] || plans[0]?.id;
    if (!planId) {
      setDetailError('Select a plan to grant.');
      return;
    }

    setBusyAction(`grant-dev-${deviceId}`);
    setDetailError(null);
    setDetailSuccess(null);
    try {
      const res = await apiAdminGrantDevicePlan(deviceId, planId);
      const expiryRaw = res.expires_at ?? res.access_expires_at ?? null;
      const expiryFormatted = expiryRaw ? formatDateTime(expiryRaw) : 'Active';
      setGrantedExpiryByDevice((prev) => ({
        ...prev,
        [deviceId]: expiryFormatted,
      }));
      setDetailSuccess(`Plan granted. New expiry: ${expiryFormatted}`);
      const refreshed = await apiAdminGetUserDevices(selectedUser.id);
      setDevices(refreshed);
    } catch (err) {
      setDetailError(err instanceof Error ? err.message : 'Could not grant plan to device.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleAdjustPoints = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) return;

    const delta = Number(pointsDelta);
    if (!Number.isInteger(delta) || delta === 0) {
      setDetailError('Points delta must be a non-zero whole number.');
      return;
    }
    if (pointsReason.trim().length < 3) {
      setDetailError('Reason must be at least 3 characters.');
      return;
    }

    setBusyAction('adjust-points');
    setDetailError(null);
    setDetailSuccess(null);
    try {
      const res = await apiAdminAdjustUserPoints(selectedUser.id, {
        delta,
        reason: pointsReason.trim(),
      });
      setPointsDelta('');
      setPointsReason('');
      const newBalance = res.points;
      updateUserInList({ ...selectedUser, points: newBalance });
      const refreshedPoints = await apiAdminGetUserPoints(selectedUser.id);
      setPointsData(refreshedPoints);
      setDetailSuccess(`Points updated. New balance: ${newBalance.toLocaleString()} pts`);
    } catch (err) {
      setDetailError(err instanceof Error ? err.message : 'Failed to adjust points.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleOpenDeleteModal = () => {
    setDeleteConfirmEmail('');
    setDeleteModalError(null);
    setDeleteModalOpen(true);
  };

  const handleConfirmDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) return;
    if (deleteConfirmEmail.trim().toLowerCase() !== selectedUser.email.toLowerCase()) {
      return;
    }

    setDeletingAccount(true);
    setDeleteModalError(null);
    try {
      await apiAdminDeleteUser(selectedUser.id, deleteConfirmEmail.trim());
      setDeleteModalOpen(false);
      setDeleteConfirmEmail('');
      setSelectedUser(null);
      setAccountDeletedMessage('Account deleted');
      await loadUsers();
    } catch (err) {
      setDeleteModalError(
        err instanceof Error ? err.message : 'Unable to delete account.'
      );
    } finally {
      setDeletingAccount(false);
    }
  };

  return (
    <div className="space-y-6 min-w-0">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold font-display text-[#1B2A4A]">Users</h2>
          <p className="text-xs text-[#555555]">
            Search student, lecturer, guest, and gated accounts, manage devices, and adjust points.
          </p>
        </div>

        <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-72">
            <Search className="w-4 h-4 text-[#777777] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, email, matric..."
              className="w-full pl-9 pr-3 py-2 bg-white border border-[#CCCCCC] rounded-xl text-sm text-[#222222] placeholder:text-[#777777] focus:outline-none focus:ring-2 focus:ring-[#3D1152]"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 bg-[#3D1152] hover:bg-[#1B2A4A] text-white font-semibold text-xs rounded-xl whitespace-nowrap shrink-0 cursor-pointer"
          >
            Search
          </button>
        </form>
      </div>

      {error && (
        <div className="p-3 bg-[#F2F2F2] border-2 border-[#1B2A4A] rounded-xl text-xs text-[#222222] flex items-center gap-2 font-semibold">
          <AlertCircle className="w-4 h-4 text-[#1B2A4A] shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {accountDeletedMessage && (
        <div className="p-3 bg-[#F2F2F2] border border-[#3D1152] rounded-xl text-xs text-[#222222] flex items-center gap-2 font-semibold">
          <CheckCircle2 className="w-4 h-4 text-[#3D1152] shrink-0" />
          <span>{accountDeletedMessage}</span>
        </div>
      )}

      {/* Users Table */}
      <div className="bg-white border border-[#D4D4D4] rounded-xl overflow-hidden">
        <div className="w-full overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm min-w-[680px]">
            <thead>
              <tr className="bg-[#F2F2F2] border-b border-[#D4D4D4] text-[#1B2A4A] text-xs font-bold">
                <th className="py-3 px-4">Name</th>
                <th className="py-3 px-4">Email</th>
                <th className="py-3 px-4">Matric No</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4 text-right">Points</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E5E5]">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-xs text-[#555555]">
                    <Loader2 className="w-5 h-5 animate-spin mx-auto mb-1 text-[#3D1152]" />
                    Loading users...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-xs text-[#555555]">
                    No users matched your search.
                  </td>
                </tr>
              ) : (
                users.map((u) => {
                  const isSelected = selectedUser?.id === u.id;
                  const ownRow = isOwnAccount(u);
                  return (
                    <tr
                      key={u.id}
                      onClick={() => handleSelectUser(u)}
                      className={`cursor-pointer transition-colors ${
                        isSelected ? 'bg-[#3D1152]/5' : 'hover:bg-[#F2F2F2]/70'
                      }`}
                    >
                      <td className="py-3 px-4 font-semibold text-[#1B2A4A]">
                        {u.full_name || '—'}
                        {ownRow && (
                          <span className="ml-1.5 text-[11px] font-bold text-[#3D1152]">(You)</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-[#222222]">{u.email}</td>
                      <td className="py-3 px-4 font-mono tabular-nums text-xs text-[#555555]">
                        {u.matric_no || '—'}
                      </td>
                      <td className="py-3 px-4 capitalize text-[#222222]">{u.user_type}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[#1B2A4A]">
                        {u.points.toLocaleString()}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`text-xs font-bold ${
                            u.is_active ? 'text-[#16A34A]' : 'text-[#DC2626]'
                          }`}
                        >
                          {u.is_active ? 'Active' : 'Disabled'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSelectUser(u);
                          }}
                          className="text-xs font-bold text-[#3D1152] hover:underline whitespace-nowrap cursor-pointer"
                        >
                          Manage
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="px-4 py-3 bg-[#F2F2F2] border-t border-[#D4D4D4] flex items-center justify-between text-xs text-[#555555]">
          <span className="tabular-nums">
            Showing {users.length === 0 ? 0 : offset + 1}–{offset + users.length} of {total}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={offset === 0 || loading}
              onClick={() => setOffset(Math.max(0, offset - PAGE_LIMIT))}
              className="px-3 py-1.5 bg-white border border-[#CCCCCC] rounded-lg font-semibold text-[#222222] disabled:opacity-40 cursor-pointer"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={offset + PAGE_LIMIT >= total || loading}
              onClick={() => setOffset(offset + PAGE_LIMIT)}
              className="px-3 py-1.5 bg-white border border-[#CCCCCC] rounded-lg font-semibold text-[#222222] disabled:opacity-40 cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* User Detail Panel */}
      {selectedUser && (
        <div className="bg-white border border-[#D4D4D4] rounded-xl p-5 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-[#E5E5E5]">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#3D1152]">
                User Details · ID #{selectedUser.id}
              </p>
              <h3 className="text-lg font-bold font-display text-[#1B2A4A] mt-0.5">
                {selectedUser.full_name || selectedUser.email}
              </h3>
              <p className="text-xs text-[#555555] mt-0.5">
                {selectedUser.email} · Type: <span className="capitalize font-semibold">{selectedUser.user_type}</span>
                {selectedUser.matric_no ? ` · Matric: ${selectedUser.matric_no}` : ''}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedUser(null)}
              className="self-end sm:self-start p-1.5 text-[#555555] hover:text-[#222222] rounded-lg hover:bg-[#F2F2F2] cursor-pointer"
              aria-label="Close user details"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {detailError && (
            <div className="p-3 bg-[#F2F2F2] border-2 border-[#1B2A4A] rounded-xl text-xs text-[#222222] flex items-center gap-2 font-semibold">
              <AlertCircle className="w-4 h-4 text-[#1B2A4A] shrink-0" />
              <span>{detailError}</span>
            </div>
          )}

          {detailSuccess && (
            <div className="p-3 bg-[#F2F2F2] border border-[#3D1152] rounded-xl text-xs text-[#222222] flex items-center gap-2 font-semibold">
              <CheckCircle2 className="w-4 h-4 text-[#3D1152] shrink-0" />
              <span>{detailSuccess}</span>
            </div>
          )}

          {/* Primary User Controls */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Status & Disconnect All */}
            <div className="space-y-3 p-4 bg-[#F2F2F2] rounded-xl border border-[#D4D4D4]">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#1B2A4A]">
                Account Access
              </h4>
              <p className="text-xs text-[#555555]">
                Status:{' '}
                <span
                  className={`font-bold ${
                    selectedUser.is_active ? 'text-[#16A34A]' : 'text-[#DC2626]'
                  }`}
                >
                  {selectedUser.is_active ? 'Active' : 'Disabled'}
                </span>
              </p>
              <div className="flex flex-wrap gap-2">
                {!isOwnAccount(selectedUser) && (
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => handleToggleActive(selectedUser)}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold cursor-pointer disabled:opacity-50 ${
                      selectedUser.is_active
                        ? 'bg-[#DC2626] hover:bg-[#B91C1C] text-white'
                        : 'bg-[#3D1152] hover:bg-[#1B2A4A] text-white'
                    }`}
                  >
                    {selectedUser.is_active ? (
                      <>
                        <UserX className="w-3.5 h-3.5" />
                        Disable account
                      </>
                    ) : (
                      <>
                        <UserCheck className="w-3.5 h-3.5" />
                        Enable account
                      </>
                    )}
                  </button>
                )}

                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={handleDisconnectAllUserDevices}
                  className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#1B2A4A] hover:bg-[#3D1152] text-white rounded-xl text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  <PowerOff className="w-3.5 h-3.5" />
                  Disconnect all devices
                </button>
              </div>
            </div>

            {/* Max Devices */}
            <form
              onSubmit={handleSaveMaxDevices}
              className="space-y-3 p-4 bg-[#F2F2F2] rounded-xl border border-[#D4D4D4]"
            >
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#1B2A4A] flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5 text-[#3D1152]" />
                Device Limit
              </h4>
              <div className="flex items-center gap-4 text-xs text-[#222222]">
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="radio"
                    name="maxDevicesMode"
                    checked={maxDevicesMode === 'unlimited'}
                    onChange={() => setMaxDevicesMode('unlimited')}
                  />
                  No limit
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="radio"
                    name="maxDevicesMode"
                    checked={maxDevicesMode === 'limit'}
                    onChange={() => setMaxDevicesMode('limit')}
                  />
                  Set limit
                </label>
              </div>
              {maxDevicesMode === 'limit' && (
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={maxDevicesInput}
                  onChange={(e) => setMaxDevicesInput(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-[#CCCCCC] rounded-xl text-sm text-[#222222]"
                />
              )}
              <button
                type="submit"
                disabled={busyAction !== null}
                className="px-3.5 py-2 bg-[#F0A030] hover:bg-[#3D1152] text-[#222222] hover:text-white font-bold text-xs rounded-xl transition-colors cursor-pointer disabled:opacity-50"
              >
                Save device limit
              </button>
            </form>

            {/* Reset Password */}
            <form
              onSubmit={handleResetPassword}
              className="space-y-3 p-4 bg-[#F2F2F2] rounded-xl border border-[#D4D4D4]"
            >
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#1B2A4A] flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5 text-[#3D1152]" />
                Reset Password
              </h4>
              <input
                type="text"
                minLength={8}
                value={tempPassword}
                onChange={(e) => setTempPassword(e.target.value)}
                placeholder="Temporary password (8+ chars)"
                className="w-full px-3 py-2 bg-white border border-[#CCCCCC] rounded-xl text-sm text-[#222222]"
              />
              <button
                type="submit"
                disabled={busyAction !== null}
                className="px-3.5 py-2 bg-[#3D1152] hover:bg-[#1B2A4A] text-white font-bold text-xs rounded-xl transition-colors cursor-pointer disabled:opacity-50"
              >
                Reset password
              </button>
            </form>
          </div>

          {/* c) User's Devices */}
          <div className="space-y-3 pt-2 border-t border-[#E5E5E5]">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-[#1B2A4A] flex items-center gap-2">
                <Laptop className="w-4 h-4 text-[#3D1152]" />
                Registered Devices
              </h4>
            </div>

            <div className="w-full overflow-x-auto border border-[#E5E5E5] rounded-xl">
              <table className="w-full text-left border-collapse text-xs min-w-[700px]">
                <thead>
                  <tr className="bg-[#F2F2F2] border-b border-[#D4D4D4] text-[#1B2A4A] font-bold">
                    <th className="py-2.5 px-3">Device Name</th>
                    <th className="py-2.5 px-3">MAC Address</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3">Expiry</th>
                    <th className="py-2.5 px-3">Give Plan</th>
                    <th className="py-2.5 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E5E5]">
                  {devicesLoading ? (
                    <tr>
                      <td colSpan={6} className="py-5 text-center text-[#555555]">
                        Loading devices...
                      </td>
                    </tr>
                  ) : devices.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-5 text-center text-[#555555]">
                        No devices registered on this account.
                      </td>
                    </tr>
                  ) : (
                    devices.map((dev) => {
                      const chosenPlanId = selectedPlanByDevice[dev.id] || plans[0]?.id || '';
                      const grantedExpiry = grantedExpiryByDevice[dev.id];
                      return (
                        <tr key={dev.id}>
                          <td className="py-2.5 px-3 font-semibold text-[#1B2A4A]">
                            {dev.name || 'Unnamed device'}
                          </td>
                          <td className="py-2.5 px-3 font-mono text-[#222222]">
                            {dev.mac_address}
                          </td>
                          <td className="py-2.5 px-3 capitalize font-medium">{dev.status}</td>
                          <td className="py-2.5 px-3 font-mono tabular-nums text-[#555555]">
                            {grantedExpiry || formatDateTime(dev.expires_at)}
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="flex items-center gap-1.5">
                              <select
                                value={chosenPlanId}
                                onChange={(e) =>
                                  setSelectedPlanByDevice((prev) => ({
                                    ...prev,
                                    [dev.id]: e.target.value,
                                  }))
                                }
                                className="px-2 py-1 bg-white border border-[#CCCCCC] rounded-lg text-xs text-[#222222]"
                              >
                                {plans.map((p) => (
                                  <option key={p.id} value={p.id}>
                                    {p.title}
                                  </option>
                                ))}
                              </select>
                              <button
                                type="button"
                                disabled={busyAction !== null || !chosenPlanId}
                                onClick={() => handleGrantPlan(dev.id)}
                                className="px-2.5 py-1 bg-[#F0A030] hover:bg-[#3D1152] text-[#222222] hover:text-white font-bold rounded-lg whitespace-nowrap cursor-pointer disabled:opacity-50"
                              >
                                Give plan
                              </button>
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                disabled={busyAction !== null}
                                onClick={() => handleDisconnectDevice(dev.id)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#1B2A4A] hover:bg-[#3D1152] text-white font-semibold rounded-lg whitespace-nowrap cursor-pointer disabled:opacity-50"
                              >
                                <WifiOff className="w-3 h-3" />
                                Disconnect
                              </button>
                              <button
                                type="button"
                                disabled={busyAction !== null}
                                onClick={() => handleRemoveDevice(dev)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#DC2626] hover:bg-[#B91C1C] text-white font-semibold rounded-lg whitespace-nowrap cursor-pointer disabled:opacity-50"
                              >
                                <Trash2 className="w-3 h-3" />
                                Remove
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

          {/* f) User Points & Adjustment */}
          <div className="space-y-4 pt-2 border-t border-[#E5E5E5]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h4 className="text-sm font-bold text-[#1B2A4A] flex items-center gap-2">
                <Coins className="w-4 h-4 text-[#3D1152]" />
                Points Balance & History
              </h4>
              <p className="text-sm font-bold text-[#3D1152] font-mono tabular-nums">
                Current Balance: {(pointsData?.points ?? selectedUser.points).toLocaleString()} pts
              </p>
            </div>

            <form
              onSubmit={handleAdjustPoints}
              className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 bg-[#F2F2F2] rounded-xl border border-[#D4D4D4]"
            >
              <div>
                <label className="block text-[11px] font-bold uppercase text-[#1B2A4A] mb-1">
                  Delta (+ or -, non-zero)
                </label>
                <input
                  type="number"
                  required
                  value={pointsDelta}
                  onChange={(e) => setPointsDelta(e.target.value)}
                  placeholder="e.g. 500 or -200"
                  className="w-full px-3 py-2 bg-white border border-[#CCCCCC] rounded-xl text-sm text-[#222222]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase text-[#1B2A4A] mb-1">
                  Reason (3+ chars)
                </label>
                <input
                  type="text"
                  required
                  minLength={3}
                  value={pointsReason}
                  onChange={(e) => setPointsReason(e.target.value)}
                  placeholder="Reason for adjustment"
                  className="w-full px-3 py-2 bg-white border border-[#CCCCCC] rounded-xl text-sm text-[#222222]"
                />
              </div>
              <div className="flex items-end">
                <button
                  type="submit"
                  disabled={busyAction !== null}
                  className="w-full sm:w-auto px-4 py-2 bg-[#3D1152] hover:bg-[#1B2A4A] text-white font-bold text-xs rounded-xl cursor-pointer disabled:opacity-50"
                >
                  Apply points change
                </button>
              </div>
            </form>

            <div className="w-full overflow-x-auto border border-[#E5E5E5] rounded-xl">
              <table className="w-full text-left border-collapse text-xs min-w-[480px]">
                <thead>
                  <tr className="bg-[#F2F2F2] border-b border-[#D4D4D4] text-[#1B2A4A] font-bold">
                    <th className="py-2 px-3">Change</th>
                    <th className="py-2 px-3">Reason</th>
                    <th className="py-2 px-3">When</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E5E5]">
                  {pointsLoading ? (
                    <tr>
                      <td colSpan={3} className="py-4 text-center text-[#555555]">
                        Loading points history...
                      </td>
                    </tr>
                  ) : !pointsData || pointsData.history.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="py-4 text-center text-[#555555]">
                        No point adjustments recorded yet.
                      </td>
                    </tr>
                  ) : (
                    pointsData.history.map((entry, idx) => (
                      <tr key={entry.id ?? idx}>
                        <td
                          className={`py-2 px-3 font-mono tabular-nums font-bold ${
                            entry.delta >= 0 ? 'text-[#16A34A]' : 'text-[#DC2626]'
                          }`}
                        >
                          {entry.delta > 0 ? `+${entry.delta}` : entry.delta}
                        </td>
                        <td className="py-2 px-3 text-[#222222]">{entry.reason || '—'}</td>
                        <td className="py-2 px-3 font-mono tabular-nums text-[#555555]">
                          {formatDateTime(entry.created_at)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Red Danger Zone: Delete Account (hidden for admin accounts and own account) */}
          {!isAdminAccount(selectedUser) && !isOwnAccount(selectedUser) && (
            <div className="p-4 sm:p-5 bg-red-50 border border-red-200 rounded-xl space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h4 className="text-sm font-bold text-red-800">Danger zone</h4>
                  <p className="text-xs text-red-700 mt-0.5">
                    Permanently delete this user account and all linked devices, points history, and sessions.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleOpenDeleteModal}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-bold text-xs rounded-xl whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete account
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Delete Account Confirmation Dialog */}
      {deleteModalOpen && selectedUser && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-account-dialog-title"
            className="w-full max-w-md bg-white border border-red-200 rounded-2xl shadow-xl overflow-hidden"
          >
            <div className="bg-red-600 text-white px-5 py-4 flex items-center justify-between gap-3">
              <h3 id="delete-account-dialog-title" className="text-sm font-bold">
                Delete account
              </h3>
              <button
                type="button"
                onClick={() => setDeleteModalOpen(false)}
                className="p-1 text-white/85 hover:text-white cursor-pointer"
                aria-label="Close dialog"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmDeleteAccount} className="p-5 space-y-4">
              <p className="text-xs sm:text-sm text-[#222222] leading-relaxed">
                This permanently deletes the account, its devices, points history and sessions. Payment records are kept, but they no longer link to this account.
              </p>

              {deleteModalError && (
                <div className="p-3 bg-red-50 border border-red-300 rounded-xl text-xs text-red-800 flex items-start gap-2 font-semibold">
                  <AlertCircle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
                  <span>{deleteModalError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-[#1B2A4A] mb-1.5">
                  Type <span className="font-mono text-red-700 select-all">{selectedUser.email}</span> to confirm
                </label>
                <input
                  type="email"
                  required
                  value={deleteConfirmEmail}
                  onChange={(e) => setDeleteConfirmEmail(e.target.value)}
                  placeholder={selectedUser.email}
                  className="w-full px-3 py-2 bg-white border border-[#CCCCCC] rounded-xl text-sm text-[#222222] focus:outline-none focus:ring-2 focus:ring-red-600"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setDeleteModalOpen(false)}
                  disabled={deletingAccount}
                  className="px-4 py-2 bg-[#F2F2F2] hover:bg-[#E5E5E5] text-[#222222] font-semibold text-xs rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={
                    deletingAccount ||
                    deleteConfirmEmail.trim().toLowerCase() !== selectedUser.email.toLowerCase()
                  }
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-bold text-xs rounded-xl cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {deletingAccount ? 'Deleting...' : 'Delete'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
