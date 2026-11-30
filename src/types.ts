export interface LinkedDevice {
  id: string;
  backendId?: number;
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
  priority: number | null;
}

export interface PlanCredit {
  id: number;
  planId: string;
  planTitle: string;
  slotsLeft: number;
  expiresAt: string | null;
}

export interface UserSession {
  id?: number;
  isLoggedIn: boolean;
  isAdmin?: boolean;
  mustChangePassword?: boolean;
  fullName?: string;
  userType: 'student' | 'lecturer' | 'guest' | 'gated';
  matricNo: string;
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
  maxDevices?: number;
  points: number;
  linkedDevices: LinkedDevice[];
  planCredits?: PlanCredit[];
  openSlots?: number;
}

export interface DataPlan {
  id: string;
  title: string;
  tagline: string;
  duration: string;
  validity: string;
  priceNaira: number;
  pointsAward: number;
  pointsCost: number | null;
  popular?: boolean;
  features: string[];
  category: '2-days' | 'weekly' | 'bi-weekly' | 'monthly' | 'daily' | 'semester';
  speedLimit: string;
  isUnlimited: boolean;
  deviceCount?: number;
  dataAmount?: string;
  dataGB?: number;
}

export interface PaymentReceipt {
  reference: string;
  planTitle: string;
  amount: number;
  duration: string;
  validity: string;
  studentMatric: string;
  tokenPin: string;
  paymentMethod: 'card' | 'transfer' | 'ussd' | 'voucher' | 'points';
  date: string;
  dataGB?: number;
  pointsAwarded?: number;
  pointsSpent?: number;
}

