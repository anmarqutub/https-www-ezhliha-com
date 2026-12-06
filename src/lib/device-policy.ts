export const MAX_APPROVED_DEVICES = 3;
export function summarizeDevices(devices: { device_sid: string; ip: string | null }[]) {
  const current = devices.filter((device) => device.device_sid.startsWith('sid:'));
  return {
    deviceCount: new Set(current.map((device) => device.device_sid)).size,
    addressCount: new Set(current.map((device) => device.ip).filter((ip): ip is string => Boolean(ip))).size,
  };
}
export function sharingMessage(_counts: { deviceCount?: number; addressCount?: number }) {
  return `مشاركة الحساب ممنوعة.
حسابك مسجّل على [${MAX_APPROVED_DEVICES}] أجهزة ولا يمكن الدخول بجهاز رابع.
المسموح ٣ أجهزة فقط؛ هذا الجهاز يحتاج موافقة الإدارة.

إذا كانت الأجهزة مو لك تواصل معنا على الواتساب: 0506036094`;
}
