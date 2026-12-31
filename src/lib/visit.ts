import {useQuery} from '@tanstack/react-query';
import {useEffect} from 'react';
import {get} from './api';
import {slotTime} from './format';
import {useNow} from './now';
import {refreshBookings} from './queries';
import {store} from './store';
import type {Booking} from './types';

/** Whether the current appointment is open as a half-page sheet, or resting as a strip at the bottom. */
export const full = store(true);
const AGAIN = 10 * 60000;
let timer: ReturnType<typeof setTimeout> | undefined;
export const expand = () => {clearTimeout(timer); full.set(true);};
/** It opens again by itself after ten minutes. */
export const minimise = () => {clearTimeout(timer); full.set(false); timer = setTimeout(expand, AGAIN);};

type Answer = {locked: boolean; expired?: boolean; otp?: string; otpCode?: string; code?: string};
/** The check-in OTP, which the server hands out only from 15 minutes before the visit. */
export function useCode(b: Booking, watching = true) {
  const now = useNow(watching ? 1000 : 60000);
  const opens = b.otpUnlockAt ? new Date(b.otpUnlockAt).getTime() : slotTime(b.date, b.timeSlot) - 15 * 60000;
  const open = now >= opens;
  // Asked for again now and then: too many wrong tries at the salon make a new code.
  const q = useQuery({queryKey: ['code', b.id, open], enabled: open && watching, staleTime: 0, refetchInterval: 20000, queryFn: () => get<Answer>(`/api/user/bookings/${b.id}/otp`)});
  const refused = q.isError;
  // The server stops answering once the visit is over, so the list on this phone is out of date.
  useEffect(() => {if (refused) refreshBookings();}, [refused]);
  return {opens, open, left: Math.max(0, opens - now), code: q.data?.otp ?? q.data?.otpCode ?? q.data?.code, ended: !!q.data?.expired};
}

export const split = (ms: number) => {
  const s = Math.ceil(ms / 1000);
  return {days: Math.floor(s / 86400), hr: Math.floor(s / 3600) % 24, min: Math.floor(s / 60) % 60, sec: s % 60};
};
export const brief = (ms: number) => {
  const {days, hr, min, sec} = split(ms);
  return days ? `${days}d ${hr}h` : hr ? `${hr}h ${min}m` : `${min}:${String(sec).padStart(2, '0')}`;
};
