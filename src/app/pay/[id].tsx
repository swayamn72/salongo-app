import {useMutation, useQuery} from '@tanstack/react-query';
import {router, Stack, useLocalSearchParams} from 'expo-router';
import {useState} from 'react';
import {ActivityIndicator, Platform, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {ApiError, message, post, server, TEST_BUILD} from '@/lib/api';
import {haptic} from '@/lib/haptics';
import {refreshBookings, useMe} from '@/lib/queries';
import {Checkout} from '@/ui/Checkout';
import type {Order, Outcome, Paid} from '@/ui/Checkout.shared';
import {Button, Notice, T, Tap} from '@/ui/kit';
import {useColors} from '@/ui/theme';

const RAZORPAY = 'https://checkout.razorpay.com/v1/checkout.js';
/** The sample server's key. It has its own pretend payment page; every other server uses Razorpay. */
const PRETEND = 'rzp_test_local';

export default function Pay() {
  const {id} = useLocalSearchParams<{id: string}>();
  const c = useColors();
  const {bottom} = useSafeAreaInsets();
  const me = useMe();
  const [stopped, setStopped] = useState<string | null>(null);
  const [paid, setPaid] = useState<Paid | null>(null);
  const order = useQuery({queryKey: ['order', id], gcTime: 0, staleTime: Infinity, retry: 1, queryFn: () => post<{data: Order & {booking: {salonName: string}}}>(`/api/user/payments/${id}/create-order`).then(r => r.data)});
  const verify = useMutation({
    mutationFn: (p: Paid) => post(`/api/user/payments/${id}/verify`, {razorpayOrderId: p.razorpay_order_id, razorpayPaymentId: p.razorpay_payment_id, razorpaySignature: p.razorpay_signature}),
    // The money has already moved, so a dropped connection is worth several tries.
    retry: (n, e) => n < 4 && !(e instanceof ApiError && e.status >= 400 && e.status < 500), retryDelay: n => 1000 * 2 ** n,
    onSuccess: () => {haptic.success(); refreshBookings(); router.replace({pathname: '/booking/done', params: {id}});},
    onError: () => {haptic.error(); refreshBookings();},
  });
  const leave = () => {refreshBookings(); router.replace({pathname: '/booking/[id]', params: {id}});};
  const outcome = (o: Outcome) => {
    if (paid) return;
    if (o.type === 'paid') {setPaid(o.data); verify.mutate(o.data);}
    else if (o.type === 'closed') setStopped('You closed the payment page before paying.');
    else if (o.type === 'failed') setStopped(o.reason || 'The payment did not go through.');
    else setStopped('The payment page could not open. Check your connection and try again.');
  };
  const again = () => {setStopped(null); order.refetch();};
  const refused = verify.error instanceof ApiError && verify.error.status === 409;
  return (
    <View style={{flex: 1}}>
      <Stack.Screen options={{title: 'Payment', headerLeft: () => (paid && !verify.isError ? null : <Tap hitSlop={10} accessibilityLabel="Close" onPress={leave} style={{paddingHorizontal: 8}}><T tint={c.accent}>Close</T></Tap>)}} />
      {verify.isError ? <Notice icon="info" title={refused ? 'This time could not be held' : 'We are checking your payment'}
        text={refused ? message(verify.error) : 'Your money is safe. If it was taken, the booking confirms by itself within a few minutes, or it is refunded.'} action={refused ? 'See booking' : 'Check again'} onPress={refused ? leave : () => verify.mutate(paid!)} />
        : paid ? <View style={{flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16}}><ActivityIndicator size="large" color={c.accent} /><T v="title">Confirming your booking</T><T tint={c.muted}>Please keep the app open.</T></View>
        : stopped ? <View><Notice icon="card" title="Not paid yet" text={`${stopped} Your time is held for a few more minutes.`} action="Try again" onPress={again} /><Button kind="text" title="Pay later" onPress={leave} /></View>
        : order.isError ? <Notice icon="info" title="Payment cannot start" text={message(order.error)} action="See booking" onPress={leave} />
        : !order.data || order.isFetching || me.isPending ? <View style={{flex: 1, alignItems: 'center', justifyContent: 'center'}}><ActivityIndicator size="large" color={c.accent} /></View>
        // Android draws its buttons over the page, which would hide the last line of Razorpay's.
        : <View style={{flex: 1, paddingBottom: Platform.OS === 'android' ? bottom : 0}}>
            <Checkout order={order.data} salon={order.data.booking.salonName} colour={c.accent} background={c.bg} onOutcome={outcome} script={TEST_BUILD && order.data.keyId === PRETEND ? `${server.get()}/test/checkout.js` : RAZORPAY}
              person={{name: me.data?.name ?? '', email: me.data?.email ?? '', phone: me.data?.phone ?? ''}} />
          </View>}
    </View>
  );
}
