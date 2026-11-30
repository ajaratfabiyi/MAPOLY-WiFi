import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { UserSession } from '../types';
import { apiGetMe, apiLogin, apiLogout, mapMeToSession } from '../lib/api';
import { getCapturedDeviceInfo } from '../utils/deviceInfo';

interface AdminLoginPageProps {
  onAdminLoginSuccess: (session: UserSession) => void;
  onNavigateHome: () => void;
  initialError?: string | null;
}

export const AdminLoginPage: React.FC<AdminLoginPageProps> = ({
  onAdminLoginSuccess,
  onNavigateHome,
  initialError = null,
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(initialError);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setErrorMessage('Please enter a valid admin email address.');
      return;
    }
    if (!password) {
      setErrorMessage('Please enter your password.');
      return;
    }

    setIsSubmitting(true);
    try {
      await apiLogin({
        email: trimmedEmail,
        password,
        mac: '00:00:00:00:00:00',
        ip: '',
      });

      const me = await apiGetMe();
      if (!me.is_admin) {
        await apiLogout().catch(() => {});
        setErrorMessage('This account is not an admin account.');
        return;
      }

      const session = mapMeToSession(me, getCapturedDeviceInfo());
      onAdminLoginSuccess(session);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to sign in. Please check your credentials.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto">
      <div className="bg-white border border-[#D4D4D4] rounded-2xl shadow-lg overflow-hidden">
        <div className="bg-[#3D1152] text-white px-6 py-5 border-b-4 border-[#F0A030]">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="bg-white p-1.5 rounded-lg shrink-0">
                <BrandLogo className="h-9 w-9 object-contain" />
              </div>
              <div>
                <h1 className="text-xl font-bold font-display text-white leading-tight">
                  MAPOLY WiFi Admin
                </h1>
                <p className="text-xs text-white/80 mt-0.5">
                  Campus Network Management Console
                </p>
              </div>
            </div>
            <ShieldCheck className="w-6 h-6 text-[#F0A030] shrink-0" />
          </div>
        </div>

        <div className="p-6 space-y-5">
          {errorMessage && (
            <div className="p-3 bg-[#F2F2F2] border-2 border-[#1B2A4A] rounded-xl text-[#222222] text-xs flex items-start gap-2 font-semibold">
              <AlertCircle className="w-4 h-4 text-[#1B2A4A] shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#1B2A4A] mb-1.5">
                Admin Email
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#777777]">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@mapoly.edu.ng"
                  className="w-full pl-10 pr-4 py-2.5 bg-white border border-[#CCCCCC] rounded-xl text-sm text-[#222222] placeholder:text-[#777777] focus:outline-none focus:ring-2 focus:ring-[#3D1152] focus:border-[#3D1152]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#1B2A4A] mb-1.5">
                Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#777777]">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter admin password"
                  className="w-full pl-10 pr-11 py-2.5 bg-white border border-[#CCCCCC] rounded-xl text-sm text-[#222222] placeholder:text-[#777777] focus:outline-none focus:ring-2 focus:ring-[#3D1152] focus:border-[#3D1152]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-[#777777] hover:text-[#3D1152] cursor-pointer"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-2.5 px-4 bg-[#3D1152] hover:bg-[#1B2A4A] text-white font-bold text-sm rounded-xl transition-colors cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? 'Signing in...' : 'Sign in to Admin'}
            </button>

            <p className="text-[11px] leading-relaxed text-[#555555] text-center">
              By logging in, you agree to the collection and retention of your username and email address for account management, service delivery, and communication purposes in accordance with our Privacy Policy.
            </p>
          </form>

          <div className="pt-4 border-t border-[#E2E2E2] flex items-center justify-between text-xs">
            <button
              type="button"
              onClick={onNavigateHome}
              className="inline-flex items-center gap-1.5 font-semibold text-[#1B2A4A] hover:text-[#3D1152] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to WiFi portal
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
