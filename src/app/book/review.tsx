import {useMutation, useQuery} from '@tanstack/react-query';
import {router} from 'expo-router';
import {useState} from 'react';
import {View} from 'react-native';
import {ApiError, message, post} from '@/lib/api';
import {coupon} from '@/lib/coupon';
import {draft, duration, ids, total} from '@/lib/draft';
import {clock, clockAt, day, minutes, rupees, slotTime} from '@/lib/format';
import {haptic} from '@/lib/haptics';
import {client, refreshBookings} from '@/lib/queries';
import {Foot} from '@/ui/Foot';
import {Icon} from '@/ui/Icon';
import {Bone, Button, Card, Line, Notice, Photo, Price, Problem, T, Tap} from '@/ui/kit';
import {font, useColors} from '@/ui/theme';

type Plan = {eligible: boolean; reason?: string | null; membershipPurchaseId?: string; planName?: string; originalTotal?: number; finalTotal?: number; items?: {id: string; covered: boolean; price: number}[]};
type Totals = {originalTotal: number; finalTotal: number};

export default function Review() {
  const c = useColors();
  const d = draft.useValue();
  const code = coupon.useValue();
  // One key per visit to this page, so a lost answer and a second tap still make one booking.
  const [key] = useState(() => `app-${Date.now()}-${Math.random().toString(36).slice(2)}`);
  const ready = !!d?.time && d.items.length > 0;
  const body = d && {salonId: d.salonId, ...ids(d)};
  const plan = useQuery({queryKey: ['plan', body, d?.date], enabled: ready, staleTime: 0, queryFn: () => post<{data: Plan}>('/api/user/memberships/booking-preview', {...body, date: d!.date}).then(r => r.data)});
  const price = useQuery({queryKey: ['price', body], enabled: ready, staleTime: 0, queryFn: () => post<{data: Totals}>('/api/user/bookings/pricing-preview', body!).then(r => r.data)});
  const book = useMutation({
    mutationFn: () => post<{data: {bookingId: string}}>('/api/user/bookings', {
      ...body, date: d!.date, timeSlot: d!.time, professionalChoice: d!.chair === 'any' ? 'any' : 'specific', ...(d!.chair !== 'any' && {chairNumber: d!.chair}),
      ...(plan.data?.eligible ? {membershipPurchaseId: plan.data.membershipPurchaseId, idempotencyKey: key} : off ? {couponCode: code!.code} : {}),
    }),
    onSuccess: ({data}) => {
      const member = plan.data?.eligible;
      refreshBookings();
      router.dismissTo('/bookings');
      router.push(member ? {pathname: '/booking/done', params: {id: data.bookingId}} : {pathname: '/pay/[id]', params: {id: data.bookingId}});
      draft.set(null);
      coupon.set(null);
    },
    onError: e => {
      haptic.error();
      if (e instanceof ApiError && e.status === 409) client.invalidateQueries({queryKey: ['slots']});
    },
  });
  if (!ready) return book.isPending || book.isSuccess ? null : <Notice icon="calendar" title="Pick a time first" action="Find a salon" onPress={() => router.dismissTo('/')} />;

  const member = plan.data?.eligible;
  const sum = member ? plan.data!.finalTotal! : price.data?.finalTotal ?? total(d.items);
  const off = !member && code && code.salonId === d.salonId && code.total === sum ? code.amount : 0;
  const payable = Math.max(0, sum - off);
  const now = member ? 0 : Math.round(payable * 0.3);
  const original = member ? plan.data!.originalTotal! : price.data?.originalTotal ?? sum;
  const freeUntil = slotTime(d.date!, d.time!) - 120 * 60000;
  const waiting = plan.isPending || price.isPending;
  const failed = plan.error ?? price.error;
  return (
    <Foot foot={<>
      <Problem text={book.error ? message(book.error) : failed ? message(failed) : null} />
      {book.error instanceof ApiError && book.error.status === 409 && <Button kind="outline" title="Choose another time" onPress={() => router.back()} />}
      {failed ? <Button title="Try again" onPress={() => {plan.refetch(); price.refetch();}} />
        : <Button title={member ? 'Confirm booking' : `Pay ${rupees(now)}`} busy={book.isPending || waiting} onPress={() => book.mutate()} />}
    </>}>
      <Card style={{flexDirection: 'row', gap: 14, alignItems: 'center'}}>
        <Photo uri={d.image} style={{width: 92, height: 92, borderRadius: 14}} />
        <View style={{flex: 1, gap: 2}}><T v="name">{d.salonName}</T><T tint={c.muted}>{day(d.date!)}, {clock(d.time)}</T>
          <T tint={c.muted}>{d.chairName ? `with ${d.chairName}` : 'Any stylist'}, {minutes(duration(d.items))}</T></View>
      </Card>
      <Card style={{gap: 12}}>
        {d.items.map(i => <Price key={i.id} label={i.name} amount={rupees(i.was)} />)}
        {original > sum && <Price label={member ? plan.data!.planName || 'Membership' : 'Offer'} amount={`-${rupees(original - sum)}`} />}
        {off > 0 && <Price label={`Coupon ${code!.code}`} amount={`-${rupees(off)}`} />}
        <Line gap={2} />
        <Price strong label="Total" amount={rupees(payable)} />
      </Card>
      {!member && !waiting && <Tap accessibilityLabel={off ? 'Remove coupon' : 'Add a coupon'} onPress={() => (off ? coupon.set(null) : router.push('/book/coupon'))}
        style={{minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, borderRadius: 18, borderCurve: 'continuous', borderWidth: 1, borderColor: c.line, backgroundColor: c.card}}>
        <Icon name="ticket" size={24} /><T style={{flex: 1}}>{off ? `${code!.code} applied` : 'Add a coupon'}</T>{off ? <T tint={c.accent} style={{fontFamily: font.semi}}>Remove</T> : <Icon name="right" size={18} tint={c.faint} />}</Tap>}
      {waiting ? <Bone height={110} /> : <View style={{backgroundColor: c.tint, borderRadius: 20, borderCurve: 'continuous', padding: 16, gap: 12}}>
        {!member && <><View style={{flexDirection: 'row', justifyContent: 'space-between'}}><T v="head" tint={c.accent}>Pay now</T><T v="head" tint={c.accent}>{rupees(now)}</T></View><Line /></>}
        <Price label="Pay at the salon" amount={rupees(payable - now)} />
      </View>}
      {member && <T v="small" style={{textAlign: 'center'}}>Your membership covers this, so there is nothing to pay online.</T>}
      <View style={{flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, paddingVertical: 4}}>
        <Icon name="info" size={18} tint={c.muted} />
        <T v="small" style={{flexShrink: 1}}>{freeUntil - Date.now() > 15 * 60000 ? `Free cancellation until ${day(d.date!).replace('To', 'to')}, ${clockAt(freeUntil)}` : 'Free cancellation for 15 minutes after booking'}</T>
      </View>
    </Foot>
  );
}
