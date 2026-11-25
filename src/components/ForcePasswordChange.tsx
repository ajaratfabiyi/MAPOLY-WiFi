import React, { useState } from 'react';
import {
  AlertCircle,
  Check,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  LogOut,
  ShieldAlert,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { apiUpdateMyPassword } from '../lib/api';

interface ForcePasswordChangeProps {
  email?: string;
  isAdmin?: boolean;
  onPasswordChanged: () => Promise<void>;
  onLogout: () => void;
}

export const ForcePasswordChange: React.FC<ForcePasswordChangeProps> = ({
  email,
  isAdmin,
  onPasswordChanged,
  onLogout,
}) => {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const lengthMet = newPassword.length >= 8;
  const differsFromCurrent =
    newPassword.length > 0 && currentPassword.length > 0 && newPassword !== currentPassword;
  const passwordsMatch = confirmPassword.length > 0 && newPassword === confirmPassword;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!currentPassword) {
      setErrorMessage('Please enter your current password.');
      return;
    }
    if (newPassword.length < 8) {
      setErrorMessage('New password must be at least 8 characters long.');
      return;
    }
    if (newPassword === currentPassword) {
      setErrorMessage('New password must be different from your current password.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMessage('New passwords do not match.');
      return;
    }

    setIsSubmitting(true);
    try {
      await apiUpdateMyPassword({
        current_password: currentPassword,
        new_password: newPassword,
      });
      await onPasswordChanged();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to update password. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#F2F2F2] flex flex-col justify-center items-center px-3 py-8">
      <div className="w-full max-w-md bg-white border border-[#D4D4D4] rounded-2xl shadow-lg overflow-hidden">
        <div className="bg-[#3D1152] text-white px-6 py-5 border-b-4 border-[#F0A030]">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="bg-white p-1.5 rounded-lg shrink-0">
                <BrandLogo className="h-8 w-8 object-contain" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#F0A030]">
                  {isAdmin ? 'MAPOLY WiFi Admin' : 'MAPOLY WiFi Portal'}
                </p>
                <h1 className="text-lg font-bold font-display text-white leading-tight">
                  Choose a new password
                </h1>
              </div>
            </div>
            <KeyRound className="w-6 h-6 text-[#F0A030] shrink-0" />
          </div>
        </div>

        <div className="p-6 space-y-5">
          <div className="p-3.5 bg-[#F2F2F2] border border-[#D4D4D4] rounded-xl flex items-start gap-2.5 text-xs text-[#222222]">
            <ShieldAlert className="w-4 h-4 text-[#3D1152] shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-[#1B2A4A]">
                Password update required before continuing
              </p>
              <p className="text-[#555555] mt-0.5">
                {email ? `Signed in as ${email}. ` : ''}
                You must replace your temporary password with a new password of at least 8
                characters.
              </p>
            </div>
          </div>

          {errorMessage && (
            <div className="p-3 bg-[#F2F2F2] border-2 border-[#1B2A4A] rounded-xl text-[#222222] text-xs flex items-start gap-2 font-semibold">
              <AlertCircle className="w-4 h-4 text-[#1B2A4A] shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#1B2A4A] mb-1.5">
                Current Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#777777]">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type={showCurrent ? 'text' : 'password'}
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter your temporary or current password"
                  className="w-full pl-10 pr-11 py-2.5 bg-white border border-[#CCCCCC] rounded-xl text-sm text-[#222222] placeholder:text-[#777777] focus:outline-none focus:ring-2 focus:ring-[#3D1152] focus:border-[#3D1152]"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrent((v) => !v)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-[#777777] hover:text-[#3D1152] cursor-pointer"
                  aria-label={showCurrent ? 'Hide current password' : 'Show current password'}
                >
                  {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#1B2A4A] mb-1.5">
                New Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#777777]">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type={showNew ? 'text' : 'password'}
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="w-full pl-10 pr-11 py-2.5 bg-white border border-[#CCCCCC] rounded-xl text-sm text-[#222222] placeholder:text-[#777777] focus:outline-none focus:ring-2 focus:ring-[#3D1152] focus:border-[#3D1152]"
                />
                <button
                  type="button"
                  onClick={() => setShowNew((v) => !v)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-[#777777] hover:text-[#3D1152] cursor-pointer"
                  aria-label={showNew ? 'Hide new password' : 'Show new password'}
                >
                  {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <div className="mt-2 space-y-1 text-[11px] text-[#555555]">
                <p className="flex items-center gap-1.5">
                  <Check
                    className={`w-3.5 h-3.5 ${lengthMet ? 'text-[#3D1152]' : 'text-[#AAAAAA]'}`}
                  />
                  <span className={lengthMet ? 'text-[#1B2A4A] font-semibold' : ''}>
                    At least 8 characters
                  </span>
                </p>
                {currentPassword.length > 0 && newPassword.length > 0 && (
                  <p className="flex items-center gap-1.5">
                    <Check
                      className={`w-3.5 h-3.5 ${differsFromCurrent ? 'text-[#3D1152]' : 'text-[#AAAAAA]'}`}
                    />
                    <span className={differsFromCurrent ? 'text-[#1B2A4A] font-semibold' : ''}>
                      Different from current password
                    </span>
                  </p>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#1B2A4A] mb-1.5">
                Confirm New Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#777777]">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type={showConfirm ? 'text' : 'password'}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  className="w-full pl-10 pr-11 py-2.5 bg-white border border-[#CCCCCC] rounded-xl text-sm text-[#222222] placeholder:text-[#777777] focus:outline-none focus:ring-2 focus:ring-[#3D1152] focus:border-[#3D1152]"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((v) => !v)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-[#777777] hover:text-[#3D1152] cursor-pointer"
                  aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                >
                  {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {passwordsMatch && (
                <p className="mt-1.5 text-[11px] font-semibold text-[#3D1152] flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" />
                  Passwords match
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-2.5 px-4 bg-[#F0A030] hover:bg-[#3D1152] text-[#222222] hover:text-white font-bold text-sm rounded-xl transition-colors cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? 'Saving new password...' : 'Save new password'}
            </button>
          </form>

          <div className="pt-3 border-t border-[#E2E2E2] flex justify-end">
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#555555] hover:text-[#1B2A4A] cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign out
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
