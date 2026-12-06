// Date inputs represent calendar days in Saudi Arabia, regardless of browser timezone.
export function saudiDay(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Riyadh', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}
export function shiftDay(day: string, amount: number): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().slice(0, 10);
}
export function visitBounds(from: string, to: string) {
  if (from && to && from > to) throw new Error('تاريخ «من» لازم يكون قبل «إلى» أو نفس اليوم');
  return {
    ...(from ? { p_from: new Date(`${from}T00:00:00+03:00`).toISOString() } : {}),
    ...(to ? { p_to: new Date(`${shiftDay(to, 1)}T00:00:00+03:00`).toISOString() } : {}),
  };
}
export function visitTime(value: string): string {
  return new Date(value).toLocaleString('ar-SA-u-ca-gregory', { timeZone: 'Asia/Riyadh', dateStyle: 'short', timeStyle: 'medium' });
}
