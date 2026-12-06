export const MAX_APPROVED_DEVICES = 3;
export function summarizeDevices(devices: { device_sid: string; ip: string | null }[]) {
  const current = devices.filter((device) => device.device_sid.startsWith('sid:'));
  return {
    deviceCount: new Set(current.map((device) => device.device_sid)).size,
    addressCount: new Set(current.map((device) => device.ip).filter((ip): ip is string => Boolean(ip))).size,
  };
}
export function sharingMessage(counts: { deviceCount?: number; addressCount?: number }) {
  const count = counts.deviceCount ?? 0;
  const addresses = counts.addressCount ?? 0;
  return `مشاركة الحساب ممنوعة. حسابك مسجّل على ${count} أجهزة و${addresses} عناوين شبكة مختلفة. المسموح ${MAX_APPROVED_DEVICES} أجهزة؛ هذا الجهاز يحتاج موافقة الإدارة. إذا الأجهزة مو لك، تواصلي معنا. عدد عناوين الشبكة ما يعني بالضرورة عدد المدن.`;
}
