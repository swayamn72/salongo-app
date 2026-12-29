import * as Calendar from 'expo-calendar/legacy';
import {router, useLocalSearchParams} from 'expo-router';
import {Platform, View} from 'react-native';
import {clock, cover, day, rupees, slotTime} from '@/lib/format';
import {useBooking, useSalon} from '@/lib/queries';
import {professional} from '@/lib/status';
import type {Booking} from '@/lib/types';
import {directions} from '@/app/salon/[id]';
import {Foot} from '@/ui/Foot';
import {Icon} from '@/ui/Icon';
import {Bone, Button, Card, Line, Photo, T} from '@/ui/kit';
import {font, useColors} from '@/ui/theme';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

const remember = (b: Booking) => {
  const start = slotTime(b.date, b.timeSlot);
  Calendar.createEventInCalendarAsync({title: `${b.salonName} (SalonGo)`, startDate: new Date(start), endDate: new Date(start + Math.max(15, (b.lockDurationMin ?? 75) - 15) * 60000), location: b.salonAddress || b.salonCity, notes: b.services.map(s => s.name).join(', ')}).catch(() => {});
};

export default function Done() {
  const {id} = useLocalSearchParams<{id: string}>();
  const c = useColors();
  const {top} = useSafeAreaInsets();
  const b = useBooking(id).data;
  const salon = useSalon(b?.salonId ?? '').data;
  return (
    <Foot foot={<>
      <Button title="View booking" onPress={() => router.replace({pathname: '/booking/[id]', params: {id}})} />
      <Button kind="text" title="Done" onPress={() => router.dismissTo('/bookings')} />
    </>}>
      <View style={{alignItems: 'center', gap: 16, paddingTop: Platform.OS === 'ios' ? 20 : top + 20}}>
        <View style={{width: 92, height: 92, borderRadius: 46, backgroundColor: c.tint, alignItems: 'center', justifyContent: 'center'}}><Icon name="check" size={48} tint={c.accent} weight={2} /></View>
        <T v="display" accessibilityRole="header">You are booked</T>
      </View>
      {!b ? <Bone height={320} /> : <Card style={{padding: 0, overflow: 'hidden'}}>
        <Photo uri={salon && cover(salon)} style={{height: 180}} />
        <View style={{padding: 18, gap: 4, alignItems: 'center'}}>
          <T v="title" style={{textAlign: 'center'}}>{b.salonName}</T><T>{day(b.date)}, {clock(b.timeSlot)}</T><T tint={c.muted}>{professional(b)}</T>
          <View style={{alignSelf: 'stretch'}}><Line gap={12} /></View>
          {b.advanceAmount > 0 ? <T style={{textAlign: 'center'}}>Paid <T style={{fontFamily: font.bold}}>{rupees(b.advanceAmount)}</T>, <T style={{fontFamily: font.bold}}>{rupees(b.remainingAmount)}</T> at the salon</T> : <T>Pay {rupees(b.remainingAmount)} at the salon</T>}
        </View>
      </Card>}
      {b && <View style={{flexDirection: 'row', gap: 10}}>
        {Platform.OS !== 'web' && <Button kind="outline" small icon="calendar" title="Add to calendar" style={{flex: 1}} onPress={() => remember(b)} />}
        <Button kind="outline" small icon="route" title="Directions" style={{flex: 1}} onPress={() => directions({...b, name: b.salonName, address: b.salonAddress})} />
      </View>}
    </Foot>
  );
}
