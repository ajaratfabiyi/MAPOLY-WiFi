import React, { useState, useEffect } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { CaptiveAuthCard } from './components/CaptiveAuthCard';
import { StudentDashboard } from './components/StudentDashboard';
import { Footer } from './components/Footer';
import { UserSession } from './types';
import { getCapturedDeviceInfo } from './utils/deviceInfo';
import { handOffPaidDeviceToRouter } from './utils/routerHandoff';
import {
  apiGetMe,
  apiLogout,
  apiVerifyPayment,
  mapMeToSession,
} from './lib/api';

export default function App() {
  const capturedDevice = getCapturedDeviceInfo();

  const defaultEmptySession: UserSession = {
    isLoggedIn: false,
    userType: 'student',
    matricNo: '',
    email: '',
    department: '',
    level: '',
    phone: '',
    planName: 'None',
    durationLabel: '',
    isUnlimitedData: true,
    dataRemainingGB: 0,
    dataTotalGB: 0,
    connectedAt: '',
    expiresAt: '',
    daysLeft: 0,
    hoursLeft: 0,
    expiryDateFormatted: '',
    autoRenew: true,
    deviceName: capturedDevice.deviceName,
    ipAddress: capturedDevice.ipAddress,
    macAddress: capturedDevice.macAddress,
    macDetectionSource: capturedDevice.captureSource,
    activeDevices: 0,
    points: 0,
    linkedDevices: [],
  };

  // Student Session State (starts logged out unless backend session cookie exists)
  const [session, setSession] = useState<UserSession>(defaultEmptySession);
  const [dashboardTab, setDashboardTab] = useState<'overview' | 'manage-devices' | 'buy-plan' | 'profile' | 'settings'>('overview');
  const [notificationToast, setNotificationToast] = useState<string | null>(null);

  // Trigger Notification Toast
  const showToast = (msg: string) => {
    setNotificationToast(msg);
    setTimeout(() => {
      setNotificationToast(null);
    }, 4000);
  };

  // Restore session & verify Paystack redirect references on mount
  useEffect(() => {
    let active = true;

    const bootstrapSession = async () => {
      const url = new URL(window.location.href);
      const paystackRef = url.searchParams.get('reference') || url.searchParams.get('trxref');
      let verifiedToast: string | null = null;
      let paidOk = false;

      if (paystackRef) {
        try {
          const verification = await apiVerifyPayment(paystackRef);
          const status = (verification.status || '').toLowerCase();
          if (status === 'success' || status === 'paid') {
            verifiedToast = 'Payment verified! Your MAPOLY WiFi subscription is active.';
            paidOk = true;
          } else {
            verifiedToast = `Payment status: ${verification.status}.`;
          }
        } catch (err) {
          verifiedToast =
            err instanceof Error
              ? err.message
              : 'Could not verify Paystack transaction.';
        } finally {
          url.searchParams.delete('reference');
          url.searchParams.delete('trxref');
          const nextSearch = url.searchParams.toString();
          const cleanedUrl = `${url.pathname}${nextSearch ? `?${nextSearch}` : ''}${url.hash}`;
          window.history.replaceState({}, '', cleanedUrl);
        }
      }

      try {
        const me = await apiGetMe();
        if (!active) return;
        const mapped = mapMeToSession(me, getCapturedDeviceInfo());
        setSession(mapped);
        setDashboardTab(
          mapped.daysLeft > 0 || mapped.userType === 'gated' ? 'overview' : 'buy-plan'
        );
        if (verifiedToast) {
          showToast(verifiedToast);
        }
        // Returning from a hosted checkout: send the paid device to the router now.
        if (paidOk) {
          const captured = getCapturedDeviceInfo();
          const paidDevice = mapped.linkedDevices.find(
            (d) => d.macAddress.toUpperCase() === captured.macAddress
          );
          if (paidDevice?.backendId) {
            await handOffPaidDeviceToRouter(paidDevice.backendId, captured);
          }
        }
      } catch {
        // Not signed in (401) — keep login card visible
        if (active && verifiedToast) {
          showToast(verifiedToast);
        }
      }
    };

    bootstrapSession();
    return () => {
      active = false;
    };
  }, []);

  // Handlers
  const handleLoginSuccess = (
    newSession: UserSession,
    targetTab: 'overview' | 'manage-devices' | 'buy-plan' | 'profile' | 'settings' = 'overview'
  ) => {
    setSession(newSession);
    setDashboardTab(targetTab);
    if (targetTab === 'buy-plan') {
      showToast(`Registration complete! Choose an internet pass to activate your access.`);
    } else {
      showToast('Welcome! Connected to MAPOLY WiFi.');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogout = async () => {
    try {
      await apiLogout();
    } catch {
      // Ignore network/session errors on sign out
    } finally {
      setSession(defaultEmptySession);
      setDashboardTab('overview');
      showToast('You have disconnected from the MAPOLY WiFi network.');
    }
  };

  return (
    <div className="min-h-screen bg-brand-50/40 flex flex-col font-sans text-brand-950 selection:bg-[#F4364A] selection:text-white">
      {/* Toast Notification */}
      {notificationToast && (
        <div className="fixed top-6 right-4 z-50 bg-[#F4364A] text-white border-2 border-white shadow-xl rounded-xl px-4 py-3 text-xs sm:text-sm flex items-center gap-2.5 animate-in fade-in slide-in-from-top-4 duration-200">
          <CheckCircle2 className="w-4 h-4 text-white shrink-0" />
          <span className="font-medium">{notificationToast}</span>
        </div>
      )}

      {/* Nav bar is hidden per user request */}

      <main className="flex-1 w-full flex items-center justify-center">
        {/* HERO SECTION / CAPTIVE LOGIN & SIGN UP SECTION */}
        <section
          id="portal-section"
          className="w-full py-4 sm:py-8 md:py-12 overflow-hidden flex-1 flex flex-col justify-center"
        >
          <div className={`${session.isLoggedIn ? 'max-w-6xl' : 'max-w-xl'} w-full mx-auto px-2.5 sm:px-4 md:px-6 transition-all`}>
            <div id="portal">
              {session.isLoggedIn ? (
                <StudentDashboard
                  session={session}
                  onLogout={handleLogout}
                  onUpdateSession={setSession}
                  showToast={showToast}
                  initialTab={dashboardTab}
                />
              ) : (
                <CaptiveAuthCard
                  onLoginSuccess={handleLoginSuccess}
                />
              )}
            </div>
          </div>
        </section>
      </main>

      {/* Institutional Footer */}
      <Footer />
    </div>
  );
}