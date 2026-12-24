import type {Combo, Discount, Salon, Service} from './types';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Indian grouping, without paise unless there are some. */
export const rupees = (n: number | null | undefined) => {
  const [whole, paise] = Math.abs(n || 0).toFixed(2).split('.');
  const last = whole.slice(-3);
  const rest = whole.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return `${(n || 0) < 0 ? '-' : ''}₹${rest ? `${rest},` : ''}${last}${paise === '00' ? '' : `.${paise}`}`;
};

// Salons work in Indian time wherever the phone is.
export const istDay = (offset = 0) => new Date(Date.now() + 330 * 60000 + offset * 86400000).toISOString().slice(0, 10);
export const slotTime = (date: string, time: string) => new Date(`${date}T${time}:00+05:30`).getTime();
const parts = (date: string) => new Date(`${date}T00:00:00Z`);
export const weekday = (date: string) => DAYS[parts(date).getUTCDay()];
export const dayNumber = (date: string) => parts(date).getUTCDate();
export const day = (date: string, {year = false, today = true} = {}) => {
  if (today && date === istDay()) return 'Today';
  if (today && date === istDay(1)) return 'Tomorrow';
  const d = parts(date);
  return `${DAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}${year ? ` ${d.getUTCFullYear()}` : ''}`;
};
export const plainDate = (date: string) => {
  const d = parts(date);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
};
export const clock = (time?: string | null) => {
  if (!time) return '';
  const [h, m = 0] = time.split(':').map(Number);
  return `${h % 12 || 12}${m ? `:${String(m).padStart(2, '0')}` : ''} ${h >= 12 ? 'PM' : 'AM'}`;
};
/** Always with minutes, so a grid of times lines up. */
export const clockFull = (time: string) => {
  const [h, m] = time.split(':');
  return `${Number(h) % 12 || 12}:${m} ${Number(h) >= 12 ? 'PM' : 'AM'}`;
};
export const clockAt = (ms: number) => clock(new Date(ms + 330 * 60000).toISOString().slice(11, 16));

/** The server sends times as text or as a database timestamp. */
export const toMs = (at: unknown): number => {
  if (typeof at === 'string') return new Date(at).getTime();
  const t = at as {_seconds?: number; seconds?: number} | undefined;
  return (t?._seconds ?? t?.seconds ?? 0) * 1000;
};
export const ago = (at: unknown) => {
  const ms = toMs(at);
  if (!ms) return '';
  const min = Math.floor((Date.now() - ms) / 60000);
  if (min < 1) return 'Just now';
  if (min < 60) return `${min} min ago`;
  if (min < 1440) return `${Math.floor(min / 60)} hr ago`;
  if (min < 10080) return `${Math.floor(min / 1440)} d ago`;
  return plainDate(new Date(ms + 330 * 60000).toISOString().slice(0, 10));
};

// Same reading of durations as the server, which decides what fits.
const minutesIn = (text?: string) => {
  const s = String(text ?? '').split('-')[0].trim();
  const hr = s.match(/(\d+)\s*hr/);
  const min = s.match(/(\d+)\s*min/);
  if (hr || min) return Number(hr?.[1] ?? 0) * 60 + Number(min?.[1] ?? 0);
  return parseInt(s, 10) || 0;
};
export const serviceMinutes = (s: Service) => minutesIn(s.duration) || 60;
export const comboMinutes = (c: Combo) => c.totalDurationMinutes || minutesIn(c.totalDuration) || 60;
export const minutes = (n: number) => {
  const h = Math.floor(n / 60);
  return [h && `${h} hr`, n % 60 && `${n % 60} min`].filter(Boolean).join(' ') || '0 min';
};

/** The discount the server will apply to one service. Combos only get whole-salon discounts. */
export const discountFor = (discounts: Discount[] | undefined, serviceId?: string) =>
  (discounts?.find(d => serviceId && d.discountType === 'specific' && d.applicableServiceIds.includes(serviceId)) ?? discounts?.find(d => d.discountType !== 'specific'))?.percentage ?? 0;

export const cover = (s: Pick<Salon, 'images' | 'heroImageIndex'>) => s.images?.[s.heroImageIndex ?? 0] ?? s.images?.[0];
export const place = (s: Pick<Salon, 'area' | 'city'>) => [s.area, s.city].filter(Boolean).join(', ');

const LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const openLine = (s: Salon) => {
  if (!s.workingHours?.from || !s.workingHours.to) return '';
  const now = new Date(Date.now() + 330 * 60000);
  if (s.weeklyOff?.includes(LONG[now.getUTCDay()])) return 'Closed today';
  const hm = now.toISOString().slice(11, 16);
  if (hm < s.workingHours.from) return `Opens at ${clock(s.workingHours.from)}`;
  return hm < s.workingHours.to ? `Open until ${clock(s.workingHours.to)}` : 'Closed now';
};
