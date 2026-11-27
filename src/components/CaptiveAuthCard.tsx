import React, { useEffect, useState } from 'react';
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
  ExternalLink,
} from 'lucide-react';
import { UserSession } from '../types';
import {
  getCapturedDeviceInfo,
  isAndroidDevice,
  openInChromeUrl,
} from '../utils/deviceInfo';
import { DeviceMacModal } from './DeviceMacModal';
import { BrandLogo } from './BrandLogo';
import { apiGetMe, apiLogin, apiLogout, apiRegister, mapMeToSession } from '../lib/api';

interface CaptiveAuthCardProps {
  initialAuthMode?: 'login' | 'signup' | 'voucher';
  onAuthModeChange?: (mode: 'login' | 'signup' | 'voucher') => void;
  onLoginSuccess: (
    session: UserSession,
    targetTab?: 'overview' | 'manage-devices' | 'buy-plan' | 'profile' | 'settings'
  ) => void;
}

export const CaptiveAuthCard: React.FC<CaptiveAuthCardProps> = ({
  initialAuthMode = 'login',
  onAuthModeChange,
  onLoginSuccess,
}) => {
  // Device Hardware MAC Info
  const [deviceInfo, setDeviceInfo] = useState(getCapturedDeviceInfo());
  const [showMacModal, setShowMacModal] = useState(false);

  // Mode: 'login' | 'signup' | 'voucher'
  const [authMode, setAuthMode] = useState<'login' | 'signup' | 'voucher'>(initialAuthMode);

  useEffect(() => {
    setAuthMode(initialAuthMode);
  }, [initialAuthMode]);

  const switchAuthMode = (mode: 'login' | 'signup' | 'voucher') => {
    setAuthMode(mode);
    onAuthModeChange?.(mode);
  };

  // Login form state
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [rememberDevice, setRememberDevice] = useState(true);
  const [showLoginPassword, setShowLoginPassword] = useState(false);


  // Sign up form state
  const [regUserType, setRegUserType] = useState<'student' | 'lecturer' | 'guest' | 'gated'>('student');
  const [regMatricNo, setRegMatricNo] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regMac, setRegMac] = useState('');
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
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Password strength calculation (evaluates 6+ characters and complexity)
  const passwordLengthMet = regPassword.length >= 6;
  const hasLetters = /[a-zA-Z]/.test(regPassword);
  const hasNumbers = /[0-9]/.test(regPassword);
  const passwordsMatch = regConfirmPassword.length > 0 && regPassword === regConfirmPassword;

  const calculateStrength = () => {
    if (regPassword.length === 0) {
      return { score: 0, text: 'Enter password', color: 'bg-[#D4D4D4]', textClass: 'text-[#555555]' };
    }
    if (regPassword.length < 6) {
      return {
        score: 1,
        text: `Weak (${6 - regPassword.length} more chars needed)`,
        color: 'bg-[#F0A030]',
        textClass: 'text-[#1B2A4A] font-medium',
      };
    }
    if (hasLetters && hasNumbers && regPassword.length >= 8) {
      return { score: 4, text: 'Strong Password', color: 'bg-[#3D1152]', textClass: 'text-[#3D1152] font-bold' };
    }
    if (hasLetters && hasNumbers) {
      return { score: 3, text: 'Good Password', color: 'bg-[#1B2A4A]', textClass: 'text-[#1B2A4A] font-semibold' };
    }
    return { score: 2, text: 'Moderate (6+ chars)', color: 'bg-[#F0A030]', textClass: 'text-[#1B2A4A] font-medium' };
  };

  const strength = calculateStrength();

  const redirectToMikrotik = (username: string, token: string) => {
    const sep = deviceInfo.linkLogin.includes('?') ? '&' : '?';
    const dst = deviceInfo.linkOrig ? `&dst=${encodeURIComponent(deviceInfo.linkOrig)}` : '';
    window.location.href =
      `${deviceInfo.linkLogin}${sep}username=${encodeURIComponent(username)}` +
      `&password=${encodeURIComponent(token)}${dst}`;
  };

  // Real login against https://eduwifi.name.ng/api/login
  const handleApiLogin = async (email: string, password: string) => {
    const effectiveMac =
      deviceInfo.isRouterCaptured && deviceInfo.macAddress
        ? deviceInfo.macAddress.trim().toUpperCase()
        : '';

    try {
      const data = await apiLogin({
        email,
        password,
        ...(effectiveMac
          ? {
              mac: effectiveMac,
              ip: deviceInfo.ipAddress || null,
              deviceName: deviceInfo.deviceName || null,
            }
          : {}),
      });

      setAuthStatusMessage('Loading your account & device status...');
      const me = await apiGetMe();

      if (me.is_admin) {
        await apiLogout().catch(() => {});
        setErrorMessage('Admins sign in at /login/admin');
        return;
      }

      // If router gateway login URL and one-time RADIUS token are available for an active plan, hand off to MikroTik
      if (effectiveMac && data.has_active_plan && data.token && deviceInfo.linkLogin) {
        redirectToMikrotik(data.username || email, data.token);
        return;
      }

      const session = mapMeToSession(me, deviceInfo);
      // Sign-in without a MAC opens dashboard overview with no connect action
      if (!effectiveMac) {
        onLoginSuccess(session, 'overview');
        return;
      }
      const needsPlan = !data.has_active_plan && session.userType !== 'gated';
      onLoginSuccess(session, needsPlan ? 'buy-plan' : 'overview');
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Could not reach the MAPOLY login server. Check your connection and try again.'
      );
    } finally {
      setIsSubmitting(false);
      setAuthStatusMessage(null);
    }
  };

  // Login Submission
  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const identifier = loginIdentifier.trim();
    if (!identifier) {
      setErrorMessage('Please enter your email address.');
      return;
    }
    if (!identifier.includes('@')) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }
    if (!loginPassword) {
      setErrorMessage('Please enter your WiFi password.');
      return;
    }

    setIsSubmitting(true);
    setAuthStatusMessage('Signing in to MAPOLY WiFi...');
    handleApiLogin(identifier, loginPassword);
  };

  // Real registration against https://eduwifi.name.ng/api/auth/register
  const handleApiRegister = async (
    userType: 'student' | 'lecturer' | 'guest' | 'gated',
    email: string,
    password: string,
    matricNo?: string,
    optionalMac?: string
  ) => {
    const cleanMac = (optionalMac || '').trim().toUpperCase();
    try {
      await apiRegister({
        user_type: userType,
        email,
        password,
        ...(cleanMac
          ? {
              mac: cleanMac,
              ...(deviceInfo.isRouterCaptured && deviceInfo.ipAddress
                ? { ip: deviceInfo.ipAddress }
                : {}),
              ...(deviceInfo.deviceName ? { deviceName: deviceInfo.deviceName } : {}),
            }
          : {}),
        matric_no: userType === 'student' && matricNo ? matricNo : null,
      });

      setRegPassword('');
      setRegConfirmPassword('');
      setRegMac('');
      switchAuthMode('login');
      setLoginIdentifier(email);
      setLoginPassword('');
      setErrorMessage(null);
      setSuccessMessage(
        cleanMac
          ? 'Device registered. Sign in to connect.'
          : 'Account created. Sign in on a device to connect it.'
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : userType === 'gated'
            ? 'This email is not on the gated access list. Please contact the ICT admin to be added.'
            : 'Could not complete registration. Please check your details and try again.'
      );
    } finally {
      setIsSubmitting(false);
      setAuthStatusMessage(null);
    }
  };

  // Sign Up Submission
  const handleSignUpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (regUserType === 'student' && !regMatricNo.trim()) {
      setErrorMessage('Please enter your Student Matriculation Number.');
      return;
    }

    if (!regEmail.trim() || !regEmail.includes('@')) {
      setErrorMessage('Please enter a valid email address.');
      return;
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

    setIsSubmitting(true);
    setAuthStatusMessage(
      regUserType === 'gated'
        ? 'Registering your gated account...'
        : `Registering ${regUserType.toUpperCase()} account...`
    );
    handleApiRegister(
      regUserType,
      regEmail.trim(),
      regPassword,
      regUserType === 'student' ? regMatricNo.trim().toUpperCase() : undefined,
      regMac
    );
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
          points: 0,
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
    <div className="bg-white rounded-2xl shadow-xl shadow-[#1B2A4A]/10 border border-[#D4D4D4] overflow-hidden w-full text-[#222222]">
      {/* Top Banner Header */}
      <div className="bg-[#3D1152] text-white px-4 py-5 sm:px-8 sm:py-6 text-center border-b border-[#2C0B3C]">
        <div className="flex justify-center mb-3">
          <BrandLogo className="w-14 h-14 rounded-xl shadow-md" />
        </div>
        <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold font-display tracking-tight text-white">
          Welcome to <span className="text-[#F0A030]">MAPOLY WiFi</span>
        </h1>
        {/* Device MAC Capture Ribbon */}
        {deviceInfo.isRouterCaptured && deviceInfo.macAddress ? (
          <div className="mt-3 inline-flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 bg-[#1B2A4A] border border-[#F0A030]/60 px-3 py-1.5 rounded-xl sm:rounded-full text-xs text-white max-w-full">
            <Radio className="w-3.5 h-3.5 text-[#F0A030] shrink-0" />
            <span>Device MAC:</span>
            <span className="font-mono font-bold text-white tracking-wider break-all">{deviceInfo.macAddress}</span>
          </div>
        ) : (
          <p className="mt-2 text-xs text-white/85">
            Campus WiFi Account &amp; Plan Portal
          </p>
        )}
      </div>

      {/* Main Body Forms */}
      <div className="p-4 sm:p-6 md:p-8">
        {/* Temporary UA diagnostic (Step 1) */}
        {typeof navigator !== 'undefined' && (
          <p className="mb-4 text-[11px] font-mono text-[#666666] break-all">
            UA: {navigator.userAgent}
          </p>
        )}

        {/* Success message alert */}
        {successMessage && (
          <div className="mb-5 p-3.5 bg-[#F2F2F2] border-2 border-[#3D1152] rounded-xl flex items-start gap-3 text-[#1B2A4A] text-xs sm:text-sm font-semibold animate-in fade-in duration-150 shadow-xs">
            <CheckCircle2 className="w-4 h-4 text-[#3D1152] shrink-0 mt-0.5" />
            <span>{successMessage}</span>
          </div>
        )}

        {/* Error message alert */}
        {errorMessage && (
          <div className="mb-5 p-3.5 bg-[#F2F2F2] border-2 border-[#3D1152] rounded-xl flex items-start gap-3 text-[#222222] text-xs sm:text-sm font-semibold animate-in fade-in duration-150 shadow-xs">
            <AlertCircle className="w-4 h-4 text-[#3D1152] shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Loading / Connecting Status Overlay */}
        {isSubmitting && (
          <div className="mb-6 p-4 bg-[#F2F2F2] border border-[#D4D4D4] rounded-xl text-center">
            <div className="inline-block animate-spin rounded-full h-7 w-7 border-3 border-[#3D1152] border-t-transparent mb-2"></div>
            <p className="text-sm font-semibold text-[#1B2A4A]">{authStatusMessage}</p>
            <p className="text-xs text-[#555555] mt-1">Authenticating with MAPOLY RADIUS</p>
          </div>
        )}

        {/* FORM 1: LOGIN FORM */}
        {authMode === 'login' && (
          <>
            {isAndroidDevice() && getCapturedDeviceInfo().isRouterCaptured && (
              <div className="mb-5 p-4 bg-[#F2F2F2] border border-[#D4D4D4] rounded-xl space-y-2 text-center">
                <a
                  href={openInChromeUrl()}
                  className="w-full py-3 px-4 bg-[#F0A030] hover:bg-[#3D1152] active:scale-[0.99] text-[#222222] hover:text-white font-bold text-sm rounded-xl shadow-md shadow-[#1B2A4A]/15 transition-all flex items-center justify-center gap-2 no-underline"
                >
                  <ExternalLink className="w-4 h-4 shrink-0" />
                  <span>Open in Chrome to log in</span>
                </a>
                <p className="text-xs text-[#222222]">
                  If nothing happens, tap the ⋮ menu at the top and choose Open in browser.
                </p>
              </div>
            )}

            <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-[#1B2A4A]">
                  Email Address
                </label>
              </div>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#555555]">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  type="email"
                  required
                  value={loginIdentifier}
                  onChange={(e) => setLoginIdentifier(e.target.value)}
                  placeholder="e.g. student@mapoly.edu.ng"
                  className="w-full pl-10 pr-4 py-2.5 bg-white border border-[#CCCCCC] rounded-xl text-base sm:text-sm text-[#222222] placeholder:text-[#777777] focus:outline-none focus:ring-2 focus:ring-[#3D1152] focus:border-[#3D1152]"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-[#1B2A4A]">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setErrorMessage('To reset your MAPOLY WiFi password, please visit the ICT Directorate.')
                  }
                  className="text-xs font-semibold text-[#1B2A4A] hover:text-[#3D1152] hover:underline cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#555555]">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type={showLoginPassword ? 'text' : 'password'}
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full pl-10 pr-11 py-2.5 bg-white border border-[#CCCCCC] rounded-xl text-base sm:text-sm text-[#222222] placeholder:text-[#777777] focus:outline-none focus:ring-2 focus:ring-[#3D1152] focus:border-[#3D1152] transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowLoginPassword(!showLoginPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-[#555555] hover:text-[#1B2A4A] cursor-pointer"
                  title={showLoginPassword ? 'Hide password' : 'Show password'}
                >
                  {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {deviceInfo.isRouterCaptured && deviceInfo.macAddress && (
              <div className="flex items-center justify-between pt-1">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberDevice}
                    onChange={(e) => setRememberDevice(e.target.checked)}
                    className="w-4 h-4 text-[#3D1152] accent-[#3D1152] rounded border-[#CCCCCC] focus:ring-[#3D1152]"
                  />
                  <span className="text-xs text-[#222222]">Remember this device MAC</span>
                </label>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 px-4 bg-[#F0A030] hover:bg-[#3D1152] active:scale-[0.99] text-[#222222] hover:text-white font-bold text-sm rounded-xl shadow-md shadow-[#1B2A4A]/15 transition-all flex items-center justify-center gap-2 group disabled:opacity-60 cursor-pointer"
            >
              <Wifi className="w-4 h-4" />
              <span>Login</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </button>

            {/* Seamless Switch to Sign Up without page reload */}
            <div className="pt-4 border-t border-[#E2E2E2] text-center">
              <p className="text-xs text-[#222222]">
                New user needing network access?{' '}
                <button
                  type="button"
                  onClick={() => {
                    switchAuthMode('signup');
                    setErrorMessage(null);
                    setSuccessMessage(null);
                  }}
                  className="font-bold text-[#1B2A4A] hover:text-[#3D1152] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  Create Account / Sign Up
                  <ArrowRight className="w-3 h-3" />
                </button>
              </p>
            </div>
          </form>
          </>
        )}

        {/* FORM 2: SIGN UP / REGISTRATION FORM WITH USER TYPE DROPDOWN FIRST */}
        {authMode === 'signup' && (
          <form onSubmit={handleSignUpSubmit} className="space-y-4">
            {/* 1. USER TYPE FIRST (WITH A DROP DOWN MENU) */}
            <div className="p-3.5 bg-[#F2F2F2] border border-[#D4D4D4] rounded-xl space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold uppercase tracking-wider text-[#1B2A4A] flex items-center gap-1.5">
                  <BadgeCheck className="w-4 h-4 text-[#3D1152]" />
                  <span>Select User Type</span>
                </label>
                <span className="text-[11px] bg-[#F0A030] text-[#222222] px-2 py-0.5 rounded-full font-bold uppercase">
                  {regUserType} Access
                </span>
              </div>
              <select
                value={regUserType}
                onChange={(e) => {
                  setRegUserType(e.target.value as 'student' | 'lecturer' | 'guest' | 'gated');
                  setErrorMessage(null);
                }}
                className="w-full px-3.5 py-2.5 bg-white border border-[#CCCCCC] rounded-lg text-sm font-semibold text-[#222222] focus:outline-none focus:ring-2 focus:ring-[#3D1152] focus:border-[#3D1152] cursor-pointer shadow-xs"
              >
                <option value="student">Student (Polytechnic ND/HND Student)</option>
                <option value="lecturer">Lecturer (Academic & Teaching Staff)</option>
                <option value="guest">Visitor / Guest (Temporary Campus Access)</option>
                <option value="gated">Gated (Campus Pass / Gated Personnel)</option>
              </select>
              <p className="text-[11px] text-[#555555]">
                {regUserType === 'student' && 'Requires Matriculation Number, Student Email, and Password.'}
                {regUserType === 'lecturer' && 'Requires Institutional Email and Password.'}
                {regUserType === 'guest' && 'Quick guest registration: Email and Password only.'}
                {regUserType === 'gated' && 'Requires Contact Email and Password.'}
              </p>
            </div>

            {/* CONDITIONAL FIELDS BASED ON USER TYPE */}

            {/* A. If its STUDENT: collect matric no, student email, password & confirm */}
            {regUserType === 'student' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#1B2A4A] mb-1.5">
                    Matriculation Number
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#555555]">
                      <User className="w-4 h-4" />
                    </div>
                    <input
                      type="text"
                      required
                      maxLength={50}
                      value={regMatricNo}
                      onChange={(e) => setRegMatricNo(e.target.value)}
                      placeholder="e.g. 20/69/0142"
                      className="w-full pl-10 pr-4 py-2.5 bg-white border border-[#CCCCCC] rounded-xl text-sm font-mono uppercase text-[#222222] placeholder:normal-case placeholder:font-sans placeholder:text-[#777777] focus:outline-none focus:ring-2 focus:ring-[#3D1152] focus:border-[#3D1152]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#1B2A4A] mb-1.5">
                    Student Email
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#555555]">
                      <Mail className="w-4 h-4" />
                    </div>
                    <input
                      type="email"
                      required
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder="student@mapoly.edu.ng"
                      className="w-full pl-10 pr-4 py-2.5 bg-white border border-[#CCCCCC] rounded-xl text-sm text-[#222222] placeholder:text-[#777777] focus:outline-none focus:ring-2 focus:ring-[#3D1152] focus:border-[#3D1152]"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* B. If its LECTURER: collect institutional email, password & confirm */}
            {regUserType === 'lecturer' && (
              <>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#1B2A4A] mb-1.5">
                      Institutional Email
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#555555]">
                        <Mail className="w-4 h-4" />
                      </div>
                      <input
                        type="email"
                        required
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        placeholder="adeleke.b@mapoly.edu.ng"
                        className="w-full pl-10 pr-4 py-2.5 bg-white border border-[#CCCCCC] rounded-xl text-sm text-[#222222] placeholder:text-[#777777] focus:outline-none focus:ring-2 focus:ring-[#3D1152] focus:border-[#3D1152]"
                      />
                    </div>
                  </div>

</div>
              </>
            )}

            {/* C. If its GUEST: collect email and password & confirm */}
            {regUserType === 'guest' && (
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#1B2A4A] mb-1.5">
                  Visitor / Guest Email Address
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#555555]">
                    <Mail className="w-4 h-4" />
                  </div>
                  <input
                    type="email"
                    required
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="visitor.guest@gmail.com"
                    className="w-full pl-10 pr-4 py-2.5 bg-white border border-[#CCCCCC] rounded-xl text-sm text-[#222222] placeholder:text-[#777777] focus:outline-none focus:ring-2 focus:ring-[#3D1152] focus:border-[#3D1152]"
                  />
                </div>
                <p className="text-[11px] text-[#555555] mt-1">
                  Used to manage your campus WiFi passes and receipts.
                </p>
              </div>
            )}

            {/* D. If its GATED: collect contact email, password & confirm */}
            {regUserType === 'gated' && (
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#1B2A4A] mb-1.5">
                  Contact Email (must be added by ICT admin)
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#555555]">
                    <Mail className="w-4 h-4" />
                  </div>
                  <input
                    type="email"
                    required
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="contact@company.com"
                    className="w-full pl-10 pr-4 py-2.5 bg-white border border-[#CCCCCC] rounded-xl text-sm text-[#222222] placeholder:text-[#777777] focus:outline-none focus:ring-2 focus:ring-[#3D1152] focus:border-[#3D1152]"
                  />
                </div>
              </div>
            )}


            {/* OPTIONAL DEVICE MAC ADDRESS FIELD */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-[#1B2A4A]">
                  Device MAC Address (Optional)
                </label>
                {deviceInfo.isRouterCaptured &&
                  deviceInfo.macAddress &&
                  regMac.trim().toUpperCase() !== deviceInfo.macAddress.toUpperCase() && (
                    <button
                      type="button"
                      onClick={() => setRegMac(deviceInfo.macAddress)}
                      className="text-[11px] font-bold text-[#3D1152] hover:underline cursor-pointer"
                    >
                      Use detected MAC ({deviceInfo.macAddress})
                    </button>
                  )}
              </div>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#555555]">
                  <Radio className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  value={regMac}
                  onChange={(e) => setRegMac(e.target.value)}
                  placeholder="AA:BB:CC:DD:EE:FF (optional)"
                  className="w-full pl-10 pr-4 py-2.5 bg-white border border-[#CCCCCC] rounded-xl text-sm font-mono uppercase text-[#222222] placeholder:normal-case placeholder:font-sans placeholder:text-[#777777] focus:outline-none focus:ring-2 focus:ring-[#3D1152] focus:border-[#3D1152]"
                />
              </div>
              <p className="text-[11px] text-[#555555] mt-1">
                Optional. Leave blank to create your account first and sign in on a device later.
              </p>
            </div>

            {/* PASSWORD AND CONFIRM PASSWORD (WITH PREVIEW & 6-CHARACTER STRENGTH CHECK) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-[#1B2A4A]">
                    Password
                  </label>
                  <span className={`text-[11px] font-semibold ${strength.textClass}`}>
                    {strength.text}
                  </span>
                </div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#555555]">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    type={showRegPassword ? 'text' : 'password'}
                    required
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="Min 6 characters"
                    className="w-full pl-10 pr-11 py-2.5 bg-white border border-[#CCCCCC] rounded-xl text-sm text-[#222222] placeholder:text-[#777777] focus:outline-none focus:ring-2 focus:ring-[#3D1152] focus:border-[#3D1152]"
                  />
                  {/* PASSWORD PREVIEW BUTTON */}
                  <button
                    type="button"
                    onClick={() => setShowRegPassword(!showRegPassword)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-[#555555] hover:text-[#1B2A4A] cursor-pointer"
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
                        strength.score >= 1 ? strength.color : 'bg-[#D4D4D4]'
                      }`}
                    ></div>
                    <div
                      className={`h-full rounded-full transition-colors ${
                        strength.score >= 2 ? strength.color : 'bg-[#D4D4D4]'
                      }`}
                    ></div>
                    <div
                      className={`h-full rounded-full transition-colors ${
                        strength.score >= 3 ? strength.color : 'bg-[#D4D4D4]'
                      }`}
                    ></div>
                    <div
                      className={`h-full rounded-full transition-colors ${
                        strength.score >= 4 ? strength.color : 'bg-[#D4D4D4]'
                      }`}
                    ></div>
                  </div>

                  <div className="flex items-center gap-1.5 text-[11px]">
                    {passwordLengthMet ? (
                      <span className="text-[#1B2A4A] flex items-center gap-1 font-bold">
                        <Check className="w-3 h-3 stroke-[3] text-[#3D1152]" /> 6+ characters (requirement met)
                      </span>
                    ) : (
                      <span className="text-[#555555] flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#F0A030]"></span> Min 6 characters required
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-[#1B2A4A]">
                    Confirm Password
                  </label>
                  {passwordsMatch && (
                    <span className="text-[11px] text-[#1B2A4A] font-bold flex items-center gap-1">
                      <Check className="w-3 h-3 stroke-[3] text-[#3D1152]" /> Matches
                    </span>
                  )}
                </div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#555555]">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    type={showRegConfirmPassword ? 'text' : 'password'}
                    required
                    value={regConfirmPassword}
                    onChange={(e) => setRegConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className="w-full pl-10 pr-11 py-2.5 bg-white border border-[#CCCCCC] rounded-xl text-sm text-[#222222] placeholder:text-[#777777] focus:outline-none focus:ring-2 focus:ring-[#3D1152] focus:border-[#3D1152]"
                  />
                  {/* CONFIRM PASSWORD PREVIEW BUTTON */}
                  <button
                    type="button"
                    onClick={() => setShowRegConfirmPassword(!showRegConfirmPassword)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-[#555555] hover:text-[#1B2A4A] cursor-pointer"
                    title={showRegConfirmPassword ? 'Hide password' : 'Show password preview'}
                  >
                    {showRegConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <p className="text-[11px] text-[#555555] mt-2">
                  Must exactly match your password above.
                </p>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 px-4 bg-[#F0A030] hover:bg-[#3D1152] active:scale-[0.99] text-[#222222] hover:text-white font-bold text-sm rounded-xl shadow-md shadow-[#1B2A4A]/15 transition-all flex items-center justify-center gap-2 group disabled:opacity-60 cursor-pointer mt-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Create {regUserType.charAt(0).toUpperCase() + regUserType.slice(1)} Account</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </button>

            {/* Seamless Switch back to Login without page reload */}
            <div className="pt-4 border-t border-[#E2E2E2] text-center">
              <p className="text-xs text-[#222222]">
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => {
                    switchAuthMode('login');
                    setErrorMessage(null);
                    setSuccessMessage(null);
                  }}
                  className="font-bold text-[#1B2A4A] hover:text-[#3D1152] hover:underline inline-flex items-center gap-1 cursor-pointer"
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
            <div className="p-3 bg-[#F2F2F2] border border-[#D4D4D4] rounded-xl flex items-center justify-between text-xs text-[#222222]">
              <div className="flex items-center gap-2">
                <Ticket className="w-4 h-4 text-[#3D1152] shrink-0" />
                <span>Physical scratch cards available at MAPOLY ICT Center & Poly Mart.</span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#1B2A4A] mb-1.5">
                16-Digit Scratch Card Voucher PIN
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#555555]">
                  <KeyRound className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  required
                  value={voucherPin}
                  onChange={(e) => setVoucherPin(e.target.value)}
                  placeholder="e.g. MAPOLY-8492-4910-3841"
                  className="w-full pl-10 pr-4 py-2.5 bg-white border border-[#CCCCCC] rounded-xl text-sm text-[#222222] placeholder:text-[#777777] focus:outline-none focus:ring-2 focus:ring-[#3D1152] focus:border-[#3D1152] font-mono tracking-wider"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#1B2A4A] mb-1.5">
                Matriculation / Staff ID / Email
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#555555]">
                  <User className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  required
                  value={voucherMatric}
                  onChange={(e) => setVoucherMatric(e.target.value)}
                  placeholder="e.g. 2024/HND/ELE/0088 or MAP/STAFF/0412"
                  className="w-full pl-10 pr-4 py-2.5 bg-white border border-[#CCCCCC] rounded-xl text-sm text-[#222222] placeholder:text-[#777777] focus:outline-none focus:ring-2 focus:ring-[#3D1152] focus:border-[#3D1152] uppercase font-mono"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 px-4 bg-[#F0A030] hover:bg-[#3D1152] active:scale-[0.99] text-[#222222] hover:text-white font-bold text-sm rounded-xl shadow-md shadow-[#1B2A4A]/15 transition-all flex items-center justify-center gap-2 group disabled:opacity-60 cursor-pointer"
            >
              <Ticket className="w-4 h-4" />
              <span>Redeem Voucher & Activate Access</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </button>

            <div className="pt-4 border-t border-[#E2E2E2] text-center">
              <p className="text-xs text-[#222222]">
                Want to sign in with an account instead?{' '}
                <button
                  type="button"
                  onClick={() => {
                    switchAuthMode('login');
                    setErrorMessage(null);
                  }}
                  className="font-bold text-[#1B2A4A] hover:text-[#3D1152] hover:underline cursor-pointer"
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
