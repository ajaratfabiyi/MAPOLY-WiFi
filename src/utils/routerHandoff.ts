import { apiGetRouterToken } from '../lib/api';
import type { CapturedDeviceInfo } from './deviceInfo';

/**
 * After a paid plan, log the device into the MikroTik hotspot straight away, so it
 * has internet without the user logging in again. Returns false if there is nothing
 * to hand off to, or the handoff fails. The dashboard still works in that case.
 */
export async function handOffPaidDeviceToRouter(
  deviceId: number,
  captured: CapturedDeviceInfo
): Promise<boolean> {
  if (!captured.linkLogin) return false;

  try {
    const handoff = await apiGetRouterToken(deviceId);
    const sep = captured.linkLogin.includes('?') ? '&' : '?';
    const dst = captured.linkOrig ? `&dst=${encodeURIComponent(captured.linkOrig)}` : '';
    window.location.href =
      `${captured.linkLogin}${sep}username=${encodeURIComponent(handoff.username)}` +
      `&password=${encodeURIComponent(handoff.token)}${dst}`;
    return true;
  } catch {
    return false;
  }
}
