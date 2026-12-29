import {useMutation, useQuery} from '@tanstack/react-query';
import {router, useLocalSearchParams} from 'expo-router';
import {View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {get, message, put} from '@/lib/api';
import {clock, day, rupees} from '@/lib/format';
import {haptic} from '@/lib/haptics';
import {refreshBookings, useBooking} from '@/lib/queries';
import {Bone, Button, Problem, T} from '@/ui/kit';
import {useColors} from '@/ui/theme';

type Preview = {blocked: boolean; message?: string; refundAmount: number; refundPct: number; cancellationFee: number; policyLabel?: string};
export default function CancelSheet() {
  const {id} = useLocalSearchParams<{id: string}>();
  const c = useColors();
  const {bottom} = useSafeAreaInsets();
  const b = useBooking(id).data;
  const unpaid = b?.status === 'pending' || b?.isMembership;
  const p = useQuery({queryKey: ['refund', id], enabled: !!b && !unpaid, staleTime: 0, gcTime: 0, queryFn: () => get<Preview>(`/api/user/bookings/${id}/cancel-preview`)});
  const cancel = useMutation({
    mutationFn: () => put(`/api/user/bookings/${id}/cancel`),
    onSuccess: () => {haptic.success(); refreshBookings(); router.back();},
    onError: () => {haptic.error(); p.refetch();},
  });
  const waiting = !b || (!unpaid && p.isPending);
  const blocked = p.data?.blocked;
  return (
    <View style={{padding: 22, paddingTop: 32, paddingBottom: bottom + 18, gap: 16}}>
      <View style={{gap: 6}}><T v="title" accessibilityRole="header" style={{textAlign: 'center'}}>Cancel this booking?</T>
        {b && <T tint={c.muted} style={{textAlign: 'center'}}>{b.salonName}, {day(b.date)}, {clock(b.timeSlot)}</T>}</View>
      {waiting ? <Bone height={84} /> : <View style={{borderRadius: 18, borderCurve: 'continuous', borderWidth: 1, borderColor: c.line, backgroundColor: c.card, padding: 18, gap: 4}}>
        {unpaid ? <T v="head">Nothing has been paid online</T> : blocked ? <T>{p.data!.message}</T> : p.isError ? <Problem text={message(p.error)} /> : <>
          <T v="head">You will get back {rupees(p.data!.refundAmount)}</T>
          <T v="small">{p.data!.cancellationFee > 0 ? `${p.data!.refundPct}% refund. ${rupees(p.data!.cancellationFee)} is kept because your visit is soon.` : 'Full refund to the way you paid.'}</T></>}
      </View>}
      <Problem text={cancel.error && message(cancel.error)} />
      <View style={{gap: 4}}>
        <Button title="Keep booking" onPress={() => router.back()} />
        <Button kind="danger" title="Cancel booking" busy={cancel.isPending} disabled={waiting || blocked || p.isError} onPress={() => cancel.mutate()} />
      </View>
    </View>
  );
}
