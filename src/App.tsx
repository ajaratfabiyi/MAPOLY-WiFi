import React, { useState, useEffect } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { Header } from './components/Header';
import { CaptiveAuthCard } from './components/CaptiveAuthCard';
import { StudentDashboard } from './components/StudentDashboard';
import { Footer } from './components/Footer';
import { SpeedTestModal } from './components/SpeedTestModal';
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

  const [isSpeedTestOpen, setIsSpeedTestOpen] = useState(false);
  const [notificationToast, setNotificationToast] = useState<string | null>(null);


  // Trigger Notification Toast
  const showToast = (msg: string) => {
    setNotificationToast(msg);
    setTimeout(() => {
      setNotificationToast(null);
    }, 4000);
  };

  // Handlers
  const handleLoginSuccess = (newSession: UserSession) => {
    setSession(newSession);
    showToast(`Welcome ${newSession.fullName}! Connected to MAPOLY WiFi.`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogout = () => {
    setSession(defaultEmptySession);
    showToast('You have disconnected from the MAPOLY WiFi network.');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-900 selection:bg-emerald-500 selection:text-white">
      {/* Toast Notification */}
      {notificationToast && (
        <div className="fixed top-20 right-4 z-50 bg-emerald-950 text-emerald-100 border border-emerald-700/60 shadow-xl rounded-xl px-4 py-3 text-xs sm:text-sm flex items-center gap-2.5 animate-in fade-in slide-in-from-top-4 duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{notificationToast}</span>
        </div>
      )}

      {/* Top Bar Navigation */}
      <Header
        session={session}
        onLogout={handleLogout}
      />

      <main className="flex-1 flex items-center justify-center">
        {/* HERO SECTION / CAPTIVE LOGIN & SIGN UP SECTION */}
        <section
          id="portal-section"
          className="w-full py-8 sm:py-16 overflow-hidden"
        >
          <div className={`${session.isLoggedIn ? 'max-w-5xl' : 'max-w-xl'} mx-auto px-4 sm:px-6 transition-all`}>
            <div id="portal">
              {session.isLoggedIn ? (
                <StudentDashboard
                  session={session}
                  onLogout={handleLogout}
                  onUpdateSession={setSession}
                  onOpenSpeedTest={() => setIsSpeedTestOpen(true)}
                  showToast={showToast}
                />
              ) : (
                <CaptiveAuthCard
                  onLoginSuccess={handleLoginSuccess}
                  onOpenDocGuide={() => {}}
                />
              )}
            </div>
          </div>
        </section>
      </main>

      {/* Institutional Footer */}
      <Footer />

      {/* Speed Test Diagnostic Modal */}
      <SpeedTestModal
        isOpen={isSpeedTestOpen}
        onClose={() => setIsSpeedTestOpen(false)}
      />
    </div>
  );
}
