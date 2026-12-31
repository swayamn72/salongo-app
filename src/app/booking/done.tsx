import * as Calendar from 'expo-calendar/legacy';
import {router, useLocalSearchParams} from 'expo-router';
import {useEffect} from 'react';
import {Platform, ScrollView, useWindowDimensions, View} from 'react-native';
import {cover, slotTime} from '@/lib/format';
import {useBooking, useSalon} from '@/lib/queries';
import type {Booking} from '@/lib/types';
import {expand} from '@/lib/visit';
import {directions} from '@/app/salon/[id]';
import {Icon} from '@/ui/Icon';
import {Button, Photo, T} from '@/ui/kit';
import {edge, useColors} from '@/ui/theme';
import {Visit} from '@/ui/Visit';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

const remember = (b: Booking) => {
  const start = slotTime(b.date, b.timeSlot);
  Calendar.createEventInCalendarAsync({title: `${b.salonName} (SalonGo)`, startDate: new Date(start), endDate: new Date(start + Math.max(15, (b.lockDurationMin ?? 75) - 15) * 60000), location: b.salonAddress || b.salonCity, notes: b.services.map(s => s.name).join(', ')}).catch(() => {});
};

export default function Done() {
  const {id} = useLocalSearchParams<{id: string}>();
  const c = useColors();
  const {top} = useSafeAreaInsets();
  const {height} = useWindowDimensions();
  const b = useBooking(id).data;
  const salon = useSalon(b?.salonId ?? '').data;
  useEffect(expand, []);
  // The upper half says it worked. The sheet below holds the appointment, and shows the salon's photo once it is made smaller.
  return (
    <View style={{flex: 1}}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{paddingTop: top + 12, paddingHorizontal: edge, paddingBottom: height * 0.1 + 60, gap: 24}}>
        <View style={{minHeight: height * 0.53 - top - 36, justifyContent: 'center', gap: 16}}>
          <View style={{alignItems: 'center', gap: 14}}>
            <View style={{width: 84, height: 84, borderRadius: 42, backgroundColor: c.tint, alignItems: 'center', justifyContent: 'center'}}><Icon name="check" size={44} tint={c.accent} weight={2} /></View>
            <T v="display" accessibilityRole="header">You are booked</T>
          </View>
          <View style={{flexDirection: 'row', gap: 10}}>
            {Platform.OS !== 'web' && <Button kind="outline" small icon="calendar" title="Add to calendar" disabled={!b} style={{flex: 1}} onPress={() => b && remember(b)} />}
            <Button kind="outline" small icon="route" title="Directions" disabled={!b} style={{flex: 1}} onPress={() => b && directions({...b, name: b.salonName, address: b.salonAddress})} />
          </View>
          <Button title="Done" onPress={() => router.dismissTo('/')} />
        </View>
        <Photo uri={salon && cover(salon)} style={{height: height * 0.3, borderRadius: 28}} />
      </ScrollView>
      <Visit id={id} />
    </View>
  );
}
