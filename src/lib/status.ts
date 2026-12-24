import type {Colors} from '@/ui/theme';
import {slotTime} from './format';
import type {Booking} from './types';

type Tone = 'good' | 'wait' | 'bad' | 'plain';
const labels: Record<Booking['status'], [string, Tone]> = {
  pending: ['Payment pending', 'wait'], confirmed: ['Confirmed', 'good'], rescheduled: ['Confirmed', 'good'], arrived: ['Checked in', 'good'],
  completed: ['Completed', 'plain'], cancelled: ['Cancelled', 'bad'], rejected: ['Declined by salon', 'bad'], expired: ['Expired', 'plain'],
  no_show: ['Missed', 'plain'], reschedule_requested: ['Waiting for salon', 'wait'],
};
/** An unpaid hold ends on time even if the server has not tidied it up yet. */
export const isExpired = (b: Booking) => b.status === 'pending' && b.paymentStatus !== 'paid' && !!b.pendingUntil && Date.now() > new Date(b.pendingUntil).getTime();
export const statusOf = (b: Booking) => (isExpired(b) ? labels.expired : labels[b.status] ?? [b.status, 'plain' as Tone]);
export const toneColors = (tone: Tone, c: Colors) => ({
  good: {text: c.good, back: c.goodTint}, wait: {text: c.wait, back: c.waitTint}, bad: {text: c.bad, back: c.tint}, plain: {text: c.muted, back: c.line},
})[tone];
export const isUpcoming = (b: Booking) => !isExpired(b) && ['pending', 'confirmed', 'rescheduled', 'reschedule_requested', 'arrived'].includes(b.status)
  && slotTime(b.date, b.timeSlot) > Date.now() - 6 * 3600000;
export const professional = (b: Booking) => (b.anyProfessional || !b.barberName ? 'Any stylist' : `with ${b.barberName}`);
