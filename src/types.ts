export interface LinkedDevice {
  id: string;
  name: string;
  deviceType?: 'phone' | 'laptop' | 'tablet' | 'other';
  macAddress: string;
  ipAddress: string;
  isCurrentDevice: boolean;
  boundPlan: string;
  boundDuration?: string;
  daysLeft?: number;
  expiryDateFormatted?: string;
  autoRenew?: boolean;
  boundAt: string;
  status: 'active' | 'idle' | 'offline';
  lastSeen?: string;
}

export interface UserSession {
  isLoggedIn: boolean;
  userType: 'student' | 'lecturer' | 'visitor' | 'gated';
  matricNo: string;
  fullName: string;
  email?: string;
  department?: string;
  level?: string;
  phone?: string;
  planName: string;
  durationLabel?: string;
  isUnlimitedData?: boolean;
  dataRemainingGB?: number;
  dataTotalGB?: number;
  connectedAt: string;
  expiresAt: string;
  daysLeft: number;
  hoursLeft: number;
  expiryDateFormatted: string;
  autoRenew: boolean;
  deviceName: string;
  ipAddress: string;
  macAddress: string;
  macDetectionSource?: string;
  activeDevices: number;
  maxDevices: number;
  linkedDevices: LinkedDevice[];
}

export interface DataPlan {
  id: string;
  title: string;
  tagline: string;
  duration: string;
  validity: string;
  priceNaira: number;
  popular?: boolean;
  features: string[];
  category: '2-days' | 'weekly' | 'bi-weekly' | 'monthly' | 'daily' | 'semester';
  speedLimit: string;
  isUnlimited: boolean;
  dataAmount?: string;
  dataGB?: number;
}

export interface HotspotLocation {
  id: string;
  name: string;
  area: string;
  signalStrength: 'Excellent' | 'Good' | 'Fair';
  activeAccessPoints: number;
  connectedStudents: number;
  avgSpeedMbps: number;
  status: 'optimal' | 'moderate' | 'busy';
  description: string;
}

export interface DocGuide {
  id: string;
  osName: string;
  osIcon: string;
  summary: string;
  recommendedSettings: {
    ssid: string;
    security: string;
    eapMethod: string;
    phase2Auth: string;
    caCert: string;
  };
  steps: {
    stepNumber: number;
    title: string;
    instruction: string;
    tip?: string;
  }[];
  troubleshootingTips: string[];
}

export interface FAQItem {
  id: string;
  question: string;
  answer: string;
  category: 'connection' | 'billing' | 'account' | 'speed';
}

export interface PaymentReceipt {
  reference: string;
  planTitle: string;
  amount: number;
  duration: string;
  validity: string;
  studentMatric: string;
  tokenPin: string;
  paymentMethod: 'card' | 'transfer' | 'ussd' | 'voucher';
  date: string;
  dataGB?: number;
}

