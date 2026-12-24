import {FlashList} from '@shopify/flash-list';
import {useQueries} from '@tanstack/react-query';
import {router} from 'expo-router';
import {useState} from 'react';
import {View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {get} from '@/lib/api';
import {clock, cover, day, slotTime} from '@/lib/format';
import {haptic} from '@/lib/haptics';
import {useBookings, useSignedIn} from '@/lib/queries';
import {isExpired, isUpcoming, statusOf, toneColors} from '@/lib/status';
import type {Booking, Salon} from '@/lib/types';
import {Icon} from '@/ui/Icon';
import {Bone, Button, Failed, Notice, Photo, T, Tap, usePull} from '@/ui/kit';
import {edge, font, useColors} from '@/ui/theme';

function BookingCard({b, image}: {b: Booking; image?: string}) {
  const c = useColors();
  const [label, tone] = statusOf(b);
  const open = () => router.push({pathname: '/booking/[id]', params: {id: b.id}});
  return (
    <Tap accessibilityLabel={`${b.salonName}, ${day(b.date)} ${clock(b.timeSlot)}, ${label}`} onPress={open}
      style={{flexDirection: 'row', gap: 14, padding: 10, borderRadius: 20, borderCurve: 'continuous', borderWidth: 1, borderColor: c.line, backgroundColor: c.card, alignItems: 'center'}}>
      <Photo uri={image} style={{width: 104, height: 104, borderRadius: 14}} />
      <View style={{flex: 1, gap: 3}}>
        <T v="name" numberOfLines={1}>{b.salonName}</T><T tint={c.muted}>{day(b.date)}, {clock(b.timeSlot)}</T>
        <T tint={toneColors(tone, c).text} style={{fontFamily: font.semi}}>{label}</T>
        {b.status === 'pending' && !isExpired(b) && <Button small title="Pay now" style={{alignSelf: 'flex-start', marginTop: 4}} onPress={() => router.push({pathname: '/pay/[id]', params: {id: b.id}})} />}
      </View>
      <Icon name="right" size={18} tint={c.faint} />
    </Tap>
  );
}

export default function Bookings() {
  const c = useColors();
  const {top} = useSafeAreaInsets();
  const signed = useSignedIn();
  const [past, setPast] = useState(false);
  const q = useBookings();
  const refresh = usePull(q.refetch);
  const all = q.data ?? [];
  const shown = past ? all.filter(b => !isUpcoming(b)).sort((a, b) => slotTime(b.date, b.timeSlot) - slotTime(a.date, a.timeSlot))
    : all.filter(isUpcoming).sort((a, b) => slotTime(a.date, a.timeSlot) - slotTime(b.date, b.timeSlot));
  const salonIds = [...new Set(shown.slice(0, 20).map(b => b.salonId))];
  const covers = useQueries({queries: salonIds.map(id => ({queryKey: ['cover', id], staleTime: 3600000, retry: false, queryFn: () => get<Salon>(`/api/user/salons/${id}`).then(s => cover(s) ?? '')}))});
  return (
    <View style={{flex: 1, paddingTop: top, backgroundColor: c.bg}}>
      <FlashList data={signed ? shown : []} keyExtractor={b => b.id} refreshControl={signed ? refresh : undefined} contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{paddingHorizontal: edge, paddingBottom: 110}}
        extraData={covers.map(x => x.data).join()}
        ListHeaderComponent={<View style={{gap: 16, paddingTop: 12, paddingBottom: 16}}>
          <T v="display" accessibilityRole="header">Bookings</T>
          {signed && <View accessibilityRole="tablist" style={{flexDirection: 'row', borderRadius: 16, borderCurve: 'continuous', borderWidth: 1, borderColor: c.line, backgroundColor: c.card}}>
            {['Upcoming', 'Past'].map((label, i) => {
              const on = past === !!i;
              return <Tap key={label} accessibilityRole="tab" accessibilityLabel={label} accessibilityState={{selected: on}} onPress={() => {haptic.select(); setPast(!!i);}} style={{flex: 1, minHeight: 48, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.rose : 'transparent'}}>
                <T tint={on ? c.onRose : c.text} style={{fontFamily: font.semi}}>{label}</T></Tap>;
            })}
          </View>}
        </View>}
        renderItem={({item}) => <View style={{paddingBottom: 14}}><BookingCard b={item} image={covers[salonIds.indexOf(item.salonId)]?.data} /></View>}
        ListEmptyComponent={!signed ? <Notice icon="calendar" title="Your bookings live here" text="Sign in to see them, or to make your first one." action="Sign in" onPress={() => router.push('/sign-in')} />
          : q.isPending ? <View style={{gap: 14}}><Bone height={124} /><Bone height={124} /></View> : q.isError ? <Failed error={q.error} retry={q.refetch} />
          : past ? <Notice icon="clock" title="No past visits" /> : <Notice icon="calendar" title="Nothing booked yet" text="Find a salon you like and pick a time." action="Find a salon" onPress={() => router.navigate('/')} />} />
    </View>
  );
}
