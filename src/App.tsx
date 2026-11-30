import React, { Suspense, useEffect, useState } from 'react';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { CaptiveAuthCard } from './components/CaptiveAuthCard';
import { StudentDashboard } from './components/StudentDashboard';
import { ForcePasswordChange } from './components/ForcePasswordChange';
import { AnnouncementBanner } from './components/AnnouncementBanner';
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

const AdminLoginPage = React.lazy(() =>
  import('./components/AdminLoginPage').then((m) => ({ default: m.AdminLoginPage }))
);
const AdminDashboard = React.lazy(() =>
  import('./components/AdminDashboard').then((m) => ({ default: m.AdminDashboard }))
);

function normalizePathname(raw: string): string {
  const cleaned = raw.replace(/\/+$/, '');
  return cleaned || '/';
}

export default function App() {
  const capturedDevice = getCapturedDeviceInfo();

  const defaultEmptySession: UserSession = {
    isLoggedIn: false,
    isAdmin: false,
    mustChangePassword: false,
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
    planCredits: [],
    openSlots: 0,
  };

  const [pathname, setPathname] = useState<string>(() =>
    normalizePathname(window.location.pathname)
  );
  const [sessionBootstrapping, setSessionBootstrapping] = useState(true);
  const [session, setSession] = useState<UserSession>(defaultEmptySession);
  const [dashboardTab, setDashboardTab] = useState<
    'overview' | 'manage-devices' | 'buy-plan' | 'profile' | 'settings'
  >('overview');
  const [notificationToast, setNotificationToast] = useState<string | null>(null);

  const navigateTo = (targetPath: string, replace = false) => {
    const normalized = normalizePathname(targetPath);
    if (normalizePathname(window.location.pathname) !== normalized) {
      if (replace) {
        window.history.replaceState({}, '', normalized);
      } else {
        window.history.pushState({}, '', normalized);
      }
    }
    setPathname(normalized);
  };

  useEffect(() => {
    const onPopState = () => {
      setPathname(normalizePathname(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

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
      const currentPath = normalizePathname(url.pathname);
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

        // Admins accessing /login/admin while already authenticated go straight to /admin
        if (currentPath === '/login/admin' && mapped.isAdmin) {
          setSession(mapped);
          navigateTo('/admin', true);
          return;
        }

        // Non-admins attempting /admin are sent to /login/admin
        if (currentPath === '/admin' && !mapped.isAdmin) {
          navigateTo('/login/admin', true);
          return;
        }

        // Normal portal (/) does not log an admin into the student dashboard
        if (currentPath !== '/admin' && currentPath !== '/login/admin' && mapped.isAdmin) {
          setSession(defaultEmptySession);
          return;
        }

        setSession(mapped);
        setDashboardTab(
          mapped.daysLeft > 0 || mapped.userType === 'gated' ? 'overview' : 'buy-plan'
        );
        if (verifiedToast) {
          showToast(verifiedToast);
        }
        // Returning from a hosted checkout: send the paid device to the router now.
        if (paidOk && !mapped.isAdmin) {
          const captured = getCapturedDeviceInfo();
          const paidDevice = mapped.linkedDevices.find(
            (d) => d.macAddress.toUpperCase() === captured.macAddress
          );
          if (paidDevice?.backendId) {
            await handOffPaidDeviceToRouter(paidDevice.backendId, captured);
          }
        }
      } catch {
        // Not signed in (401)
        if (!active) return;
        if (currentPath === '/admin') {
          navigateTo('/login/admin', true);
        }
        if (verifiedToast) {
          showToast(verifiedToast);
        }
      } finally {
        if (active) setSessionBootstrapping(false);
      }
    };

    bootstrapSession();
    return () => {
      active = false;
    };
  }, []);

  // Guard /admin route on client-side navigation
  useEffect(() => {
    if (sessionBootstrapping) return;
    if (pathname === '/admin' && (!session.isLoggedIn || !session.isAdmin)) {
      navigateTo('/login/admin', true);
    } else if (pathname === '/login/admin' && session.isLoggedIn && session.isAdmin) {
      navigateTo('/admin', true);
    }
  }, [pathname, sessionBootstrapping, session.isLoggedIn, session.isAdmin]);

  // Student login handler
  const handleLoginSuccess = async (
    newSession: UserSession,
    targetTab: 'overview' | 'manage-devices' | 'buy-plan' | 'profile' | 'settings' = 'overview'
  ) => {
    if (newSession.isAdmin) {
      await apiLogout().catch(() => {});
      setSession(defaultEmptySession);
      showToast('Admins sign in at /login/admin');
      return;
    }

    setSession(newSession);
    setDashboardTab(targetTab);
    if (targetTab === 'buy-plan') {
      showToast('Choose an internet pass to activate your access.');
    } else if (newSession.macAddress) {
      showToast('Welcome! Connected to MAPOLY WiFi.');
    } else {
      showToast('Signed in to your MAPOLY WiFi account.');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Admin login handler
  const handleAdminLoginSuccess = (adminSession: UserSession) => {
    setSession(adminSession);
    navigateTo('/admin');
    showToast('Signed in to MAPOLY WiFi Admin.');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Reload /api/me after forced temporary password change
  const handleForcedPasswordChanged = async () => {
    const me = await apiGetMe();
    const refreshed = mapMeToSession(me, getCapturedDeviceInfo());
    setSession(refreshed);
    showToast('Password updated. Welcome!');
    if (refreshed.isAdmin) {
      navigateTo('/admin', true);
    } else {
      setDashboardTab(
        refreshed.daysLeft > 0 || refreshed.userType === 'gated' ? 'overview' : 'buy-plan'
      );
    }
  };

  const handleLogout = async () => {
    const wasAdmin = Boolean(session.isAdmin) || pathname === '/admin';
    try {
      await apiLogout();
    } catch {
      // Ignore network/session errors on sign out
    } finally {
      setSession(defaultEmptySession);
      setDashboardTab('overview');
      if (wasAdmin) {
        navigateTo('/login/admin');
        showToast('Signed out of MAPOLY WiFi Admin.');
      } else {
        showToast('You have disconnected from the MAPOLY WiFi network.');
      }
    }
  };

  const handleSessionExpired = () => {
    setSession(defaultEmptySession);
    setDashboardTab('overview');
    showToast('Session expired. Please sign in again.');
  };

  // Full-screen forced password change before any other page
  if (session.isLoggedIn && session.mustChangePassword) {
    return (
      <ForcePasswordChange
        email={session.email}
        isAdmin={session.isAdmin}
        onPasswordChanged={handleForcedPasswordChanged}
        onLogout={handleLogout}
      />
    );
  }

  const isAdminLoginRoute = pathname === '/login/admin';
  const isAdminRoute = pathname === '/admin';

  const loadingFallback = (
    <div className="w-full py-16 flex flex-col items-center justify-center text-xs text-[#555555]">
      <Loader2 className="w-6 h-6 animate-spin text-[#3D1152] mb-2" />
      <span>Loading...</span>
    </div>
  );

  return (
    <div className="min-h-screen bg-brand-50/40 flex flex-col font-sans text-brand-950 selection:bg-[#F4364A] selection:text-white overflow-x-hidden">
      {/* Toast Notification */}
      {notificationToast && (
        <div className="fixed top-6 right-4 z-50 bg-[#F4364A] text-white border-2 border-white shadow-xl rounded-xl px-4 py-3 text-xs sm:text-sm flex items-center gap-2.5 animate-in fade-in slide-in-from-top-4 duration-200">
          <CheckCircle2 className="w-4 h-4 text-white shrink-0" />
          <span className="font-medium">{notificationToast}</span>
        </div>
      )}

      {/* Public announcements banner on home page */}
      {!isAdminLoginRoute && !isAdminRoute && <AnnouncementBanner />}

      <main className="flex-1 w-full flex items-center justify-center">
        <section
          id="portal-section"
          className="w-full py-4 sm:py-8 md:py-10 flex-1 flex flex-col justify-center"
        >
          {isAdminLoginRoute ? (
            <div className="max-w-xl w-full mx-auto px-4 sm:px-6">
              <Suspense fallback={loadingFallback}>
                <AdminLoginPage
                  onAdminLoginSuccess={handleAdminLoginSuccess}
                  onNavigateHome={() => navigateTo('/')}
                />
              </Suspense>
            </div>
          ) : isAdminRoute ? (
            <div className="max-w-7xl w-full mx-auto px-4 md:px-6">
              {sessionBootstrapping || !session.isLoggedIn || !session.isAdmin ? (
                loadingFallback
              ) : (
                <Suspense fallback={loadingFallback}>
                  <AdminDashboard session={session} onLogout={handleLogout} />
                </Suspense>
              )}
            </div>
          ) : (
            <div
              className={`${
                session.isLoggedIn && !session.isAdmin ? 'max-w-6xl' : 'max-w-xl'
              } w-full mx-auto px-4 md:px-6 transition-all`}
            >
              <div id="portal">
                {session.isLoggedIn && !session.isAdmin ? (
                  <StudentDashboard
                    session={session}
                    onLogout={handleLogout}
                    onSessionExpired={handleSessionExpired}
                    onUpdateSession={setSession}
                    showToast={showToast}
                    initialTab={dashboardTab}
                  />
                ) : (
                  <CaptiveAuthCard
                    initialAuthMode={
                      pathname === '/register' || pathname === '/signup' ? 'signup' : 'login'
                    }
                    onAuthModeChange={(mode) => {
                      const targetPath = mode === 'signup' ? '/register' : '/';
                      if (normalizePathname(window.location.pathname) !== targetPath) {
                        const search = window.location.search || '';
                        window.history.pushState({}, '', `${targetPath}${search}`);
                        setPathname(targetPath);
                      }
                    }}
                    onLoginSuccess={handleLoginSuccess}
                  />
                )}
              </div>
            </div>
          )}
        </section>
      </main>

      {/* Institutional Footer */}
      <Footer />
    </div>
  );
}