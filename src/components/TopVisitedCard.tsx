import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CalendarIcon, ChevronLeft, ChevronRight, Users, X } from 'lucide-react';
import { arSA } from 'date-fns/locale';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { supabase } from '@/integrations/supabase/client';
import { saudiDay, shiftDay, visitBounds, visitTime } from '@/lib/visit-dates';

function DateField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const [open, setOpen] = useState(false);
  const selected = value ? new Date(`${value}T12:00:00`) : undefined;
  return <div className="flex items-center gap-2">
    <span className="text-sm">{label}</span>
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild><Button variant="outline" className="w-36 justify-start" aria-label={`التاريخ ${label}`}><CalendarIcon />{value || 'اختاري التاريخ'}</Button></PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-0" dir="rtl">
        <Calendar mode="single" locale={arSA} selected={selected} defaultMonth={selected} className="pointer-events-auto" onSelect={(date) => {
          if (date) onChange(`${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`);
          setOpen(false);
        }} />
      </PopoverContent>
    </Popover>
  </div>;
}

export function TopVisitedCard() {
  const today = saudiDay();
  const [from, setFrom] = useState(shiftDay(today, -6));
  const [to, setTo] = useState(today);
  const [preset, setPreset] = useState<number | null>(7);
  const [selected, setSelected] = useState<{ id: string; name: string } | null>(null);
  const [page, setPage] = useState(0);
  const invalid = Boolean(from && to && from > to);
  const bounds = invalid ? {} : visitBounds(from, to);
  const ranking = useQuery({
    queryKey: ['admin-top-visited-dates', from, to], enabled: !invalid,
    queryFn: async () => {
      const result = await supabase.rpc('get_top_providers_by_date', bounds);
      if (result.error) throw result.error;
      return result.data ?? [];
    },
  });
  const details = useQuery({
    queryKey: ['admin-provider-visit-details', selected?.id, from, to, page], enabled: Boolean(selected) && !invalid,
    queryFn: async () => {
      if (!selected) return [];
      const result = await supabase.rpc('get_provider_visit_details', { p_provider_id: selected.id, ...bounds, p_offset: page * 50 });
      if (result.error) throw result.error;
      return result.data ?? [];
    },
  });
  const changeDate = (side: 'from' | 'to', value: string) => {
    if (side === 'from') setFrom(value); else setTo(value);
    setPreset(null); setPage(0); setSelected(null);
  };
  const total = details.data?.[0]?.total_count ?? 0;
  const th = 'px-3 py-2 text-right whitespace-nowrap font-semibold';
  const td = 'px-3 py-3';
  return <section className="mb-6 rounded-lg bg-card p-4 text-card-foreground" dir="rtl" aria-label="المزودين الأكثر زيارة">
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <h3 className="text-base font-bold">المزودين الأكثر زيارة</h3>
      <div className="flex flex-wrap gap-1" aria-label="فترة الزيارات">
        {[{ label: 'اليوم', days: 1 }, { label: 'الأسبوع', days: 7 }, { label: 'الشهر', days: 30 }, { label: 'الكل', days: 0 }].map((range) => <Button key={range.days} size="sm" variant={preset === range.days ? 'default' : 'outline'} aria-pressed={preset === range.days} onClick={() => {
          setPreset(range.days); setFrom(range.days ? shiftDay(today, 1 - range.days) : ''); setTo(range.days ? today : ''); setSelected(null); setPage(0);
        }}>{range.label}</Button>)}
      </div>
    </div>
    <div className="mb-3 flex flex-wrap items-center gap-3">
      <DateField label="من" value={from} onChange={(value) => changeDate('from', value)} />
      <DateField label="إلى" value={to} onChange={(value) => changeDate('to', value)} />
      <span className="text-xs text-muted-foreground">بتوقيت السعودية</span>
    </div>
    {invalid ? <p role="alert" className="py-4 text-destructive">تاريخ «من» لازم يكون قبل «إلى» أو نفس اليوم</p>
      : ranking.isLoading ? <p className="py-4 text-muted-foreground">جاري التحميل…</p>
      : ranking.error ? <p role="alert" className="py-4 text-destructive">تعذّر تحميل الزيارات <Button variant="outline" size="sm" onClick={() => void ranking.refetch()}>حاولي مرة ثانية</Button></p>
      : !ranking.data?.length ? <p className="py-4 text-muted-foreground">ما فيه زيارات في هذي الفترة</p>
      : <div className="overflow-x-auto"><table className="w-full text-sm"><thead className="border-b border-border text-muted-foreground"><tr>
        {['#', 'المزود', 'المشتركات', 'الزيارات', 'آخر زيارة', ''].map((title, i) => <th key={i} className={th}>{title}</th>)}
      </tr></thead><tbody>{ranking.data.map((row, i) => <tr key={row.provider_id} className="border-b border-border">
        <td className={td}>{i + 1}</td><td className={`${td} min-w-40 font-semibold`}><a href={`/provider/${row.provider_id}`} target="_blank" rel="noreferrer">{row.name}</a></td>
        <td className={td}>{row.subscribers}</td><td className={td}>{row.views}</td><td className={`${td} whitespace-nowrap text-muted-foreground`}>{visitTime(row.last_view)}</td>
        <td className={td}><Button size="sm" variant={selected?.id === row.provider_id ? 'default' : 'outline'} onClick={() => { setSelected({ id: row.provider_id, name: row.name }); setPage(0); }}><Users />تفاصيل الزيارات</Button></td>
      </tr>)}</tbody></table></div>}
    {selected && !invalid && <div className="mt-6 border-t border-border pt-4" aria-label="تفاصيل زيارات المزود">
      <div className="mb-3 flex items-start justify-between gap-3"><h4 className="min-w-0 break-words text-base font-bold">زيارات {selected.name}</h4><Button size="icon" variant="ghost" aria-label="إغلاق تفاصيل الزيارات" onClick={() => setSelected(null)}><X /></Button></div>
      {details.isLoading ? <p className="py-4 text-muted-foreground">جاري تحميل المشتركات…</p> : details.error ? <p role="alert" className="text-destructive">تعذّر تحميل التفاصيل <Button variant="outline" size="sm" onClick={() => void details.refetch()}>حاولي مرة ثانية</Button></p> : !details.data?.length ? <p className="py-4 text-muted-foreground">ما فيه زيارات في هذي الفترة</p> : <>
        <div className="overflow-x-auto"><table className="w-full text-sm"><thead className="border-b border-border text-muted-foreground"><tr>{['المشتركة', 'الإيميل', 'الجوال', 'تاريخ ووقت الزيارة'].map((title) => <th key={title} className={th}>{title}</th>)}</tr></thead>
          <tbody>{details.data.map((visit) => <tr key={visit.visit_id} className="border-b border-border"><td className={`${td} min-w-32`}>{visit.full_name || 'بدون اسم'}</td><td className={td}><span dir="ltr">{visit.email || visit.user_id}</span></td><td className={`${td} whitespace-nowrap`}><span dir="ltr">{visit.phone || '—'}</span></td><td className={`${td} whitespace-nowrap`}>{visitTime(visit.visited_at)}</td></tr>)}</tbody>
        </table></div>
        <div className="mt-3 flex items-center justify-between gap-2"><span className="text-xs text-muted-foreground">{total} زيارة · صفحة {page + 1} من {Math.ceil(total / 50)}</span><div className="flex gap-1"><Button variant="outline" size="icon" disabled={page === 0} aria-label="الصفحة السابقة" onClick={() => setPage(page - 1)}><ChevronRight /></Button><Button variant="outline" size="icon" disabled={(page + 1) * 50 >= total} aria-label="الصفحة التالية" onClick={() => setPage(page + 1)}><ChevronLeft /></Button></div></div>
      </>}
    </div>}
  </section>;
}
