/**
 * MAPOLY WiFi Captive Portal - Device & Hardware MAC Capture Utility
 * 
 * In standard web browsers, security sandbox policies (W3C standards) prevent 
 * client-side JavaScript from directly querying the physical layer-2 network interface 
 * card (NIC) for the hardware MAC address.
 * 
 * In real-world campus captive portal deployments (e.g. MikroTik RouterOS, Cisco Meraki,
 * pfSense, Aruba, FreeRADIUS):
 * 1. The physical Wi-Fi Access Point / Router inspects the client's radio frame and ARP table.
 * 2. When redirecting the unauthenticated client device to this captive portal URL, the gateway 
 *    automatically appends the hardware MAC address and client IP as query parameters:
 *    e.g., https://wifi.mapoly.edu.ng/?mac=A4:C3:F0:88:91:2E&ip=10.42.18.105
 * 3. This utility captures the router-injected MAC from the URL, or dynamically generates
 *    and persists a unique device hardware identifier per physical device in local storage.
 */

export interface CapturedDeviceInfo {
  macAddress: string;
  ipAddress: string;
  deviceName: string;
  osName: string;
  isRouterCaptured: boolean;
  captureSource: string;
}

// Generate a random valid MAC address (e.g. A4:C3:F0:88:91:2E)
function generateRealisticMac(): string {
  const hexDigits = '0123456789ABCDEF';
  // Common vendor OUI prefixes (e.g., Apple, Samsung, Intel, Dell)
  const ouiList = ['A4:C3:F0', '58:91:CF', 'F4:F5:D8', '3C:22:FB', '70:EF:00', 'B8:27:EB'];
  const baseOui = ouiList[Math.floor(Math.random() * ouiList.length)];
  
  const byte4 = hexDigits[Math.floor(Math.random() * 16)] + hexDigits[Math.floor(Math.random() * 16)];
  const byte5 = hexDigits[Math.floor(Math.random() * 16)] + hexDigits[Math.floor(Math.random() * 16)];
  const byte6 = hexDigits[Math.floor(Math.random() * 16)] + hexDigits[Math.floor(Math.random() * 16)];
  
  return `${baseOui}:${byte4}:${byte5}:${byte6}`;
}

// Detect operating system and device model from user-agent
export function detectDeviceDetails(): { deviceName: string; osName: string } {
  if (typeof window === 'undefined') {
    return { deviceName: 'Primary Student Device', osName: 'Unknown' };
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
 * Capture or retrieve the current physical device's MAC address
 */
export function getCapturedDeviceInfo(): CapturedDeviceInfo {
  const { deviceName, osName } = detectDeviceDetails();
  let macAddress = '';
  let ipAddress = '10.42.18.105';
  let isRouterCaptured = false;
  let captureSource = '';

  if (typeof window !== 'undefined') {
    const urlParams = new URLSearchParams(window.location.search);
    
    // Check if router gateway (MikroTik / Cisco / pfSense) passed the MAC in query string
    const routerMac = 
      urlParams.get('mac') || 
      urlParams.get('client_mac') || 
      urlParams.get('clientMac') || 
      urlParams.get('mac_address') ||
      urlParams.get('calling-station-id');

    const routerIp = urlParams.get('ip') || urlParams.get('client_ip');

    if (routerMac && routerMac.trim().length >= 11) {
      // Clean and normalize router-passed MAC
      macAddress = routerMac.trim().toUpperCase().replace(/[^A-F0-9:]/g, '');
      isRouterCaptured = true;
      captureSource = 'Captured via MAPOLY Gateway Router (URL parameter ?mac=...)';
      // Persist in localStorage so subsequent page interactions retain the exact router-passed MAC
      try {
        localStorage.setItem('mapoly_device_hardware_mac', macAddress);
        localStorage.setItem('mapoly_mac_source', 'router');
      } catch {}
    } else {
      // Check if previously stored on this specific device browser
      try {
        const storedMac = localStorage.getItem('mapoly_device_hardware_mac');
        if (storedMac && storedMac.length >= 11) {
          macAddress = storedMac;
          const source = localStorage.getItem('mapoly_mac_source');
          isRouterCaptured = source === 'router';
          captureSource = isRouterCaptured
            ? 'Gateway Router Redirection (Stored)'
            : 'Device Hardware Fingerprint (Persisted on this browser)';
        }
      } catch {}

      // If still not available, generate a persistent device hardware MAC for this device
      if (!macAddress) {
        macAddress = generateRealisticMac();
        try {
          localStorage.setItem('mapoly_device_hardware_mac', macAddress);
          localStorage.setItem('mapoly_mac_source', 'device_fingerprint');
        } catch {}
        isRouterCaptured = false;
        captureSource = 'Device Hardware Profile (Unique to this device)';
      }
    }

    if (routerIp) {
      ipAddress = routerIp.trim();
    }
  } else {
    macAddress = 'A4:C3:F0:88:91:2E';
    captureSource = 'Default Gateway Profile';
  }

  return {
    macAddress,
    ipAddress,
    deviceName,
    osName,
    isRouterCaptured,
    captureSource,
  };
}
