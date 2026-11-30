import { LinkedDevice, UserSession } from '../types';
import { CapturedDeviceInfo } from '../utils/deviceInfo';

export const BACKEND_BASE_URL = 'https://eduwifi.name.ng';
export const BACKEND_DOCS_URL = `${BACKEND_BASE_URL}/docs`;

export function getApiBaseUrl(): string {
  if (typeof window !== 'undefined') {
    const host = window.location.hostname;
    // Use same-origin /api proxy when running locally or in AI Studio / Cloud Run preview
    // so CORS and session cookies work seamlessly.
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host.endsWith('.run.app')
    ) {
      return '';
    }
  }
  const envUrl = import.meta.env.VITE_API_URL as string | undefined;
  return (envUrl || BACKEND_BASE_URL).replace(/\/$/, '');
}

export interface LoginRequestPayload {
  email: string;
  password: string;
  mac?: string | null;
  ip?: string | null;
  deviceName?: string | null;
}

export interface LoginResponse {
  username: string;
  token: string | null;
  expires_in: number;
  has_active_plan: boolean;
  access_expires_at?: string | null;
}

export interface RegisterRequestPayload {
  user_type: 'student' | 'lecturer' | 'guest' | 'gated';
  email: string;
  password: string;
  mac?: string | null;
  ip?: string | null;
  deviceName?: string | null;
  matric_no?: string | null;
}

export interface MessageResponse {
  ok: boolean;
  message?: string | null;
}

export interface DeviceOut {
  id: number;
  name: string | null;
  mac_address: string;
  ip_address: string | null;
  bound_plan: string | null;
  expires_at?: string | null;
  auto_renew: boolean;
  status: string;
  last_seen?: string | null;
  priority: number | null;
}

export interface PlanCreditOut {
  id: number;
  plan_id: string;
  plan_title: string | null;
  slots_left: number;
  expires_at: string | null;
}

export interface MeResponse {
  id?: number;
  email: string;
  full_name?: string | null;
  user_type: string;
  is_admin?: boolean;
  must_change_password?: boolean;
  is_active?: boolean;
  matric_no: string | null;
  department: string | null;
  level: string | null;
  phone: string | null;
  plan_name: string | null;
  access_expires_at?: string | null;
  days_left: number | null;
  auto_renew: boolean;
  max_devices: number | null;
  points: number;
  devices: DeviceOut[];
  plan_credits?: PlanCreditOut[];
  open_slots?: number;
}

export interface PublicAnnouncement {
  id: number;
  message: string;
  active?: boolean;
  created_at?: string | null;
}

export interface PlanOut {
  id: string;
  title: string;
  duration_hours: number;
  price_naira: number;
  points_award: number;
  points_cost: number | null;
  device_count?: number | null;
  speed_limit_mbps: number | null;
  popular: boolean;
}

export interface RedeemPointsResponse {
  status: string;
  reference: string;
  points_balance: number;
  access_expires_at: string | null;
}

export interface InitializePaymentResponse {
  reference: string;
  authorization_url: string;
  access_code: string;
}

export interface VerifyPaymentResponse {
  status: string;
  access_expires_at?: string | null;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export function parseErrorDetail(data: any, fallback: string): string {
  if (!data) return fallback;
  if (typeof data.detail === 'string') return data.detail;
  if (Array.isArray(data.detail) && data.detail.length > 0) {
    const first = data.detail[0];
    if (typeof first?.msg === 'string') return first.msg;
  }
  if (typeof data.message === 'string') return data.message;
  return fallback;
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const baseUrl = getApiBaseUrl();
  const res = await fetch(`${baseUrl}${path}`, {
    ...options,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });

  if (res.status === 204) {
    if (!res.ok) {
      throw new ApiError('Request failed. Please try again.', res.status);
    }
    return undefined as T;
  }

  const text = await res.text().catch(() => '');
  let data: any = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  if (!res.ok) {
    throw new ApiError(
      parseErrorDetail(data, 'Request failed. Please try again.'),
      res.status
    );
  }
  return data as T;
}

export function apiLogin(payload: LoginRequestPayload): Promise<LoginResponse> {
  const body: Record<string, unknown> = {
    email: payload.email,
    password: payload.password,
  };
  const trimmedMac = typeof payload.mac === 'string' ? payload.mac.trim() : '';
  if (trimmedMac) {
    body.mac = trimmedMac;
  }
  if (payload.ip !== undefined && payload.ip !== null) {
    body.ip = payload.ip;
  }
  if (payload.deviceName !== undefined && payload.deviceName !== null) {
    body.deviceName = payload.deviceName;
  }
  return apiRequest<LoginResponse>('/api/login', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export function apiRegister(payload: RegisterRequestPayload): Promise<MessageResponse> {
  const body: Record<string, unknown> = {
    user_type: payload.user_type,
    email: payload.email,
    password: payload.password,
  };
  const trimmedMac = typeof payload.mac === 'string' ? payload.mac.trim() : '';
  if (trimmedMac) {
    body.mac = trimmedMac;
  }
  if (payload.ip) {
    body.ip = payload.ip;
  }
  if (payload.deviceName) {
    body.deviceName = payload.deviceName;
  }
  if (payload.matric_no !== undefined && payload.matric_no !== null) {
    body.matric_no = payload.matric_no;
  }
  return apiRequest<MessageResponse>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export async function apiLogout(): Promise<MessageResponse> {
  const baseUrl = getApiBaseUrl();
  const primary = await fetch(`${baseUrl}/api/logout`, {
    method: 'POST',
    credentials: 'include',
  }).catch(() => null);

  if (primary && (primary.ok || primary.status === 204)) {
    const data = await primary.json().catch(() => null);
    return (data as MessageResponse) || { ok: true };
  }

  return apiRequest<MessageResponse>('/api/auth/logout', {
    method: 'POST',
  });
}

export function apiChangePassword(payload: {
  current_password: string;
  new_password: string;
}): Promise<MessageResponse> {
  return apiRequest<MessageResponse>('/api/auth/password', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function apiUpdateMyPassword(payload: {
  current_password: string;
  new_password: string;
}): Promise<void> {
  const baseUrl = getApiBaseUrl();
  const res = await fetch(`${baseUrl}/api/me/password`, {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (res.status === 204) {
    return;
  }

  const text = await res.text().catch(() => '');
  let data: any = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  if (!res.ok) {
    const fallback =
      res.status === 401
        ? 'Current password is incorrect.'
        : res.status === 422
          ? 'New password must be different and at least 8 characters long.'
          : 'Unable to update password. Please try again.';
    throw new Error(parseErrorDetail(data, fallback));
  }
}

export async function apiListPublicAnnouncements(): Promise<PublicAnnouncement[]> {
  const data = await apiRequest<any>('/api/announcements', {
    method: 'GET',
  });
  const list = Array.isArray(data)
    ? data
    : Array.isArray(data?.items)
      ? data.items
      : Array.isArray(data?.announcements)
        ? data.announcements
        : [];
  return list
    .filter((item: any) => item && typeof item.message === 'string' && item.active !== false)
    .map((item: any) => ({
      id: Number(item.id),
      message: String(item.message),
      active: item.active !== false,
      created_at: item.created_at ?? null,
    }));
}

export function apiGetMe(): Promise<MeResponse> {
  return apiRequest<MeResponse>('/api/me', {
    method: 'GET',
  });
}

export function apiUpdateMe(payload: {
  phone?: string | null;
  email?: string | null;
}): Promise<MeResponse> {
  return apiRequest<MeResponse>('/api/me', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function apiAddDevice(payload: {
  name: string;
  mac: string;
}): Promise<DeviceOut> {
  return apiRequest<DeviceOut>('/api/devices', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function apiUpdateDevice(
  deviceId: number,
  payload: { name?: string | null; auto_renew?: boolean | null }
): Promise<DeviceOut> {
  return apiRequest<DeviceOut>(`/api/devices/${deviceId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function apiDeleteDevice(deviceId: number): Promise<MessageResponse> {
  return apiRequest<MessageResponse>(`/api/devices/${deviceId}?confirm=true`, {
    method: 'DELETE',
  });
}

export function apiSetDevicePriority(deviceIds: number[]): Promise<MessageResponse> {
  return apiRequest<MessageResponse>('/api/devices/priority', {
    method: 'PUT',
    body: JSON.stringify({ device_ids: deviceIds }),
  });
}

export function apiListPlans(): Promise<PlanOut[]> {
  return apiRequest<PlanOut[]>('/api/plans', {
    method: 'GET',
  });
}

export function apiInitializePayment(payload: {
  plan_id: string;
  device_id?: number | null;
}): Promise<InitializePaymentResponse> {
  const body: Record<string, unknown> = { plan_id: payload.plan_id };
  if (typeof payload.device_id === 'number') {
    body.device_id = payload.device_id;
  }
  return apiRequest<InitializePaymentResponse>('/api/payments/initialize', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export function apiVerifyPayment(reference: string): Promise<VerifyPaymentResponse> {
  return apiRequest<VerifyPaymentResponse>(`/api/payments/verify/${encodeURIComponent(reference)}`, {
    method: 'GET',
  });
}

export async function apiRedeemPoints(
  planId: string,
  deviceId?: number | null
): Promise<RedeemPointsResponse> {
  const baseUrl = getApiBaseUrl();
  const body: Record<string, unknown> = { plan_id: planId };
  if (typeof deviceId === 'number') {
    body.device_id = deviceId;
  }
  const res = await fetch(`${baseUrl}/api/points/redeem`, {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const statusFallback =
      res.status === 402
        ? 'Not enough points to buy this plan.'
        : res.status === 422
          ? 'This plan cannot be bought with points.'
          : res.status === 403
            ? 'Device or account not allowed.'
            : 'Could not redeem points. Please try again.';
    throw new Error(parseErrorDetail(data, statusFallback));
  }
  return data as RedeemPointsResponse;
}

export interface StudentPaymentItem {
  reference: string;
  plan_title: string;
  amount_naira: number;
  status: string;
  method: string | null;
  paid_at: string | null;
  created_at: string | null;
  refunded_at: string | null;
}

export async function apiGetMyPayments(limit = 50): Promise<StudentPaymentItem[]> {
  const data = await apiRequest<any>(`/api/me/payments?limit=${limit}`, {
    method: 'GET',
  });
  const rows = Array.isArray(data)
    ? data
    : Array.isArray(data?.items)
      ? data.items
      : Array.isArray(data?.payments)
        ? data.payments
        : [];
  return rows.map((p: any) => ({
    reference: String(p.reference || ''),
    plan_title: String(p.plan_title || p.plan || 'WiFi Plan'),
    amount_naira: Number(p.amount_naira ?? 0),
    status: String(p.status || 'pending'),
    method: p.method ?? null,
    paid_at: p.paid_at ?? null,
    created_at: p.created_at ?? null,
    refunded_at: p.refunded_at ?? null,
  }));
}

export interface RouterTokenResponse {
  username: string;
  token: string;
  expires_in: number;
}

/** A paid device's router login, issued from the dashboard session (no password). */
export function apiGetRouterToken(deviceId: number): Promise<RouterTokenResponse> {
  return apiRequest<RouterTokenResponse>(`/api/devices/${deviceId}/router-token`, {
    method: 'POST',
  });
}

function formatExpiryDate(isoString?: string | null): string {
  if (!isoString) return 'No active plan';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return isoString;
  return (
    d.toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }) +
    ', ' +
    d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  );
}

function computeDaysLeft(isoString?: string | null): number {
  if (!isoString) return 0;
  const expiryMs = new Date(isoString).getTime();
  if (Number.isNaN(expiryMs)) return 0;
  const diff = expiryMs - Date.now();
  if (diff <= 0) return 0;
  return Math.max(1, Math.ceil(diff / (1000 * 60 * 60 * 24)));
}

function inferDeviceType(name: string | null): 'phone' | 'laptop' | 'tablet' | 'other' {
  const lower = (name || '').toLowerCase();
  if (lower.includes('ipad') || lower.includes('tablet')) return 'tablet';
  if (
    lower.includes('laptop') ||
    lower.includes('macbook') ||
    lower.includes('pc') ||
    lower.includes('windows') ||
    lower.includes('linux')
  ) {
    return 'laptop';
  }
  return 'phone';
}

export function mapDeviceOutToLinkedDevice(
  d: DeviceOut,
  currentMac?: string,
  fallbackIp?: string
): LinkedDevice {
  const days = computeDaysLeft(d.expires_at);
  return {
    id: String(d.id),
    backendId: d.id,
    name: d.name || 'Connected Device',
    deviceType: inferDeviceType(d.name),
    macAddress: d.mac_address,
    ipAddress: d.ip_address || fallbackIp || '—',
    isCurrentDevice:
      Boolean(currentMac) &&
      d.mac_address.toUpperCase() === (currentMac || '').toUpperCase(),
    boundPlan: d.bound_plan || 'No Active Plan',
    daysLeft: days,
    expiryDateFormatted: formatExpiryDate(d.expires_at),
    autoRenew: d.auto_renew,
    boundAt: 'Registered',
    status: d.status === 'active' || days > 0 ? 'active' : 'idle',
    lastSeen: d.last_seen || undefined,
    priority: typeof d.priority === 'number' ? d.priority : null,
  };
}

export function mapMeToSession(
  me: MeResponse,
  capturedDevice: CapturedDeviceInfo
): UserSession {
  const normalizedUserType = (
    ['student', 'lecturer', 'guest', 'gated'].includes(me.user_type)
      ? me.user_type
      : me.user_type === 'visitor'
        ? 'guest'
        : 'student'
  ) as 'student' | 'lecturer' | 'guest' | 'gated';

  const capturedMac = capturedDevice.isRouterCaptured ? capturedDevice.macAddress : '';
  const capturedIp = capturedDevice.isRouterCaptured ? capturedDevice.ipAddress : '';

  const devices: LinkedDevice[] = (me.devices || [])
    .map((d) => mapDeviceOutToLinkedDevice(d, capturedMac, capturedIp))
    .sort((a, b) => {
      const pa = typeof a.priority === 'number' ? a.priority : Number.MAX_SAFE_INTEGER;
      const pb = typeof b.priority === 'number' ? b.priority : Number.MAX_SAFE_INTEGER;
      return pa - pb;
    });

  const currentDevice = capturedMac
    ? devices.find((d) => d.isCurrentDevice)
    : undefined;

  const daysLeft =
    me.days_left !== null && me.days_left !== undefined
      ? me.days_left
      : computeDaysLeft(me.access_expires_at);

  return {
    id: me.id,
    isLoggedIn: true,
    isAdmin: Boolean(me.is_admin),
    mustChangePassword: Boolean(me.must_change_password),
    fullName: me.full_name || undefined,
    userType: normalizedUserType,
    matricNo: me.matric_no || '',
    email: me.email,
    department: me.department || undefined,
    level: me.level || undefined,
    phone: me.phone || '',
    planName: me.plan_name || 'No Plan Subscribed',
    durationLabel: '',
    isUnlimitedData: true,
    dataRemainingGB: 0,
    dataTotalGB: 0,
    connectedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    expiresAt: daysLeft > 0 ? `${daysLeft} Days Left` : 'No Active Subscription',
    daysLeft,
    hoursLeft: 0,
    expiryDateFormatted: formatExpiryDate(me.access_expires_at),
    autoRenew: me.auto_renew,
    deviceName: currentDevice?.name || (capturedMac ? capturedDevice.deviceName : ''),
    ipAddress: currentDevice?.ipAddress || capturedIp,
    macAddress: currentDevice?.macAddress || capturedMac,
    macDetectionSource: capturedMac ? capturedDevice.captureSource : 'Not connected via gateway',
    activeDevices: devices.length,
    maxDevices: me.max_devices ?? undefined,
    points: typeof me.points === 'number' ? me.points : 0,
    linkedDevices: devices,
    planCredits: Array.isArray(me.plan_credits)
      ? me.plan_credits.map((c) => ({
          id: Number(c.id),
          planId: String(c.plan_id || ''),
          planTitle: String(c.plan_title || c.plan_id || 'WiFi Plan'),
          slotsLeft: Number(c.slots_left ?? 0),
          expiresAt: c.expires_at ?? null,
        }))
      : [],
    openSlots: typeof me.open_slots === 'number' ? me.open_slots : 0,
  };
}