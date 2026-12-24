import {useMutation} from '@tanstack/react-query';
import {router, useLocalSearchParams} from 'expo-router';
import {useState} from 'react';
import {message, post} from '@/lib/api';
import {clock, day, istDay, slotTime} from '@/lib/format';
import {haptic} from '@/lib/haptics';
import {client, refreshBookings, useBooking} from '@/lib/queries';
import {Foot} from '@/ui/Foot';
import {Bone, Button, Problem, T} from '@/ui/kit';
import {TimePicker, type Pick} from '@/ui/TimePicker';

export default function Move() {
  const {id} = useLocalSearchParams<{id: string}>();
  const b = useBooking(id).data;
  const [picked, setPicked] = useState<Pick | null>(null);
  const move = useMutation({
    mutationFn: () => post(`/api/user/bookings/${id}/reschedule`, {newDate: picked!.date, newTime: picked!.time, newChairNumber: picked!.chair}),
    onSuccess: () => {haptic.success(); refreshBookings(); router.back();},
    onError: () => {haptic.error(); client.invalidateQueries({queryKey: ['slots']});},
  });
  if (!b) return <Foot><Bone height={80} /><Bone height={200} /></Foot>;
  const value = picked ?? {date: b.date < istDay() ? istDay() : b.date, chair: b.chairNumber ? String(b.chairNumber) : 'any', chairName: b.barberName ?? undefined};
  const asks = b.isEdgeSlot || slotTime(b.date, b.timeSlot) - Date.now() < 120 * 60000;
  return (
    <Foot flush foot={<>
      <T v="small" style={{textAlign: 'center'}}>{asks ? 'Your visit is soon, so the salon has to agree to the new time.' : `Now ${day(b.date)}, ${clock(b.timeSlot)}. You will not be charged again.`}</T>
      <Problem text={move.error && message(move.error)} />
      <Button title={asks ? 'Ask the salon' : 'Change time'} disabled={!picked?.time} busy={move.isPending} onPress={() => move.mutate()} />
    </>}>
      <TimePicker salonId={b.salonId} bookingId={b.id} minutes={Math.max(15, (b.lockDurationMin ?? 75) - 15)} value={value} onChange={v => {setPicked(v); move.reset();}} />
    </Foot>
  );
}
