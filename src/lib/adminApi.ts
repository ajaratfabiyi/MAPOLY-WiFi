import { apiRequest } from './api';

export interface AdminUserItem {
  id: number;
  email: string;
  full_name: string | null;
  matric_no: string | null;
  user_type: string;
  department: string | null;
  level: string | null;
  phone: string | null;
  points: number;
  is_active: boolean;
  is_admin?: boolean;
  max_devices: number | null;
  gated_until?: string | null;
  created_at?: string | null;
}

export interface AdminUsersListResponse {
  items: AdminUserItem[];
  total: number;
}

export interface AdminDeviceItem {
  id: number;
  name: string | null;
  mac_address: string;
  ip_address: string | null;
  bound_plan: string | null;
  status: string;
  expires_at: string | null;
  last_seen?: string | null;
}

export interface AdminCreateGatedUserPayload {
  email: string;
  full_name: string;
  temporary_password: string;
  matric_no?: string | null;
  department?: string | null;
  level?: string | null;
  phone?: string | null;
  gated_until?: string;
  duration_days?: number;
}

export interface AdminCreateGatedUserResponse {
  id?: number;
  email: string;
  temporary_password?: string;
  full_name?: string | null;
  gated_until?: string | null;
}

export interface AdminBulkGatedResult {
  created_count?: number;
  skipped_count?: number;
  errors?: Array<{ row?: number; email?: string; detail?: string }>;
  created?: Array<{ email: string; temporary_password?: string }>;
  message?: string;
  [key: string]: unknown;
}

export interface AdminOnlineDevice {
  username: string;
  mac: string;
  ip: string;
  started_at: string | null;
  user_id?: number;
}

export interface AdminBlockItem {
  mac: string;
  reason: string | null;
  created_at?: string | null;
  created_by?: string | null;
}

export interface AdminPointHistoryItem {
  id?: number;
  delta: number;
  reason: string | null;
  balance_after?: number;
  created_at?: string | null;
  admin_email?: string | null;
}

export interface AdminUserPointsResponse {
  points: number;
  history: AdminPointHistoryItem[];
}

export interface AdminPointsSummary {
  total_points: number;
  accounts_with_points: number;
}

export interface AdminPaymentItem {
  reference: string;
  email: string;
  plan: string;
  amount_naira: number;
  status: string;
  paid_at: string | null;
  refunded: boolean;
  refunded_at?: string | null;
}

export interface AdminPlanItem {
  id: string;
  title: string;
  price_naira: number;
  duration_hours: number;
  speed_limit_mbps: number | null;
  points_award: number;
  points_cost: number | null;
  device_count: number;
  on_sale: boolean;
  saleFieldKey: 'popular' | 'on_sale' | 'is_active';
}

export interface AdminCreatePlanPayload {
  id: string;
  title: string;
  duration_hours: number;
  price_kobo: number;
  speed_limit_mbps?: number | null;
  points_award?: number;
  points_cost?: number | null;
  device_count: number;
  is_active?: boolean;
}

export interface AdminAnnouncementItem {
  id: number;
  message: string;
  active: boolean;
  created_at?: string | null;
}

export interface AdminReportsSummary {
  days: number;
  payments_count: number;
  payments_total_naira: number;
  new_users: number;
  total_users: number;
  gated_users: number;
  devices_seen_last_15_mins: number;
  devices_connected_now: number;
}

export interface AdminAuditActionItem {
  id?: number;
  who: string;
  what: string;
  target: string;
  when: string;
}

export interface AdminLoginAuditItem {
  id?: number;
  user_id?: number | null;
  email?: string | null;
  mac?: string | null;
  ip?: string | null;
  success?: boolean;
  reason?: string | null;
  when: string;
}

function unwrapArray(data: any, keys: string[]): any[] {
  if (Array.isArray(data)) return data;
  if (data && typeof data === 'object') {
    for (const key of keys) {
      if (Array.isArray(data[key])) return data[key];
    }
  }
  return [];
}

function mapAdminUser(raw: any): AdminUserItem {
  return {
    id: Number(raw.id),
    email: String(raw.email || ''),
    full_name: raw.full_name ?? raw.name ?? null,
    matric_no: raw.matric_no ?? null,
    user_type: String(raw.user_type || 'student'),
    department: raw.department ?? null,
    level: raw.level ?? null,
    phone: raw.phone ?? null,
    points: typeof raw.points === 'number' ? raw.points : Number(raw.points || 0),
    is_active: raw.is_active !== undefined ? Boolean(raw.is_active) : true,
    is_admin: Boolean(raw.is_admin),
    max_devices:
      raw.max_devices === null || raw.max_devices === undefined
        ? null
        : Number(raw.max_devices),
    gated_until: raw.gated_until ?? null,
    created_at: raw.created_at ?? null,
  };
}

// a) Users
export async function apiAdminListUsers(params: {
  q?: string;
  limit?: number;
  offset?: number;
  userType?: string;
}): Promise<AdminUsersListResponse> {
  const search = new URLSearchParams();
  if (params.q !== undefined) search.set('q', params.q);
  if (params.limit !== undefined) search.set('limit', String(params.limit));
  if (params.offset !== undefined) search.set('offset', String(params.offset));
  if (params.userType) search.set('user_type', params.userType);

  const qs = search.toString();
  const data = await apiRequest<any>(`/api/admin/users${qs ? `?${qs}` : ''}`, {
    method: 'GET',
  });

  const rows = unwrapArray(data, ['items', 'users', 'results', 'data']).map(mapAdminUser);
  const total =
    typeof data?.total === 'number'
      ? data.total
      : typeof data?.count === 'number'
        ? data.count
        : rows.length;
  return { items: rows, total };
}

export async function apiAdminPatchUser(
  userId: number,
  payload: { is_active?: boolean; max_devices?: number | null }
): Promise<AdminUserItem> {
  const data = await apiRequest<any>(`/api/admin/users/${userId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  return mapAdminUser(data);
}

export function apiAdminResetUserPassword(
  userId: number,
  temporary_password: string
): Promise<{ ok?: boolean; message?: string }> {
  return apiRequest(`/api/admin/users/${userId}/reset-password`, {
    method: 'POST',
    body: JSON.stringify({ temporary_password }),
  });
}

export interface AdminUserCountsResponse {
  total: number;
  by_type: {
    student: number;
    lecturer: number;
    guest: number;
    gated: number;
  };
  active: number;
  disabled: number;
  admins: number;
  paid: number;
  free: number;
}

export async function apiAdminGetUserCounts(): Promise<AdminUserCountsResponse> {
  const data = await apiRequest<any>('/api/admin/users/counts', {
    method: 'GET',
  });
  return {
    total: Number(data?.total ?? 0),
    by_type: {
      student: Number(data?.by_type?.student ?? 0),
      lecturer: Number(data?.by_type?.lecturer ?? 0),
      guest: Number(data?.by_type?.guest ?? 0),
      gated: Number(data?.by_type?.gated ?? 0),
    },
    active: Number(data?.active ?? 0),
    disabled: Number(data?.disabled ?? 0),
    admins: Number(data?.admins ?? 0),
    paid: Number(data?.paid ?? 0),
    free: Number(data?.free ?? 0),
  };
}

export function apiAdminCreateAdmin(payload: {
  email: string;
  full_name: string;
  temporary_password: string;
}): Promise<{ id?: number; email?: string; full_name?: string; message?: string }> {
  return apiRequest('/api/admin/admins', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function apiAdminDeleteUser(
  userId: number,
  confirm_email: string
): Promise<void> {
  return apiRequest<void>(`/api/admin/users/${userId}/delete`, {
    method: 'POST',
    body: JSON.stringify({ confirm_email }),
  });
}

export async function apiAdminResetDatabase(): Promise<{ accounts_deleted: number }> {
  const data = await apiRequest<any>('/api/admin/database/reset', {
    method: 'POST',
    body: JSON.stringify({ confirm: 'RESET' }),
  });
  return {
    accounts_deleted: Number(data?.accounts_deleted ?? 0),
  };
}

export function apiAdminDisconnectUser(
  userId: number
): Promise<{ ok?: boolean; disconnected?: number; message?: string }> {
  return apiRequest(`/api/admin/users/${userId}/disconnect`, {
    method: 'POST',
  });
}

// b) Gated accounts
export function apiAdminCreateGatedUser(
  payload: AdminCreateGatedUserPayload
): Promise<AdminCreateGatedUserResponse> {
  return apiRequest<AdminCreateGatedUserResponse>('/api/admin/gated-users', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function apiAdminBulkGatedUsers(csv: string): Promise<AdminBulkGatedResult> {
  return apiRequest<AdminBulkGatedResult>('/api/admin/gated-users/bulk', {
    method: 'POST',
    body: JSON.stringify({ csv }),
  });
}

export function apiAdminExtendGatedUser(
  userId: number,
  payload: { duration_days?: number; gated_until?: string | null }
): Promise<AdminUserItem> {
  return apiRequest<AdminUserItem>(`/api/admin/gated-users/${userId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function apiAdminDisableGatedGroup(
  user_ids: number[]
): Promise<{ ok?: boolean; disabled_count?: number; message?: string }> {
  return apiRequest('/api/admin/gated-users/disable-group', {
    method: 'POST',
    body: JSON.stringify({ user_ids }),
  });
}

// c) Devices on user detail
export async function apiAdminGetUserDevices(userId: number): Promise<AdminDeviceItem[]> {
  const data = await apiRequest<any>(`/api/admin/users/${userId}/devices`, {
    method: 'GET',
  });
  const rows = unwrapArray(data, ['items', 'devices', 'data']);
  return rows.map((d: any) => ({
    id: Number(d.id),
    name: d.name ?? null,
    mac_address: String(d.mac_address || d.mac || ''),
    ip_address: d.ip_address ?? d.ip ?? null,
    bound_plan: d.bound_plan ?? d.plan_name ?? null,
    status: String(d.status || 'unknown'),
    expires_at: d.expires_at ?? null,
    last_seen: d.last_seen ?? null,
  }));
}

export function apiAdminDisconnectDevice(
  deviceId: number
): Promise<{ ok?: boolean; message?: string }> {
  return apiRequest(`/api/admin/devices/${deviceId}/disconnect`, {
    method: 'POST',
  });
}

export function apiAdminDeleteDevice(deviceId: number): Promise<void> {
  return apiRequest<void>(`/api/admin/devices/${deviceId}`, {
    method: 'DELETE',
  });
}

export function apiAdminGrantDevicePlan(
  deviceId: number,
  plan_id: string
): Promise<{ expires_at?: string | null; access_expires_at?: string | null; status?: string }> {
  return apiRequest(`/api/admin/devices/${deviceId}/grant`, {
    method: 'POST',
    body: JSON.stringify({ plan_id }),
  });
}

// d) Live network
export async function apiAdminGetOnlineNetwork(): Promise<AdminOnlineDevice[]> {
  const data = await apiRequest<any>('/api/admin/network/online', {
    method: 'GET',
  });
  const rows = unwrapArray(data, ['items', 'sessions', 'devices', 'online', 'data']);
  return rows.map((r: any) => ({
    username: String(r.username || r.email || r.user || '—'),
    mac: String(r.mac || r.mac_address || '—'),
    ip: String(r.ip || r.ip_address || '—'),
    started_at: r.started_at ?? r.connected_at ?? r.start_time ?? null,
    user_id: typeof r.user_id === 'number' ? r.user_id : undefined,
  }));
}

// e) Blocks
export async function apiAdminListBlocks(): Promise<AdminBlockItem[]> {
  const data = await apiRequest<any>('/api/admin/blocks', {
    method: 'GET',
  });
  const rows = unwrapArray(data, ['items', 'blocks', 'data']);
  return rows.map((b: any) => ({
    mac: String(b.mac || b.mac_address || ''),
    reason: b.reason ?? null,
    created_at: b.created_at ?? null,
    created_by: b.created_by ?? null,
  }));
}

export function apiAdminCreateBlock(payload: {
  mac: string;
  reason?: string;
}): Promise<AdminBlockItem> {
  return apiRequest<AdminBlockItem>('/api/admin/blocks', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function apiAdminDeleteBlock(mac: string): Promise<void> {
  return apiRequest<void>(`/api/admin/blocks/${encodeURIComponent(mac)}`, {
    method: 'DELETE',
  });
}

// f) Points
export async function apiAdminGetUserPoints(userId: number): Promise<AdminUserPointsResponse> {
  const data = await apiRequest<any>(`/api/admin/users/${userId}/points`, {
    method: 'GET',
  });
  const historyRows = unwrapArray(data, ['history', 'items', 'transactions', 'ledger']);
  return {
    points:
      typeof data?.points === 'number'
        ? data.points
        : typeof data?.balance === 'number'
          ? data.balance
          : Number(data?.points_balance || 0),
    history: historyRows.map((h: any) => ({
      id: typeof h.id === 'number' ? h.id : undefined,
      delta: Number(h.delta ?? h.amount ?? 0),
      reason: h.reason ?? h.description ?? null,
      balance_after:
        typeof h.balance_after === 'number' ? h.balance_after : undefined,
      created_at: h.created_at ?? h.timestamp ?? null,
      admin_email: h.admin_email ?? h.actor ?? null,
    })),
  };
}

export async function apiAdminAdjustUserPoints(
  userId: number,
  payload: { delta: number; reason: string }
): Promise<{ points: number; balance?: number; points_balance?: number }> {
  const data = await apiRequest<any>(`/api/admin/users/${userId}/points`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  const points =
    typeof data?.points === 'number'
      ? data.points
      : typeof data?.points_balance === 'number'
        ? data.points_balance
        : Number(data?.balance ?? 0);
  return { points, ...data };
}

export async function apiAdminGetPointsSummary(): Promise<AdminPointsSummary> {
  const data = await apiRequest<any>('/api/admin/points/summary', {
    method: 'GET',
  });
  return {
    total_points: Number(data?.total_points ?? data?.total ?? 0),
    accounts_with_points: Number(
      data?.accounts_with_points ?? data?.accounts_count ?? data?.holders ?? 0
    ),
  };
}

// g) Payments
export async function apiAdminListPayments(
  status?: '' | 'pending' | 'success' | 'failed'
): Promise<AdminPaymentItem[]> {
  const qs = status ? `?status=${encodeURIComponent(status)}` : '';
  const data = await apiRequest<any>(`/api/admin/payments${qs}`, {
    method: 'GET',
  });
  const rows = unwrapArray(data, ['items', 'payments', 'data']);
  return rows.map((p: any) => ({
    reference: String(p.reference || ''),
    email: String(p.email || p.user_email || ''),
    plan: String(p.plan || p.plan_title || p.plan_id || ''),
    amount_naira: Number(p.amount_naira ?? p.amount ?? 0),
    status: String(p.status || ''),
    paid_at: p.paid_at ?? p.paid ?? p.verified_at ?? null,
    refunded: Boolean(p.refunded ?? p.is_refunded ?? false),
    refunded_at: p.refunded_at ?? null,
  }));
}

export function apiAdminRefundPayment(
  reference: string
): Promise<{ ok?: boolean; refunded?: boolean; status?: string }> {
  return apiRequest(`/api/admin/payments/${encodeURIComponent(reference)}/refund`, {
    method: 'POST',
  });
}

// h) Plans
export async function apiAdminListPlans(): Promise<AdminPlanItem[]> {
  const data = await apiRequest<any>('/api/admin/plans', {
    method: 'GET',
  });
  const rows = unwrapArray(data, ['items', 'plans', 'data']);
  return rows.map((p: any) => {
    const saleFieldKey: 'popular' | 'on_sale' | 'is_active' =
      'on_sale' in p
        ? 'on_sale'
        : 'is_active' in p
          ? 'is_active'
          : 'popular';
    const onSale =
      'on_sale' in p
        ? Boolean(p.on_sale)
        : 'is_active' in p
          ? Boolean(p.is_active)
          : Boolean(p.popular);

    return {
      id: String(p.id),
      title: String(p.title || ''),
      price_naira: Number(p.price_naira ?? 0),
      duration_hours:
        typeof p.duration_hours === 'number' && p.duration_hours >= 1
          ? Math.floor(p.duration_hours)
          : 24,
      speed_limit_mbps:
        p.speed_limit_mbps === null || p.speed_limit_mbps === undefined
          ? null
          : Number(p.speed_limit_mbps),
      points_award: Number(p.points_award ?? 0),
      points_cost:
        p.points_cost === null || p.points_cost === undefined
          ? null
          : Number(p.points_cost),
      device_count:
        typeof p.device_count === 'number' && p.device_count >= 1
          ? Math.floor(p.device_count)
          : 1,
      on_sale: onSale,
      saleFieldKey,
    };
  });
}

export function apiAdminCreatePlan(
  payload: AdminCreatePlanPayload
): Promise<any> {
  return apiRequest('/api/admin/plans', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function apiAdminPatchPlan(
  planId: string,
  payload: Record<string, string | number | boolean | null>
): Promise<any> {
  return apiRequest(`/api/admin/plans/${encodeURIComponent(planId)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function apiAdminDeletePlan(planId: string): Promise<void> {
  return apiRequest<void>(`/api/admin/plans/${encodeURIComponent(planId)}`, {
    method: 'DELETE',
  });
}

// i) Announcements
export async function apiAdminListAnnouncements(): Promise<AdminAnnouncementItem[]> {
  const data = await apiRequest<any>('/api/admin/announcements', {
    method: 'GET',
  });
  const rows = unwrapArray(data, ['items', 'announcements', 'data']);
  return rows.map((a: any) => ({
    id: Number(a.id),
    message: String(a.message || ''),
    active: a.active !== undefined ? Boolean(a.active) : Boolean(a.is_active),
    created_at: a.created_at ?? null,
  }));
}

export function apiAdminCreateAnnouncement(
  message: string
): Promise<AdminAnnouncementItem> {
  return apiRequest<AdminAnnouncementItem>('/api/admin/announcements', {
    method: 'POST',
    body: JSON.stringify({ message }),
  });
}

export function apiAdminToggleAnnouncement(
  id: number,
  active: boolean
): Promise<AdminAnnouncementItem> {
  return apiRequest<AdminAnnouncementItem>(`/api/admin/announcements/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ active }),
  });
}

// j) Reports
export async function apiAdminGetReportsSummary(
  days: 1 | 7 | 30
): Promise<AdminReportsSummary> {
  const data = await apiRequest<any>(`/api/admin/reports/summary?days=${days}`, {
    method: 'GET',
  });
  return {
    days: Number(data?.days ?? days),
    payments_count: Number(data?.payments_count ?? data?.payments ?? 0),
    payments_total_naira: Number(
      data?.payments_total_naira ?? data?.revenue_naira ?? data?.total_naira ?? 0
    ),
    new_users: Number(data?.new_users ?? 0),
    total_users: Number(data?.total_users ?? 0),
    gated_users: Number(data?.gated_users ?? 0),
    devices_seen_last_15_mins: Number(
      data?.devices_seen_last_15_mins ??
        data?.devices_seen_15m ??
        data?.recent_devices ??
        0
    ),
    devices_connected_now: Number(
      data?.devices_connected_now ?? data?.online_devices ?? data?.connected_now ?? 0
    ),
  };
}

// k) Audit
export async function apiAdminListAudit(): Promise<AdminAuditActionItem[]> {
  const data = await apiRequest<any>('/api/admin/audit', {
    method: 'GET',
  });
  const rows = unwrapArray(data, ['items', 'logs', 'audit', 'data']);
  return rows.map((r: any) => ({
    id: typeof r.id === 'number' ? r.id : undefined,
    who: String(r.who || r.admin_email || r.actor || '—'),
    what: String(r.what || r.action || '—'),
    target: String(r.target || r.resource || r.target_id || '—'),
    when: String(r.when || r.created_at || r.timestamp || ''),
  }));
}

export async function apiAdminListLoginAudit(params?: {
  user_id?: string;
  mac?: string;
}): Promise<AdminLoginAuditItem[]> {
  const search = new URLSearchParams();
  if (params?.user_id?.trim()) search.set('user_id', params.user_id.trim());
  if (params?.mac?.trim()) search.set('mac', params.mac.trim());
  const qs = search.toString();

  const data = await apiRequest<any>(`/api/admin/audit/logins${qs ? `?${qs}` : ''}`, {
    method: 'GET',
  });
  const rows = unwrapArray(data, ['items', 'logins', 'logs', 'data']);
  return rows.map((r: any) => ({
    id: typeof r.id === 'number' ? r.id : undefined,
    user_id: typeof r.user_id === 'number' ? r.user_id : null,
    email: r.email ?? r.username ?? null,
    mac: r.mac ?? r.mac_address ?? null,
    ip: r.ip ?? r.ip_address ?? null,
    success: typeof r.success === 'boolean' ? r.success : undefined,
    reason: r.reason ?? r.outcome ?? null,
    when: String(r.when || r.created_at || r.timestamp || ''),
  }));
}
