/**
 * MAPOLY WiFi Captive Portal - Device & Gateway Capture Utility
 *
 * Browsers cannot read a device's MAC address. The MikroTik hotspot gateway
 * sends it to this portal in the redirect URL (see hotspot/login.html):
 *
 *   https://mapolywifi.vercel.app/?mac=$(mac)&ip=$(ip)&link-login=$(link-login-only)&link-orig=$(link-orig)
 *
 * This file reads those values. It never invents a MAC address for real users.
 * A generated MAC is only used in local development (import.meta.env.DEV).
 */

export interface CapturedDeviceInfo {
  macAddress: string;
  ipAddress: string;
  deviceName: string;
  osName: string;
  isRouterCaptured: boolean;
  captureSource: string;
  linkLogin: string;   // MikroTik login URL, used to send the browser back after login
  linkOrig: string;    // Original page the user wanted to open
}

const MAC_PATTERN = /^([0-9A-F]{2}:){5}[0-9A-F]{2}$/;
const SAVED_KEY = 'mapoly.routerDetails';

interface SavedRouterDetails {
  macAddress: string;
  ipAddress: string;
  linkLogin: string;
  linkOrig: string;
}

// sessionStorage can be blocked or full (private windows). Failing to save is not an error.
function saveRouterDetails(details: SavedRouterDetails): void {
  try {
    window.sessionStorage.setItem(SAVED_KEY, JSON.stringify(details));
  } catch {
    /* ignore: the portal still works without the saved copy */
  }
}

function loadRouterDetails(): SavedRouterDetails | null {
  try {
    const raw = window.sessionStorage.getItem(SAVED_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedRouterDetails;
    return MAC_PATTERN.test(parsed.macAddress) && parsed.linkLogin ? parsed : null;
  } catch {
    return null;
  }
}

// Development-only MAC generator (never used when the gateway sends a MAC)
function generateDevMac(): string {
  const hex = '0123456789ABCDEF';
  const pair = () => hex[Math.floor(Math.random() * 16)] + hex[Math.floor(Math.random() * 16)];
  return `A4:C3:F0:${pair()}:${pair()}:${pair()}`;
}

// Detect operating system and device model from user-agent
export function detectDeviceDetails(): { deviceName: string; osName: string } {
  if (typeof window === 'undefined') {
    return { deviceName: 'Student Device', osName: 'Unknown' };
  }

  const ua = window.navigator.userAgent;
  let osName = 'Unknown Device';
  let deviceName = 'Student Device';

  if (/iPhone|iPad|iPod/i.test(ua)) {
    osName = 'Apple iOS';
    deviceName = /iPad/i.test(ua) ? 'Apple iPad' : 'Apple iPhone';
  } else if (/Android/i.test(ua)) {
    osName = 'Android OS';
    if (/Samsung/i.test(ua)) deviceName = 'Samsung Galaxy';
    else if (/Pixel/i.test(ua)) deviceName = 'Google Pixel';
    else if (/Redmi|Xiaomi/i.test(ua)) deviceName = 'Xiaomi Redmi';
    else if (/Tecno/i.test(ua)) deviceName = 'Tecno Mobile';
    else if (/Infinix/i.test(ua)) deviceName = 'Infinix Smart';
    else deviceName = 'Android Smartphone';
  } else if (/Macintosh|Mac OS X/i.test(ua)) {
    osName = 'macOS';
    deviceName = 'Apple MacBook';
  } else if (/Windows NT/i.test(ua)) {
    osName = 'Windows 11/10';
    deviceName = 'Windows PC Laptop';
  } else if (/Linux/i.test(ua)) {
    osName = 'Linux';
    deviceName = 'Linux Workstation';
  }

  return { deviceName, osName };
}

/**
 * Read the gateway values from the URL. Real users always arrive with these
 * from the router. If they are missing, the device is not connected through
 * the gateway and login must be blocked.
 */
export function getCapturedDeviceInfo(): CapturedDeviceInfo {
  const { deviceName, osName } = detectDeviceDetails();

  if (typeof window === 'undefined') {
    return {
      macAddress: '', ipAddress: '', deviceName, osName,
      isRouterCaptured: false, captureSource: 'No browser', linkLogin: '', linkOrig: '',
    };
  }

  const params = new URLSearchParams(window.location.search);
  const rawMac = (params.get('mac') || '').trim().toUpperCase();
  const rawIp = (params.get('ip') || '').trim();
  // The router sends underscores (link_login); older links used hyphens. Accept both.
  const linkLogin = (params.get('link_login') || params.get('link-login') || '').trim();
  const linkOrig = (params.get('link_orig') || params.get('link-orig') || '').trim();

  if (MAC_PATTERN.test(rawMac)) {
    saveRouterDetails({ macAddress: rawMac, ipAddress: rawIp, linkLogin, linkOrig });
    return {
      macAddress: rawMac,
      ipAddress: rawIp,
      deviceName,
      osName,
      isRouterCaptured: true,
      captureSource: 'MikroTik gateway redirect',
      linkLogin,
      linkOrig,
    };
  }

  // The payment provider's redirect drops the gateway values from the URL. Use the copy
  // saved earlier in this browser tab, so the paid device can still be sent to the router.
  const saved = loadRouterDetails();
  if (saved) {
    return {
      macAddress: saved.macAddress,
      ipAddress: saved.ipAddress,
      deviceName,
      osName,
      isRouterCaptured: true,
      captureSource: 'Saved gateway details',
      linkLogin: saved.linkLogin,
      linkOrig: saved.linkOrig,
    };
  }

  // Local development only: lets the demo run without the router
  if (import.meta.env.DEV) {
    return {
      macAddress: generateDevMac(),
      ipAddress: '10.42.18.105',
      deviceName,
      osName,
      isRouterCaptured: false,
      captureSource: 'Development placeholder (not a real device)',
      linkLogin: '',
      linkOrig: '',
    };
  }

  return {
    macAddress: '',
    ipAddress: rawIp,
    deviceName,
    osName,
    isRouterCaptured: false,
    captureSource: 'Not detected',
    linkLogin,
    linkOrig,
  };
}

export function openInChromeUrl(): string {
  if (typeof window === 'undefined') {
    return '';
  }
  return `intent://${window.location.host}${window.location.pathname}${window.location.search}#Intent;scheme=https;package=com.android.chrome;end`;
}

export function isAndroidDevice(): boolean {
  if (typeof navigator === 'undefined') {
    return false;
  }
  return /Android/i.test(navigator.userAgent);
}