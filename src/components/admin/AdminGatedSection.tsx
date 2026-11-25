import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  FileSpreadsheet,
  KeyRound,
  Loader2,
  UserPlus,
  UserX,
  X,
} from 'lucide-react';
import {
  AdminBulkGatedResult,
  AdminCreateGatedUserPayload,
  AdminUserItem,
  apiAdminBulkGatedUsers,
  apiAdminCreateGatedUser,
  apiAdminDisableGatedGroup,
  apiAdminExtendGatedUser,
  apiAdminListUsers,
} from '../../lib/adminApi';

interface AdminGatedSectionProps {
  currentAdminId?: number;
}

const SAMPLE_CSV_HEADER =
  'email,full_name,temporary_password,matric_no,department,level,phone,gated_until,duration_days';

export const AdminGatedSection: React.FC<AdminGatedSectionProps> = ({
  currentAdminId,
}) => {
  // Single create form
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [tempPassword, setTempPassword] = useState('');
  const [matricNo, setMatricNo] = useState('');
  const [department, setDepartment] = useState('');
  const [level, setLevel] = useState('');
  const [phone, setPhone] = useState('');
  const [expiryMode, setExpiryMode] = useState<'none' | 'date' | 'days'>('none');
  const [gatedUntil, setGatedUntil] = useState('');
  const [durationDays, setDurationDays] = useState('30');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  // One-time credential display (cleared permanently when closed)
  const [oneTimeCredentials, setOneTimeCredentials] = useState<{
    email: string;
    temporaryPassword: string;
  } | null>(null);

  // Bulk CSV upload
  const [csvText, setCsvText] = useState('');
  const [csvFileName, setCsvFileName] = useState('');
  const [uploadingCsv, setUploadingCsv] = useState(false);
  const [csvError, setCsvError] = useState<string | null>(null);
  const [csvResult, setCsvResult] = useState<AdminBulkGatedResult | null>(null);

  // Gated users list + group disable + extend
  const [gatedUsers, setGatedUsers] = useState<AdminUserItem[]>([]);
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [listSuccess, setListSuccess] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [disablingGroup, setDisablingGroup] = useState(false);

  // Extend modal/inline state
  const [extendingUser, setExtendingUser] = useState<AdminUserItem | null>(null);
  const [extendMode, setExtendMode] = useState<'days' | 'date' | 'none'>('days');
  const [extendDays, setExtendDays] = useState('30');
  const [extendDate, setExtendDate] = useState('');
  const [extending, setExtending] = useState(false);

  const loadGatedUsers = useCallback(async () => {
    setListLoading(true);
    setListError(null);
    try {
      const res = await apiAdminListUsers({
        limit: 100,
        offset: 0,
        userType: 'gated',
      });
      setGatedUsers(res.items.filter((u) => u.user_type === 'gated'));
    } catch (err) {
      setListError(err instanceof Error ? err.message : 'Failed to load gated users.');
    } finally {
      setListLoading(false);
    }
  }, []);

  useEffect(() => {
    loadGatedUsers();
  }, [loadGatedUsers]);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);

    if (!email.trim() || !email.includes('@')) {
      setCreateError('Please enter a valid email address.');
      return;
    }
    if (!fullName.trim()) {
      setCreateError('Full name is required.');
      return;
    }
    if (tempPassword.length < 8) {
      setCreateError('Temporary password must be at least 8 characters.');
      return;
    }

    const payload: AdminCreateGatedUserPayload = {
      email: email.trim(),
      full_name: fullName.trim(),
      temporary_password: tempPassword,
      matric_no: matricNo.trim() || null,
      department: department.trim() || null,
      level: level.trim() || null,
      phone: phone.trim() || null,
    };

    if (expiryMode === 'date') {
      if (!gatedUntil) {
        setCreateError('Please select an end date.');
        return;
      }
      payload.gated_until = gatedUntil;
    } else if (expiryMode === 'days') {
      const parsedDays = Number(durationDays);
      if (!Number.isInteger(parsedDays) || parsedDays < 1 || parsedDays > 3650) {
        setCreateError('Duration in days must be between 1 and 3650.');
        return;
      }
      payload.duration_days = parsedDays;
    }

    setCreating(true);
    try {
      const res = await apiAdminCreateGatedUser(payload);
      const createdEmail = res.email || payload.email;
      const shownPassword = res.temporary_password || tempPassword;

      setOneTimeCredentials({
        email: createdEmail,
        temporaryPassword: shownPassword,
      });

      setEmail('');
      setFullName('');
      setTempPassword('');
      setMatricNo('');
      setDepartment('');
      setLevel('');
      setPhone('');
      setGatedUntil('');
      setExpiryMode('none');
      loadGatedUsers();
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : 'Could not create gated account.');
    } finally {
      setCreating(false);
    }
  };

  const handleCsvFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setCsvError(null);
    setCsvResult(null);
    if (!file) {
      setCsvFileName('');
      setCsvText('');
      return;
    }
    setCsvFileName(file.name);
    const text = await file.text();
    setCsvText(text);
  };

  const handleBulkUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    setCsvError(null);
    setCsvResult(null);

    if (!csvText.trim()) {
      setCsvError('Choose a CSV file first.');
      return;
    }

    setUploadingCsv(true);
    try {
      const res = await apiAdminBulkGatedUsers(csvText);
      setCsvResult(res);
      setCsvText('');
      setCsvFileName('');
      loadGatedUsers();
    } catch (err) {
      setCsvError(err instanceof Error ? err.message : 'Bulk CSV upload failed.');
    } finally {
      setUploadingCsv(false);
    }
  };

  const toggleSelectId = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleDisableGroup = async () => {
    if (selectedIds.length === 0) return;
    const confirmed = window.confirm(
      `Disable ${selectedIds.length} selected gated account(s)?`
    );
    if (!confirmed) return;

    setDisablingGroup(true);
    setListError(null);
    setListSuccess(null);
    try {
      const res = await apiAdminDisableGatedGroup(selectedIds);
      setSelectedIds([]);
      setListSuccess(
        res.message || `Disabled ${res.disabled_count ?? selectedIds.length} gated account(s).`
      );
      loadGatedUsers();
    } catch (err) {
      setListError(err instanceof Error ? err.message : 'Group disable failed.');
    } finally {
      setDisablingGroup(false);
    }
  };

  const handleExtendSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!extendingUser) return;

    const payload: { duration_days?: number; gated_until?: string | null } = {};
    if (extendMode === 'days') {
      const parsed = Number(extendDays);
      if (!Number.isInteger(parsed) || parsed < 1 || parsed > 3650) {
        setListError('Duration in days must be between 1 and 3650.');
        return;
      }
      payload.duration_days = parsed;
    } else if (extendMode === 'date') {
      if (!extendDate) {
        setListError('Please select a new end date.');
        return;
      }
      payload.gated_until = extendDate;
    } else {
      payload.gated_until = null;
    }

    setExtending(true);
    setListError(null);
    setListSuccess(null);
    try {
      await apiAdminExtendGatedUser(extendingUser.id, payload);
      setListSuccess(`Updated access period for ${extendingUser.email}.`);
      setExtendingUser(null);
      loadGatedUsers();
    } catch (err) {
      setListError(err instanceof Error ? err.message : 'Failed to extend gated account.');
    } finally {
      setExtending(false);
    }
  };

  return (
    <div className="space-y-6 min-w-0">
      <div>
        <h2 className="text-xl font-bold font-display text-[#1B2A4A]">Gated Accounts</h2>
        <p className="text-xs text-[#555555]">
          Provision free gated accounts individually or via CSV, extend durations, or disable a group.
        </p>
      </div>

      {/* One-time credential dialog */}
      {oneTimeCredentials && (
        <div className="p-5 bg-white border-2 border-[#F0A030] rounded-xl space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2 text-[#1B2A4A]">
              <KeyRound className="w-5 h-5 text-[#3D1152]" />
              <h3 className="text-sm font-bold">
                Account created — save this temporary password now
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setOneTimeCredentials(null)}
              className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#3D1152] text-white text-xs font-bold rounded-lg cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              Done (Hide password)
            </button>
          </div>
          <p className="text-xs text-[#555555]">
            This password is shown only once and will not be visible after you close this box.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-[#F2F2F2] rounded-xl border border-[#D4D4D4] text-xs">
            <div>
              <span className="font-bold text-[#1B2A4A] block">Email</span>
              <span className="font-mono text-[#222222] select-all">
                {oneTimeCredentials.email}
              </span>
            </div>
            <div>
              <span className="font-bold text-[#1B2A4A] block">Temporary Password</span>
              <span className="font-mono font-bold text-[#3D1152] select-all">
                {oneTimeCredentials.temporaryPassword}
              </span>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Create single gated account */}
        <form
          onSubmit={handleCreateSubmit}
          className="bg-white border border-[#D4D4D4] rounded-xl p-5 space-y-4"
        >
          <h3 className="text-sm font-bold text-[#1B2A4A] flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-[#3D1152]" />
            Create Gated Account
          </h3>

          {createError && (
            <div className="p-3 bg-[#F2F2F2] border-2 border-[#1B2A4A] rounded-xl text-xs text-[#222222] flex items-center gap-2 font-semibold">
              <AlertCircle className="w-4 h-4 text-[#1B2A4A] shrink-0" />
              <span>{createError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold uppercase text-[#1B2A4A] mb-1">
                Email *
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="user@mapoly.edu.ng"
                className="w-full px-3 py-2 bg-white border border-[#CCCCCC] rounded-xl text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase text-[#1B2A4A] mb-1">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Adeola Balogun"
                className="w-full px-3 py-2 bg-white border border-[#CCCCCC] rounded-xl text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase text-[#1B2A4A] mb-1">
                Temporary Password (8+ chars) *
              </label>
              <input
                type="text"
                required
                minLength={8}
                value={tempPassword}
                onChange={(e) => setTempPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className="w-full px-3 py-2 bg-white border border-[#CCCCCC] rounded-xl text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase text-[#1B2A4A] mb-1">
                Matric Number (Optional)
              </label>
              <input
                type="text"
                value={matricNo}
                onChange={(e) => setMatricNo(e.target.value)}
                placeholder="MAP/ND/24/0001"
                className="w-full px-3 py-2 bg-white border border-[#CCCCCC] rounded-xl text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase text-[#1B2A4A] mb-1">
                Department (Optional)
              </label>
              <input
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                placeholder="Computer Science"
                className="w-full px-3 py-2 bg-white border border-[#CCCCCC] rounded-xl text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase text-[#1B2A4A] mb-1">
                Level (Optional)
              </label>
              <input
                type="text"
                value={level}
                onChange={(e) => setLevel(e.target.value)}
                placeholder="ND 2 / HND 1"
                className="w-full px-3 py-2 bg-white border border-[#CCCCCC] rounded-xl text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-bold uppercase text-[#1B2A4A] mb-1">
                Phone (Optional)
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="080..."
                className="w-full px-3 py-2 bg-white border border-[#CCCCCC] rounded-xl text-sm"
              />
            </div>
          </div>

          <div className="p-3 bg-[#F2F2F2] rounded-xl border border-[#D4D4D4] space-y-2.5">
            <span className="block text-[11px] font-bold uppercase text-[#1B2A4A]">
              Access Expiration
            </span>
            <div className="flex flex-wrap gap-4 text-xs text-[#222222]">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="radio"
                  name="gatedExpiryMode"
                  checked={expiryMode === 'none'}
                  onChange={() => setExpiryMode('none')}
                />
                No end date
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="radio"
                  name="gatedExpiryMode"
                  checked={expiryMode === 'date'}
                  onChange={() => setExpiryMode('date')}
                />
                End date
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="radio"
                  name="gatedExpiryMode"
                  checked={expiryMode === 'days'}
                  onChange={() => setExpiryMode('days')}
                />
                Duration in days
              </label>
            </div>

            {expiryMode === 'date' && (
              <input
                type="date"
                required
                value={gatedUntil}
                onChange={(e) => setGatedUntil(e.target.value)}
                className="w-full sm:w-56 px-3 py-2 bg-white border border-[#CCCCCC] rounded-xl text-sm"
              />
            )}
            {expiryMode === 'days' && (
              <input
                type="number"
                min={1}
                max={3650}
                required
                value={durationDays}
                onChange={(e) => setDurationDays(e.target.value)}
                placeholder="Days (1 - 3650)"
                className="w-full sm:w-56 px-3 py-2 bg-white border border-[#CCCCCC] rounded-xl text-sm"
              />
            )}
          </div>

          <button
            type="submit"
            disabled={creating}
            className="px-4 py-2.5 bg-[#3D1152] hover:bg-[#1B2A4A] text-white font-bold text-xs rounded-xl cursor-pointer disabled:opacity-50"
          >
            {creating ? 'Creating account...' : 'Create gated account'}
          </button>
        </form>

        {/* Bulk CSV Upload */}
        <form
          onSubmit={handleBulkUpload}
          className="bg-white border border-[#D4D4D4] rounded-xl p-5 space-y-4 flex flex-col justify-between"
        >
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-[#1B2A4A] flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 text-[#3D1152]" />
              Bulk CSV Upload
            </h3>

            <div className="p-3 bg-[#F2F2F2] rounded-xl border border-[#D4D4D4] space-y-1.5">
              <span className="text-[11px] font-bold uppercase text-[#1B2A4A] block">
                Expected CSV Header
              </span>
              <code className="block text-[11px] font-mono text-[#222222] break-all select-all">
                {SAMPLE_CSV_HEADER}
              </code>
            </div>

            {csvError && (
              <div className="p-3 bg-[#F2F2F2] border-2 border-[#1B2A4A] rounded-xl text-xs text-[#222222] flex items-center gap-2 font-semibold">
                <AlertCircle className="w-4 h-4 text-[#1B2A4A] shrink-0" />
                <span>{csvError}</span>
              </div>
            )}

            {csvResult && (
              <div className="p-3 bg-[#F2F2F2] border border-[#3D1152] rounded-xl text-xs text-[#222222] space-y-1">
                <p className="font-bold text-[#3D1152]">
                  {csvResult.message || 'Bulk CSV processed.'}
                </p>
                {typeof csvResult.created_count === 'number' && (
                  <p>Created: {csvResult.created_count}</p>
                )}
                {typeof csvResult.skipped_count === 'number' && (
                  <p>Skipped: {csvResult.skipped_count}</p>
                )}
              </div>
            )}

            <div>
              <label className="block text-[11px] font-bold uppercase text-[#1B2A4A] mb-1.5">
                Choose CSV File
              </label>
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={handleCsvFileChange}
                className="block w-full text-xs text-[#222222] file:mr-3 file:py-2 file:px-3.5 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-[#F0A030] file:text-[#222222] hover:file:bg-[#3D1152] hover:file:text-white file:cursor-pointer"
              />
              {csvFileName && (
                <p className="mt-1.5 text-xs text-[#555555]">Selected: {csvFileName}</p>
              )}
            </div>
          </div>

          <div>
            <button
              type="submit"
              disabled={uploadingCsv || !csvText.trim()}
              className="px-4 py-2.5 bg-[#3D1152] hover:bg-[#1B2A4A] text-white font-bold text-xs rounded-xl cursor-pointer disabled:opacity-50"
            >
              {uploadingCsv ? 'Uploading CSV...' : 'Upload CSV'}
            </button>
          </div>
        </form>
      </div>

      {/* Extend Gated User Inline Box */}
      {extendingUser && (
        <form
          onSubmit={handleExtendSubmit}
          className="bg-white border-2 border-[#3D1152] rounded-xl p-5 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[#1B2A4A] flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-[#3D1152]" />
              Extend Gated Access: {extendingUser.email}
            </h3>
            <button
              type="button"
              onClick={() => setExtendingUser(null)}
              className="p-1 text-[#555555] hover:text-[#222222] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-wrap gap-4 text-xs text-[#222222]">
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="radio"
                name="extendMode"
                checked={extendMode === 'days'}
                onChange={() => setExtendMode('days')}
              />
              Duration in days (from today)
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="radio"
                name="extendMode"
                checked={extendMode === 'date'}
                onChange={() => setExtendMode('date')}
              />
              Specific end date
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="radio"
                name="extendMode"
                checked={extendMode === 'none'}
                onChange={() => setExtendMode('none')}
              />
              Clear end date (No end date)
            </label>
          </div>

          {extendMode === 'days' && (
            <input
              type="number"
              min={1}
              max={3650}
              required
              value={extendDays}
              onChange={(e) => setExtendDays(e.target.value)}
              className="w-full sm:w-56 px-3 py-2 bg-white border border-[#CCCCCC] rounded-xl text-sm"
            />
          )}
          {extendMode === 'date' && (
            <input
              type="date"
              required
              value={extendDate}
              onChange={(e) => setExtendDate(e.target.value)}
              className="w-full sm:w-56 px-3 py-2 bg-white border border-[#CCCCCC] rounded-xl text-sm"
            />
          )}

          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={extending}
              className="px-4 py-2 bg-[#F0A030] hover:bg-[#3D1152] text-[#222222] hover:text-white font-bold text-xs rounded-xl cursor-pointer disabled:opacity-50"
            >
              {extending ? 'Saving...' : 'Save access period'}
            </button>
            <button
              type="button"
              onClick={() => setExtendingUser(null)}
              className="px-3 py-2 bg-[#F2F2F2] text-[#222222] font-semibold text-xs rounded-xl cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Gated Users List & Group Disable */}
      <div className="bg-white border border-[#D4D4D4] rounded-xl overflow-hidden">
        <div className="p-4 border-b border-[#E5E5E5] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-[#1B2A4A]">Gated Users</h3>
            <p className="text-xs text-[#555555]">
              Tick accounts to disable as a group, or extend an account&apos;s end date.
            </p>
          </div>
          <button
            type="button"
            disabled={selectedIds.length === 0 || disablingGroup}
            onClick={handleDisableGroup}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#DC2626] hover:bg-[#B91C1C] text-white font-bold text-xs rounded-xl whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40"
          >
            <UserX className="w-3.5 h-3.5" />
            {disablingGroup
              ? 'Disabling...'
              : `Disable selected (${selectedIds.length})`}
          </button>
        </div>

        {listError && (
          <div className="m-4 p-3 bg-[#F2F2F2] border-2 border-[#1B2A4A] rounded-xl text-xs text-[#222222] flex items-center gap-2 font-semibold">
            <AlertCircle className="w-4 h-4 text-[#1B2A4A] shrink-0" />
            <span>{listError}</span>
          </div>
        )}
        {listSuccess && (
          <div className="m-4 p-3 bg-[#F2F2F2] border border-[#3D1152] rounded-xl text-xs text-[#222222] flex items-center gap-2 font-semibold">
            <CheckCircle2 className="w-4 h-4 text-[#3D1152] shrink-0" />
            <span>{listSuccess}</span>
          </div>
        )}

        <div className="w-full overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm min-w-[640px]">
            <thead>
              <tr className="bg-[#F2F2F2] border-b border-[#D4D4D4] text-[#1B2A4A] text-xs font-bold">
                <th className="py-3 px-4 w-10">Pick</th>
                <th className="py-3 px-4">Full Name</th>
                <th className="py-3 px-4">Email</th>
                <th className="py-3 px-4">Gated Until</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Extend</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E5E5]">
              {listLoading ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-xs text-[#555555]">
                    <Loader2 className="w-5 h-5 animate-spin mx-auto mb-1 text-[#3D1152]" />
                    Loading gated accounts...
                  </td>
                </tr>
              ) : gatedUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-xs text-[#555555]">
                    No gated accounts found.
                  </td>
                </tr>
              ) : (
                gatedUsers.map((u) => {
                  const isSelf = typeof currentAdminId === 'number' && u.id === currentAdminId;
                  return (
                    <tr key={u.id}>
                      <td className="py-3 px-4">
                        <input
                          type="checkbox"
                          disabled={isSelf}
                          checked={selectedIds.includes(u.id)}
                          onChange={() => toggleSelectId(u.id)}
                          aria-label={`Select ${u.email}`}
                        />
                      </td>
                      <td className="py-3 px-4 font-semibold text-[#1B2A4A]">
                        {u.full_name || '—'}
                      </td>
                      <td className="py-3 px-4 text-[#222222]">{u.email}</td>
                      <td className="py-3 px-4 font-mono tabular-nums text-xs text-[#555555]">
                        {u.gated_until ? u.gated_until.slice(0, 10) : 'No end date'}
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
                          onClick={() => {
                            setExtendingUser(u);
                            setExtendMode('days');
                            setExtendDays('30');
                            setExtendDate(u.gated_until ? u.gated_until.slice(0, 10) : '');
                          }}
                          className="text-xs font-bold text-[#3D1152] hover:underline whitespace-nowrap cursor-pointer"
                        >
                          Extend
                        </button>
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
