import React, { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { CaptiveAuthCard } from './components/CaptiveAuthCard';
import { StudentDashboard } from './components/StudentDashboard';
import { Footer } from './components/Footer';
import { UserSession } from './types';
import { getCapturedDeviceInfo } from './utils/deviceInfo';

export default function App() {
  const capturedDevice = getCapturedDeviceInfo();

  const defaultEmptySession: UserSession = {
    isLoggedIn: false,
    userType: 'student',
    matricNo: '',
    fullName: '',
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
    maxDevices: 1,
    linkedDevices: [],
  };

  // Student Session State (starts logged out so the user sees "Welcome to MAPOLY WiFi" & login form first)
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

  // Handlers
  const handleLoginSuccess = (
    newSession: UserSession,
    targetTab: 'overview' | 'manage-devices' | 'buy-plan' | 'profile' | 'settings' = 'overview'
  ) => {
    setSession(newSession);
    setDashboardTab(targetTab);
    if (targetTab === 'buy-plan') {
      showToast(`Registration complete, ${newSession.fullName}! Choose an internet pass to activate your access.`);
    } else {
      showToast(`Welcome ${newSession.fullName}! Connected to MAPOLY WiFi.`);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogout = () => {
    setSession(defaultEmptySession);
    setDashboardTab('overview');
    showToast('You have disconnected from the MAPOLY WiFi network.');
  };

  return (
    <div className="min-h-screen bg-emerald-50/40 flex flex-col font-sans text-emerald-950 selection:bg-emerald-600 selection:text-white">
      {/* Toast Notification */}
      {notificationToast && (
        <div className="fixed top-6 right-4 z-50 bg-emerald-900 text-white border-2 border-emerald-500 shadow-xl rounded-xl px-4 py-3 text-xs sm:text-sm flex items-center gap-2.5 animate-in fade-in slide-in-from-top-4 duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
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
