import {useQuery} from '@tanstack/react-query';
import {router, Stack, useLocalSearchParams} from 'expo-router';
import {useEffect, useState} from 'react';
import {Linking, View} from 'react-native';
import {get} from '@/lib/api';
import {clock, clockAt, day, rupees, slotTime} from '@/lib/format';
import {useBooking, useSalon} from '@/lib/queries';
import {isExpired, professional, statusOf, toneColors} from '@/lib/status';
import type {Booking} from '@/lib/types';
import {directions} from '@/app/salon/[id]';
import {Foot} from '@/ui/Foot';
import {Bone, Button, Card, Failed, Line, Notice, Price, Row, T, Tag, usePull} from '@/ui/kit';
import {font, useColors} from '@/ui/theme';

function useNow(every: number) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), every);
    return () => clearInterval(timer);
  }, [every]);
  return now;
}

type Code = {locked: boolean; unlockAt?: string | null; expired?: boolean; otp?: string; otpCode?: string; code?: string};
function CheckIn({b}: {b: Booking}) {
  const c = useColors();
  const now = useNow(15000);
  const opens = b.otpUnlockAt ? new Date(b.otpUnlockAt).getTime() : slotTime(b.date, b.timeSlot) - 15 * 60000;
  const open = now >= opens;
  // Asked for again now and then: too many wrong tries at the salon make a new code.
  const q = useQuery({queryKey: ['code', b.id, open], enabled: open, staleTime: 0, refetchInterval: 20000, queryFn: () => get<Code>(`/api/user/bookings/${b.id}/otp`)});
  const code = q.data?.otp ?? q.data?.otpCode ?? q.data?.code;
  return (
    <View style={{borderRadius: 20, borderCurve: 'continuous', borderWidth: 1.5, borderColor: code ? c.rose : c.line, backgroundColor: c.card, padding: 18, alignItems: 'center', gap: 6}}>
      <T>Your check-in code</T>
      {code ? <><T selectable maxFontSizeMultiplier={1.1} accessibilityLabel={code.split('').join(' ')} style={{fontFamily: font.bold, fontSize: 48, lineHeight: 58, letterSpacing: 12, paddingLeft: 12}}>{code}</T><T v="small">Show this when you arrive</T></>
        : q.data?.expired ? <T v="small" style={{textAlign: 'center'}}>This code has ended. Please speak to the salon.</T>
        : <><T v="title" tint={c.muted}>{open ? 'Getting your code' : `Opens at ${clockAt(opens)}`}</T><T v="small" style={{textAlign: 'center'}}>It appears here 15 minutes before your visit.</T></>}
    </View>
  );
}

function Hold({b}: {b: Booking}) {
  const c = useColors();
  const now = useNow(1000);
  const left = Math.max(0, Math.floor((new Date(b.pendingUntil!).getTime() - now) / 1000));
  return <View style={{borderRadius: 18, backgroundColor: c.waitTint, padding: 16}}><T tint={c.wait} style={{fontFamily: font.semi}}>{left ? `Pay within ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')} to keep this time.` : 'This time is no longer held.'}</T></View>;
}

function note(b: Booking) {
  if (b.status === 'reschedule_requested' && b.rescheduleRequest) return `You asked to move to ${day(b.rescheduleRequest.newDate)}, ${clock(b.rescheduleRequest.newTime)}. The salon will answer soon.`;
  if (b.status === 'rejected') return b.rejectionReason;
  if (b.status === 'no_show') return 'The salon did not check you in for this visit.';
  if (isExpired(b) || b.status === 'expired') return 'It was not paid in time, so the salon gave this time back.';
  if (b.status !== 'cancelled') return '';
  if (b.refundAmount && b.refundStatus === 'completed') return `${rupees(b.refundAmount)} was refunded to the way you paid.`;
  if (b.refundAmount && b.refundStatus !== 'not_applicable') return `${rupees(b.refundAmount)} is being refunded to the way you paid.`;
  return '';
}

export default function BookingScreen() {
  const {id} = useLocalSearchParams<{id: string}>();
  const c = useColors();
  const q = useBooking(id);
  const b = q.data;
  const salon = useSalon(b?.salonId ?? '').data;
  const refresh = usePull(q.refetch);
  if (q.isError) return <Failed error={q.error} retry={q.refetch} />;
  if (q.fetchStatus === 'idle' && !b) return <Notice icon="person" title="Sign in to see this booking" action="Sign in" onPress={() => router.push('/sign-in')} />;
  if (!b) return <Foot><Bone height={40} style={{width: '60%'}} /><Bone height={130} /><Bone height={130} /></Foot>;
  const [label, tone] = statusOf(b);
  const colours = toneColors(tone, c);
  const statusKey = isExpired(b) ? 'expired' : b.status;
  const live = b.status === 'confirmed' || b.status === 'rescheduled';
  const pending = b.status === 'pending' && !isExpired(b);
  const minutesLeft = (slotTime(b.date, b.timeSlot) - Date.now()) / 60000;
  const phone = b.salonPhone || salon?.phone;
  const why = note(b);
  const params = {id: b.id};
  return (
    <Foot refresh={refresh} foot={pending ? <Button title={`Pay ${rupees(b.advanceAmount)}`} onPress={() => router.push({pathname: '/pay/[id]', params})} />
      : b.status === 'completed' ? <><Button title="Rate your visit" onPress={() => router.push({pathname: '/booking/rate', params: {id: b.id, salonId: b.salonId, name: b.salonName}})} /><Button kind="text" title="Book again" onPress={() => router.push({pathname: '/salon/[id]', params: {id: b.salonId}})} /></>
      : !live && b.status !== 'arrived' && b.status !== 'reschedule_requested' ? <Button title="Book again" onPress={() => router.push({pathname: '/salon/[id]', params: {id: b.salonId}})} /> : undefined}>
      <Stack.Screen options={{title: ''}} />
      <View style={{gap: 6}}>
        <T v="display" accessibilityRole="header">{b.salonName}</T>
        <Tag label={label} text={colours.text} back={colours.back} />
        <T style={{marginTop: 4}}>{day(b.date)}, {clock(b.timeSlot)}, {professional(b)}</T>
        {why ? <T tint={c.muted}>{why}</T> : null}
      </View>
      {pending && b.pendingUntil && <Hold b={b} />}
      {live && <CheckIn b={b} />}
      <Card style={{paddingVertical: 2}}>
        <Row icon="pin" title="See salon" onPress={() => router.push({pathname: '/salon/[id]', params: {id: b.salonId}})} />
        <Row icon="route" title="Directions" last={!phone} onPress={() => directions({...b, name: b.salonName, address: b.salonAddress})} />
        {phone ? <Row icon="phone" title="Call salon" last onPress={() => Linking.openURL(`tel:${phone}`)} /> : null}
      </Card>
      <T v="head" accessibilityRole="header">Services</T>
      <Card style={{gap: 12}}>
        {b.services.map(s => <Price key={s.id} label={s.name} amount={rupees(s.price)} />)}
        {b.originalTotal > b.finalTotal && <Price label={b.isMembership ? b.planName || 'Membership' : 'Offer'} amount={`-${rupees(b.originalTotal - b.finalTotal)}`} />}
        {b.appliedCoupon && <Price label={`Coupon ${b.appliedCoupon.code}`} amount={`-${rupees(b.appliedCoupon.discountAmount)}`} />}
        <Line gap={2} />
        {b.advanceAmount > 0 && <Price label={b.paymentStatus === 'paid' ? 'Paid online' : 'Pay online'} amount={rupees(b.advanceAmount)} />}
        {!['cancelled', 'rejected', 'expired', 'no_show'].includes(statusKey) && <Price label="At the salon" amount={rupees(b.remainingAmount)} />}
      </Card>
      {(live || pending) && <View style={{gap: 4}}>
        {live && minutesLeft > 15 && <Button kind="outline" title="Change time" onPress={() => router.push({pathname: '/booking/move', params})} />}
        {(pending || minutesLeft > 15) && <Button kind="danger" title="Cancel booking" onPress={() => router.push({pathname: '/booking/cancel', params})} />}
        {live && minutesLeft <= 15 && minutesLeft > 0 && <T v="small" style={{textAlign: 'center'}}>It is too close to your visit to change or cancel here. Please call the salon.</T>}
      </View>}
      <T v="small" selectable style={{textAlign: 'center'}}>Booking {b.id}</T>
    </Foot>
  );
}
