import React, { useState } from 'react';
import {
  Wifi,
  Lock,
  User,
  KeyRound,
  Eye,
  EyeOff,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Ticket,
  AlertCircle,
  HelpCircle,
  Mail,
  BadgeCheck,
  Building,
  Briefcase,
  Key,
  Shield,
  Check,
  X,
  Radio,
  Info,
} from 'lucide-react';
import { UserSession } from '../types';
import { getCapturedDeviceInfo } from '../utils/deviceInfo';
import { DeviceMacModal } from './DeviceMacModal';
import { BrandLogo } from './BrandLogo';

interface CaptiveAuthCardProps {
  onLoginSuccess: (
    session: UserSession,
    targetTab?: 'overview' | 'manage-devices' | 'buy-plan' | 'profile' | 'settings'
  ) => void;
}

export const CaptiveAuthCard: React.FC<CaptiveAuthCardProps> = ({
  onLoginSuccess,
}) => {
  // Device Hardware MAC Info
  const [deviceInfo, setDeviceInfo] = useState(getCapturedDeviceInfo());
  const [showMacModal, setShowMacModal] = useState(false);

  // Mode: 'login' | 'signup' | 'voucher'
  const [authMode, setAuthMode] = useState<'login' | 'signup' | 'voucher'>('login');

  // Login form state
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [rememberDevice, setRememberDevice] = useState(true);
  const [showLoginPassword, setShowLoginPassword] = useState(false);


  // Sign up form state
  const [regUserType, setRegUserType] = useState<'student' | 'lecturer' | 'visitor' | 'gated'>('student');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');

  // Password preview toggles
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [showRegConfirmPassword, setShowRegConfirmPassword] = useState(false);

  // Voucher state
  const [voucherPin, setVoucherPin] = useState('');
  const [voucherMatric, setVoucherMatric] = useState('');

  // UI state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [authStatusMessage, setAuthStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Password strength calculation (evaluates 6+ characters and complexity)
  const passwordLengthMet = regPassword.length >= 6;
  const hasLetters = /[a-zA-Z]/.test(regPassword);
  const hasNumbers = /[0-9]/.test(regPassword);
  const passwordsMatch = regConfirmPassword.length > 0 && regPassword === regConfirmPassword;

  const calculateStrength = () => {
    if (regPassword.length === 0) {
      return { score: 0, text: 'Enter password', color: 'bg-brand-100', textClass: 'text-brand-800/60' };
    }
    if (regPassword.length < 6) {
      return {
        score: 1,
        text: `Weak (${6 - regPassword.length} more chars needed)`,
        color: 'bg-brand-300',
        textClass: 'text-brand-900 font-medium',
      };
    }
    if (hasLetters && hasNumbers && regPassword.length >= 8) {
      return { score: 4, text: 'Strong Password', color: 'bg-brand-700', textClass: 'text-brand-950 font-bold' };
    }
    if (hasLetters && hasNumbers) {
      return { score: 3, text: 'Good Password', color: 'bg-[#F4364A]', textClass: 'text-brand-900 font-semibold' };
    }
    return { score: 2, text: 'Moderate (6+ chars)', color: 'bg-brand-400', textClass: 'text-brand-900 font-medium' };
  };

  const strength = calculateStrength();

  // Real login: verify credentials on the backend, then send the browser back to the MikroTik gateway
  const handleApiLogin = async (email: string, password: string, apiUrl: string) => {
    try {
      const res = await fetch(`${apiUrl}/api/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          password,
          mac: deviceInfo.macAddress,
          ip: deviceInfo.ipAddress,
          deviceName: deviceInfo.deviceName,
        }),
      });
      const data = await res.json().catch(() => ({} as any));
      if (!res.ok) {
        setErrorMessage(data.detail || 'Invalid email or password.');
        return;
      }
      if (!deviceInfo.linkLogin) {
        setErrorMessage('Gateway login address is missing. Please reconnect to MAPOLY WiFi and try again.');
        return;
      }
      // Hand the one-time token to the router, which opens internet access for this MAC
      const sep = deviceInfo.linkLogin.includes('?') ? '&' : '?';
      const dst = deviceInfo.linkOrig ? `&dst=${encodeURIComponent(deviceInfo.linkOrig)}` : '';
      window.location.href =
        `${deviceInfo.linkLogin}${sep}username=${encodeURIComponent(data.username || email)}` +
        `&password=${encodeURIComponent(data.token)}${dst}`;
    } catch {
      setErrorMessage('Could not reach the MAPOLY login server. Check your connection and try again.');
    } finally {
      setIsSubmitting(false);
      setAuthStatusMessage(null);
    }
  };

  // Login Submission
  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const identifier = loginIdentifier.trim();
    if (!identifier) {
      setErrorMessage('Please enter your email address.');
      return;
    }
    if (!identifier.includes('@')) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }
    if (!loginPassword.trim()) {
      setErrorMessage('Please enter your WiFi password.');
      return;
    }
    if (loginPassword.length < 6) {
      setErrorMessage('Password must be at least 6 characters.');
      return;
    }

    const apiUrl = import.meta.env.VITE_API_URL as string | undefined;
    if (apiUrl) {
      if (!deviceInfo.isRouterCaptured) {
        setErrorMessage('This device was not detected by the campus gateway. Please connect to MAPOLY WiFi and open the portal again.');
        return;
      }
      setIsSubmitting(true);
      setAuthStatusMessage('Connecting to MAPOLY Core RADIUS Gateway...');
      handleApiLogin(identifier, loginPassword, apiUrl);
      return;
    }
    if (!import.meta.env.DEV) {
      setErrorMessage('The login server is not configured yet. Please try again later.');
      return;
    }

    setIsSubmitting(true);
    setAuthStatusMessage('Connecting to MAPOLY Core RADIUS Gateway...');

    setTimeout(() => {
      setAuthStatusMessage('Authenticating identity & verifying credentials...');
      setTimeout(() => {
        setIsSubmitting(false);
        setAuthStatusMessage(null);

        // Check if there is a registered user stored in localStorage
        try {
          const stored = localStorage.getItem('mapoly_user_accounts');
          if (stored) {
            const accounts = JSON.parse(stored);
            const found = accounts.find(
              (acc: any) =>
                (acc.email || '').toLowerCase() === identifier.toLowerCase() &&
                acc.password === loginPassword
            );

            if (found) {
              const session: UserSession = {
                isLoggedIn: true,
                userType: found.userType || 'student',
                matricNo: found.matricNo,
                email: found.email,
                department: found.department || 'Computer Science',
                level: found.level || 'ND I',
                phone: found.phone || '08123456789',
                planName: found.planName || 'No Plan Subscribed',
                durationLabel: found.durationLabel || '',
                isUnlimitedData: true,
                dataRemainingGB: 0,
                dataTotalGB: 0,
                connectedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                expiresAt: found.expiresAt || 'No Active Subscription',
                daysLeft: found.daysLeft ?? 0,
                hoursLeft: found.hoursLeft ?? 0,
                expiryDateFormatted: found.expiryDateFormatted || 'No active plan',
                autoRenew: found.autoRenew ?? false,
                deviceName: deviceInfo.deviceName,
                ipAddress: deviceInfo.ipAddress,
                macAddress: deviceInfo.macAddress,
                macDetectionSource: deviceInfo.captureSource,
                activeDevices: 1,
                maxDevices: 2,
                linkedDevices: [
                  {
                    id: 'dev_user_1',
                    name: `${deviceInfo.deviceName} (Active)`,
                    macAddress: deviceInfo.macAddress,
                    ipAddress: deviceInfo.ipAddress,
                    isCurrentDevice: true,
                    boundPlan: found.planName || 'No Active Plan',
                    boundAt: 'Today',
                    status: 'active',
                  },
                ],
              };
              onLoginSuccess(session);
              return;
            }
          }
        } catch {
          // localStorage fallback
        }

        // Generic login fallback for any student/user who hasn't registered in this browser yet
        const inferredType = 'visitor' as 'student' | 'lecturer' | 'visitor' | 'gated';

        const session: UserSession = {
          isLoggedIn: true,
          userType: inferredType,
          matricNo: '',
          email: identifier,
          department: inferredType === 'lecturer' ? 'Academic Faculty' : 'Computer Science',
          level: inferredType === 'student' ? 'ND I' : 'Staff/Guest',
          phone: '08123456789',
          planName: 'No Plan Subscribed',
          durationLabel: '',
          isUnlimitedData: true,
          dataRemainingGB: 0,
          dataTotalGB: 0,
          connectedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          expiresAt: 'No Active Subscription',
          daysLeft: 0,
          hoursLeft: 0,
          expiryDateFormatted: 'No active plan',
          autoRenew: false,
          deviceName: deviceInfo.deviceName,
          ipAddress: deviceInfo.ipAddress,
          macAddress: deviceInfo.macAddress,
          macDetectionSource: deviceInfo.captureSource,
          activeDevices: 1,
          maxDevices: 2,
          linkedDevices: [
            {
              id: 'dev_1',
              name: `${deviceInfo.deviceName} (Current)`,
              deviceType: deviceInfo.deviceName.toLowerCase().includes('laptop') || deviceInfo.deviceName.toLowerCase().includes('macbook') || deviceInfo.deviceName.toLowerCase().includes('pc') ? 'laptop' : 'phone',
              macAddress: deviceInfo.macAddress,
              ipAddress: deviceInfo.ipAddress,
              isCurrentDevice: true,
              boundPlan: 'No Active Plan',
              daysLeft: 0,
              expiryDateFormatted: 'No active plan',
              autoRenew: false,
              boundAt: 'Today',
              status: 'active',
            },
          ],
        };

        onLoginSuccess(session);
      }, 700);
    }, 600);
  };

  // Gated registration: the admin must have added the email first. Registration binds the device MAC.
  const handleGatedRegister = async (email: string, password: string, apiUrl: string) => {
    try {
      const res = await fetch(`${apiUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_type: 'gated',
          email,
          password,
          mac: deviceInfo.macAddress,
          ip: deviceInfo.ipAddress,
          deviceName: deviceInfo.deviceName,
        }),
      });
      const data = await res.json().catch(() => ({} as any));
      if (!res.ok) {
        setErrorMessage(
          data.detail ||
            'This email is not on the gated access list. Please contact the ICT admin to be added.'
        );
        return;
      }
      // Registration done: send the user to sign in so the router can grant access
      setRegPassword('');
      setRegConfirmPassword('');
      setAuthMode('login');
      setLoginIdentifier(email);
      setLoginPassword('');
      setErrorMessage('Your device is registered. Sign in with your email and password to connect.');
    } catch {
      setErrorMessage('Could not reach the MAPOLY login server. Check your connection and try again.');
    } finally {
      setIsSubmitting(false);
      setAuthStatusMessage(null);
    }
  };

  // Sign Up Submission
  const handleSignUpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    // Validation per user type
    if (regUserType === 'student') {
      if (!regEmail.trim() || !regEmail.includes('@')) {
        setErrorMessage('Please enter a valid student email address.');
        return;
      }
    } else if (regUserType === 'lecturer') {
      if (!regEmail.trim() || !regEmail.includes('@')) {
        setErrorMessage('Please enter your official institutional email.');
        return;
      }
    } else if (regUserType === 'visitor') {
      if (!regEmail.trim() || !regEmail.includes('@')) {
        setErrorMessage('Please enter a valid email address.');
        return;
      }
    } else if (regUserType === 'gated') {
      if (!regEmail.trim() || !regEmail.includes('@')) {
        setErrorMessage('Please enter a valid contact email address.');
        return;
      }
    }

    // Password strength & match check (6 character minimum)
    if (regPassword.length < 6) {
      setErrorMessage('Password is too short. It must contain at least 6 characters.');
      return;
    }
    if (regPassword !== regConfirmPassword) {
      setErrorMessage('Passwords do not match. Please ensure both password fields are identical.');
      return;
    }

    const apiUrl = import.meta.env.VITE_API_URL as string | undefined;
    if (regUserType === 'gated' && apiUrl) {
      if (!deviceInfo.isRouterCaptured) {
        setErrorMessage('This device was not detected by the campus gateway. Please connect to MAPOLY WiFi and open the portal again.');
        return;
      }
      setIsSubmitting(true);
      setAuthStatusMessage('Registering your device...');
      handleGatedRegister(regEmail.trim(), regPassword, apiUrl);
      return;
    }

    setIsSubmitting(true);
    setAuthStatusMessage(`Registering ${regUserType.toUpperCase()} in MAPOLY Directory...`);

    setTimeout(() => {
      setAuthStatusMessage('Granting high-speed wireless campus access...');
      setTimeout(() => {
        setIsSubmitting(false);
        setAuthStatusMessage(null);

        let finalIdentifier = '';

        if (regUserType === 'student') {
          finalIdentifier = regEmail.trim();
        } else if (regUserType === 'lecturer') {
          finalIdentifier = regEmail.trim();
        } else if (regUserType === 'visitor') {
          finalIdentifier = regEmail.trim();
        } else if (regUserType === 'gated') {
          finalIdentifier = regEmail.trim();
        }

        // Store newly registered account in localStorage so user can re-login later
        try {
          const currentStored = localStorage.getItem('mapoly_user_accounts');
          const accountsList = currentStored ? JSON.parse(currentStored) : [];
          accountsList.push({
            userType: regUserType,
            matricNo: finalIdentifier,
            email: regEmail.trim(),
            password: regPassword,
            department: regUserType === 'student' ? 'Computer Science' : regUserType === 'lecturer' ? 'Academic Faculty' : regUserType === 'gated' ? 'Campus Security & Access' : 'Campus Guest',
            level: regUserType === 'student' ? 'ND I' : 'Guest/Staff',
            planName: 'No Plan Subscribed',
            durationLabel: '',
            daysLeft: 0,
            hoursLeft: 0,
          });
          localStorage.setItem('mapoly_user_accounts', JSON.stringify(accountsList));
        } catch {
          // ignore localStorage error
        }

        const newSession: UserSession = {
          isLoggedIn: true,
          userType: regUserType,
          matricNo: finalIdentifier,
          email: regEmail.trim(),
          department: regUserType === 'student' ? 'Computer Science' : regUserType === 'lecturer' ? 'Academic Faculty' : regUserType === 'gated' ? 'Campus Security & Access' : 'Campus Guest',
          level: regUserType === 'student' ? 'ND I' : 'Guest/Staff',
          phone: '08123456789',
          planName: 'No Plan Subscribed',
          durationLabel: '',
          isUnlimitedData: true,
          dataRemainingGB: 0,
          dataTotalGB: 0,
          connectedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          expiresAt: 'No Active Subscription',
          daysLeft: 0,
          hoursLeft: 0,
          expiryDateFormatted: 'No active plan',
          autoRenew: false,
          deviceName: deviceInfo.deviceName,
          ipAddress: deviceInfo.ipAddress,
          macAddress: deviceInfo.macAddress,
          macDetectionSource: deviceInfo.captureSource,
          activeDevices: 1,
          maxDevices: regUserType === 'lecturer' ? 3 : 2,
          linkedDevices: [
            {
              id: 'dev_reg_1',
              name: `${deviceInfo.deviceName} (Registered)`,
              deviceType: deviceInfo.deviceName.toLowerCase().includes('laptop') || deviceInfo.deviceName.toLowerCase().includes('macbook') || deviceInfo.deviceName.toLowerCase().includes('pc') ? 'laptop' : 'phone',
              macAddress: deviceInfo.macAddress,
              ipAddress: deviceInfo.ipAddress,
              isCurrentDevice: true,
              boundPlan: 'No Active Plan',
              daysLeft: 0,
              expiryDateFormatted: 'No active plan',
              autoRenew: false,
              boundAt: 'Today',
              status: 'active',
            },
          ],
        };

        onLoginSuccess(newSession, 'buy-plan');
      }, 700);
    }, 700);
  };

  // Voucher Submission
  const handleVoucherSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!voucherPin.trim()) {
      setErrorMessage('Please enter the 16-digit scratch card PIN.');
      return;
    }
    if (!voucherMatric.trim()) {
      setErrorMessage('Please provide your Matriculation Number or Staff ID.');
      return;
    }

    setIsSubmitting(true);
    setAuthStatusMessage('Validating physical voucher scratch PIN...');

    setTimeout(() => {
      setAuthStatusMessage('Activating 7-Day Unlimited Academic Voucher...');
      setTimeout(() => {
        setIsSubmitting(false);
        setAuthStatusMessage(null);

        const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
        const expiryFormatted =
          futureDate.toLocaleDateString('en-GB', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          }) + ', 23:59 WAT';

        const voucherSession: UserSession = {
          isLoggedIn: true,
          userType: 'student',
          matricNo: voucherMatric.toUpperCase().trim(),
          email: 'voucher.user@mapoly.edu.ng',
          department: 'Science & Technology',
          level: 'ND I',
          phone: '08098765432',
          planName: 'Weekly Unlimited Campus Pass',
          durationLabel: '7 Days (1 Week)',
          isUnlimitedData: true,
          dataRemainingGB: 0,
          dataTotalGB: 0,
          connectedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          expiresAt: '7 Days Left',
          daysLeft: 7,
          hoursLeft: 0,
          expiryDateFormatted: expiryFormatted,
          autoRenew: false,
          deviceName: `${deviceInfo.deviceName} (Voucher Bound)`,
          ipAddress: deviceInfo.ipAddress,
          macAddress: deviceInfo.macAddress,
          macDetectionSource: deviceInfo.captureSource,
          activeDevices: 1,
          maxDevices: 2,
          linkedDevices: [
            {
              id: 'dev_vouch_1',
              name: `${deviceInfo.deviceName} (Voucher Bound)`,
              macAddress: deviceInfo.macAddress,
              ipAddress: deviceInfo.ipAddress,
              isCurrentDevice: true,
              boundPlan: 'Weekly Unlimited Campus Pass',
              boundAt: 'Today',
              status: 'active',
            },
          ],
        };

        onLoginSuccess(voucherSession);
      }, 700);
    }, 700);
  };

  return (
    <div className="bg-white rounded-2xl shadow-xl shadow-brand-950/10 border border-brand-200 overflow-hidden w-full text-brand-950">
      {/* Top Banner Header */}
      <div className="bg-[#F4364A] text-white px-4 py-5 sm:px-8 sm:py-6 text-center border-b border-brand-700">
        <div className="flex justify-center mb-3">
          <BrandLogo className="w-12 h-12 shadow-md" />
        </div>
        <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold font-display tracking-tight text-white">
          Welcome to MAPOLY WiFi
        </h1>
        {/* Device MAC Capture Ribbon */}
        <div className="mt-3 inline-flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 bg-brand-700/80 border border-white/30 px-3 py-1.5 rounded-xl sm:rounded-full text-xs text-white max-w-full">
          <Radio className="w-3.5 h-3.5 text-white shrink-0" />
          <span>Device MAC:</span>
          <span className="font-mono font-bold text-white tracking-wider break-all">{deviceInfo.macAddress}</span>
        </div>
      </div>

      {/* Main Body Forms */}
      <div className="p-4 sm:p-6 md:p-8">
        {/* Error message alert */}
        {errorMessage && (
          <div className="mb-5 p-3.5 bg-white border-2 border-[#F4364A] rounded-xl flex items-start gap-3 text-brand-950 text-xs sm:text-sm font-semibold animate-in fade-in duration-150 shadow-xs">
            <AlertCircle className="w-4 h-4 text-[#F4364A] shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Loading / Connecting Status Overlay */}
        {isSubmitting && (
          <div className="mb-6 p-4 bg-brand-50 border border-brand-300 rounded-xl text-center">
            <div className="inline-block animate-spin rounded-full h-7 w-7 border-3 border-[#F4364A] border-t-transparent mb-2"></div>
            <p className="text-sm font-semibold text-brand-950">{authStatusMessage}</p>
            <p className="text-xs text-brand-800 mt-1">Authenticating with MAPOLY RADIUS</p>
          </div>
        )}

        {/* FORM 1: LOGIN FORM */}
        {authMode === 'login' && (
          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-brand-950">
                  Email Address
                </label>
              </div>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-brand-700">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  type="email"
                  required
                  value={loginIdentifier}
                  onChange={(e) => setLoginIdentifier(e.target.value)}
                  placeholder="e.g. student@mapoly.edu.ng"
                  className="w-full pl-10 pr-4 py-2.5 bg-white border border-brand-300 rounded-xl text-base sm:text-sm text-brand-950 placeholder:text-brand-800/40 focus:outline-none focus:ring-2 focus:ring-[#F4364A]"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-brand-950">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => alert('To reset your MAPOLY WiFi password, please visit the ICT Directorate.')}
                  className="text-xs text-brand-700 hover:text-brand-950 hover:underline"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-brand-700">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type={showLoginPassword ? 'text' : 'password'}
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full pl-10 pr-11 py-2.5 bg-white border border-brand-300 rounded-xl text-base sm:text-sm text-brand-950 placeholder:text-brand-800/40 focus:outline-none focus:ring-2 focus:ring-[#F4364A] transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowLoginPassword(!showLoginPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-brand-700 hover:text-brand-950 cursor-pointer"
                  title={showLoginPassword ? 'Hide password' : 'Show password'}
                >
                  {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberDevice}
                  onChange={(e) => setRememberDevice(e.target.checked)}
                  className="w-4 h-4 text-[#F4364A] accent-[#F4364A] rounded border-brand-300 focus:ring-[#F4364A]"
                />
                <span className="text-xs text-brand-800">Remember this device MAC</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 px-4 bg-[#F4364A] hover:bg-brand-700 active:scale-[0.99] text-white font-bold text-sm rounded-xl shadow-md shadow-brand-900/20 transition-all flex items-center justify-center gap-2 group disabled:opacity-60 cursor-pointer"
            >
              <Wifi className="w-4 h-4" />
              <span>Login</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </button>

            {/* Seamless Switch to Sign Up without page reload */}
            <div className="pt-4 border-t border-brand-100 text-center">
              <p className="text-xs text-brand-800">
                New user needing network access?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('signup');
                    setErrorMessage(null);
                  }}
                  className="font-bold text-[#F4364A] hover:text-brand-950 hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  Create Account / Sign Up
                  <ArrowRight className="w-3 h-3" />
                </button>
              </p>
            </div>
          </form>
        )}

        {/* FORM 2: SIGN UP / REGISTRATION FORM WITH USER TYPE DROPDOWN FIRST */}
        {authMode === 'signup' && (
          <form onSubmit={handleSignUpSubmit} className="space-y-4">
            {/* 1. USER TYPE FIRST (WITH A DROP DOWN MENU) */}
            <div className="p-3.5 bg-brand-50/70 border border-brand-300 rounded-xl space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold uppercase tracking-wider text-brand-950 flex items-center gap-1.5">
                  <BadgeCheck className="w-4 h-4 text-[#F4364A]" />
                  <span>Select User Type</span>
                </label>
                <span className="text-[11px] text-brand-800 font-bold uppercase">
                  {regUserType} Access
                </span>
              </div>
              <select
                value={regUserType}
                onChange={(e) => {
                  setRegUserType(e.target.value as 'student' | 'lecturer' | 'visitor' | 'gated');
                  setErrorMessage(null);
                }}
                className="w-full px-3.5 py-2.5 bg-white border border-brand-300 rounded-lg text-sm font-semibold text-brand-950 focus:outline-none focus:ring-2 focus:ring-[#F4364A] cursor-pointer shadow-xs"
              >
                <option value="student">Student (Polytechnic ND/HND Student)</option>
                <option value="lecturer">Lecturer (Academic & Teaching Staff)</option>
                <option value="visitor">Visitor (Campus Guest / Temporary Access)</option>
                <option value="gated">Gated (Campus Pass / Gated Personnel)</option>
              </select>
              <p className="text-[11px] text-brand-800">
                {regUserType === 'student' && 'Requires Student Email and Password.'}
                {regUserType === 'lecturer' && 'Requires Institutional Email and Password.'}
                {regUserType === 'visitor' && 'Quick guest registration: Email and Password only.'}
                {regUserType === 'gated' && 'Requires Contact Email and Password.'}
              </p>
            </div>

            {/* CONDITIONAL FIELDS BASED ON USER TYPE */}

            {/* A. If its STUDENT: collect student email, password & confirm */}
            {regUserType === 'student' && (
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-brand-950 mb-1.5">
                  Student Email
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-brand-700">
                    <Mail className="w-4 h-4" />
                  </div>
                  <input
                    type="email"
                    required
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="student@mapoly.edu.ng"
                    className="w-full pl-10 pr-4 py-2.5 bg-white border border-brand-300 rounded-xl text-sm text-brand-950 placeholder:text-brand-800/40 focus:outline-none focus:ring-2 focus:ring-[#F4364A]"
                  />
                </div>
              </div>
            )}

            {/* B. If its LECTURER: collect institutional email, password & confirm */}
            {regUserType === 'lecturer' && (
              <>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-brand-950 mb-1.5">
                      Institutional Email
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-brand-700">
                        <Mail className="w-4 h-4" />
                      </div>
                      <input
                        type="email"
                        required
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        placeholder="adeleke.b@mapoly.edu.ng"
                        className="w-full pl-10 pr-4 py-2.5 bg-white border border-brand-300 rounded-xl text-sm text-brand-950 placeholder:text-brand-800/40 focus:outline-none focus:ring-2 focus:ring-[#F4364A]"
                      />
                    </div>
                  </div>

</div>
              </>
            )}

            {/* C. If its VISITOR: collect email and password & confirm */}
            {regUserType === 'visitor' && (
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-brand-950 mb-1.5">
                  Visitor Email Address
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-brand-700">
                    <Mail className="w-4 h-4" />
                  </div>
                  <input
                    type="email"
                    required
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="visitor.guest@gmail.com"
                    className="w-full pl-10 pr-4 py-2.5 bg-white border border-brand-300 rounded-xl text-sm text-brand-950 placeholder:text-brand-800/40 focus:outline-none focus:ring-2 focus:ring-[#F4364A]"
                  />
                </div>
                <p className="text-[11px] text-brand-800 mt-1">
                  We send your temporary access token to this email address.
                </p>
              </div>
            )}

            {/* D. If its GATED: collect contact email, password & confirm */}
            {regUserType === 'gated' && (
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-brand-950 mb-1.5">
                  Contact Email (must be added by ICT admin)
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-brand-700">
                    <Mail className="w-4 h-4" />
                  </div>
                  <input
                    type="email"
                    required
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="contact@company.com"
                    className="w-full pl-10 pr-4 py-2.5 bg-white border border-brand-300 rounded-xl text-sm text-brand-950 placeholder:text-brand-800/40 focus:outline-none focus:ring-2 focus:ring-[#F4364A]"
                  />
                </div>
              </div>
            )}


            {/* PASSWORD AND CONFIRM PASSWORD (WITH PREVIEW & 6-CHARACTER STRENGTH CHECK) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-brand-950">
                    Password
                  </label>
                  <span className={`text-[11px] font-semibold ${strength.textClass}`}>
                    {strength.text}
                  </span>
                </div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-brand-700">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    type={showRegPassword ? 'text' : 'password'}
                    required
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="Min 6 characters"
                    className="w-full pl-10 pr-11 py-2.5 bg-white border border-brand-300 rounded-xl text-sm text-brand-950 placeholder:text-brand-800/40 focus:outline-none focus:ring-2 focus:ring-[#F4364A]"
                  />
                  {/* PASSWORD PREVIEW BUTTON */}
                  <button
                    type="button"
                    onClick={() => setShowRegPassword(!showRegPassword)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-brand-700 hover:text-brand-950 cursor-pointer"
                    title={showRegPassword ? 'Hide password' : 'Show password preview'}
                  >
                    {showRegPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                {/* 6-CHARACTER STRENGTH CHECK METER */}
                <div className="mt-2 space-y-1.5">
                  <div className="grid grid-cols-4 gap-1 h-1.5">
                    <div
                      className={`h-full rounded-full transition-colors ${
                        strength.score >= 1 ? strength.color : 'bg-brand-100'
                      }`}
                    ></div>
                    <div
                      className={`h-full rounded-full transition-colors ${
                        strength.score >= 2 ? strength.color : 'bg-brand-100'
                      }`}
                    ></div>
                    <div
                      className={`h-full rounded-full transition-colors ${
                        strength.score >= 3 ? strength.color : 'bg-brand-100'
                      }`}
                    ></div>
                    <div
                      className={`h-full rounded-full transition-colors ${
                        strength.score >= 4 ? strength.color : 'bg-brand-100'
                      }`}
                    ></div>
                  </div>

                  <div className="flex items-center gap-1.5 text-[11px]">
                    {passwordLengthMet ? (
                      <span className="text-brand-800 flex items-center gap-1 font-bold">
                        <Check className="w-3 h-3 stroke-[3]" /> 6+ characters (requirement met)
                      </span>
                    ) : (
                      <span className="text-brand-700 flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#F4364A]"></span> Min 6 characters required
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-brand-950">
                    Confirm Password
                  </label>
                  {passwordsMatch && (
                    <span className="text-[11px] text-brand-800 font-bold flex items-center gap-1">
                      <Check className="w-3 h-3 stroke-[3]" /> Matches
                    </span>
                  )}
                </div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-brand-700">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    type={showRegConfirmPassword ? 'text' : 'password'}
                    required
                    value={regConfirmPassword}
                    onChange={(e) => setRegConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className="w-full pl-10 pr-11 py-2.5 bg-white border border-brand-300 rounded-xl text-sm text-brand-950 placeholder:text-brand-800/40 focus:outline-none focus:ring-2 focus:ring-[#F4364A]"
                  />
                  {/* CONFIRM PASSWORD PREVIEW BUTTON */}
                  <button
                    type="button"
                    onClick={() => setShowRegConfirmPassword(!showRegConfirmPassword)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-brand-700 hover:text-brand-950 cursor-pointer"
                    title={showRegConfirmPassword ? 'Hide password' : 'Show password preview'}
                  >
                    {showRegConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <p className="text-[11px] text-brand-800 mt-2">
                  Must exactly match your password above.
                </p>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 px-4 bg-[#F4364A] hover:bg-brand-700 active:scale-[0.99] text-white font-bold text-sm rounded-xl shadow-md shadow-brand-900/20 transition-all flex items-center justify-center gap-2 group disabled:opacity-60 cursor-pointer mt-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Create {regUserType.charAt(0).toUpperCase() + regUserType.slice(1)} Account & Choose Plan</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </button>

            {/* Seamless Switch back to Login without page reload */}
            <div className="pt-4 border-t border-brand-100 text-center">
              <p className="text-xs text-brand-800">
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('login');
                    setErrorMessage(null);
                  }}
                  className="font-bold text-[#F4364A] hover:text-brand-950 hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  Sign In Here
                  <ArrowRight className="w-3 h-3" />
                </button>
              </p>
            </div>
          </form>
        )}

        {/* FORM 3: VOUCHER PIN REDEMPTION */}
        {authMode === 'voucher' && (
          <form onSubmit={handleVoucherSubmit} className="space-y-4">
            <div className="p-3 bg-brand-50 border border-brand-300 rounded-xl flex items-center justify-between text-xs text-brand-950">
              <div className="flex items-center gap-2">
                <Ticket className="w-4 h-4 text-[#F4364A] shrink-0" />
                <span>Physical scratch cards available at MAPOLY ICT Center & Poly Mart.</span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-brand-950 mb-1.5">
                16-Digit Scratch Card Voucher PIN
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-brand-700">
                  <KeyRound className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  required
                  value={voucherPin}
                  onChange={(e) => setVoucherPin(e.target.value)}
                  placeholder="e.g. MAPOLY-8492-4910-3841"
                  className="w-full pl-10 pr-4 py-2.5 bg-white border border-brand-300 rounded-xl text-sm text-brand-950 placeholder:text-brand-800/40 focus:outline-none focus:ring-2 focus:ring-[#F4364A] font-mono tracking-wider"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-brand-950 mb-1.5">
                Matriculation / Staff ID / Email
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-brand-700">
                  <User className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  required
                  value={voucherMatric}
                  onChange={(e) => setVoucherMatric(e.target.value)}
                  placeholder="e.g. 2024/HND/ELE/0088 or MAP/STAFF/0412"
                  className="w-full pl-10 pr-4 py-2.5 bg-white border border-brand-300 rounded-xl text-sm text-brand-950 placeholder:text-brand-800/40 focus:outline-none focus:ring-2 focus:ring-[#F4364A] uppercase font-mono"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 px-4 bg-[#F4364A] hover:bg-brand-700 active:scale-[0.99] text-white font-bold text-sm rounded-xl shadow-md shadow-brand-900/20 transition-all flex items-center justify-center gap-2 group disabled:opacity-60 cursor-pointer"
            >
              <Ticket className="w-4 h-4" />
              <span>Redeem Voucher & Activate Access</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </button>

            <div className="pt-4 border-t border-brand-100 text-center">
              <p className="text-xs text-brand-800">
                Want to sign in with an account instead?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('login');
                    setErrorMessage(null);
                  }}
                  className="font-bold text-[#F4364A] hover:text-brand-950 hover:underline cursor-pointer"
                >
                  Return to Login
                </button>
              </p>
            </div>
          </form>
        )}

      </div>

      {/* Device MAC Details Modal */}
      <DeviceMacModal
        isOpen={showMacModal}
        onClose={() => setShowMacModal(false)}
        currentMac={deviceInfo.macAddress}
        onUpdateMac={(newMac) => {
          setDeviceInfo((prev) => ({
            ...prev,
            macAddress: newMac,
            isRouterCaptured: true,
            captureSource: 'Custom / Router Redirection Simulated',
          }));
        }}
      />
    </div>
  );
};
