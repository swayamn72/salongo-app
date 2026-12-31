import {FlashList} from '@shopify/flash-list';
import {router} from 'expo-router';
import {useState} from 'react';
import {View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {clock, day, slotTime} from '@/lib/format';
import {haptic} from '@/lib/haptics';
import {useBookings, useCovers, useSignedIn} from '@/lib/queries';
import {isExpired, isUpcoming, statusOf, toneColors} from '@/lib/status';
import type {Booking} from '@/lib/types';
import {Page} from '@/ui/Glass';
import {Icon} from '@/ui/Icon';
import {Bone, Button, Failed, Notice, Photo, Section, T, Tap, usePull} from '@/ui/kit';
import {BookAgain, visited} from '@/ui/salons';
import {edge, font, useColors} from '@/ui/theme';
import {Visit} from '@/ui/Visit';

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

/** The next visit, with what is needed on the day. */
function Next({b, image}: {b: Booking; image?: string}) {
  const c = useColors();
  const params = {id: b.id};
  const [label] = statusOf(b);
  const pay = b.status === 'pending';
  const movable = (b.status === 'confirmed' || b.status === 'rescheduled') && slotTime(b.date, b.timeSlot) - Date.now() > 15 * 60000;
  const fact = (icon: 'calendar' | 'clock' | 'scissors', value: string, grow = 1) => <View style={{flex: grow, flexDirection: 'row', alignItems: 'center', gap: 7}}><Icon name={icon} size={18} tint={c.deepMuted} /><T tint={c.onDeep} numberOfLines={1} style={{flex: 1, fontSize: 15}}>{value}</T></View>;
  const open = () => router.push({pathname: '/booking/[id]', params});
  return (
    <View style={{borderRadius: 28, borderCurve: 'continuous', backgroundColor: c.deep, padding: 14, gap: 14}}>
      <Tap accessibilityLabel={`${b.salonName}, ${day(b.date)} ${clock(b.timeSlot)}, ${label}`} onPress={open} style={{flexDirection: 'row', gap: 14, alignItems: 'center'}}>
        <Photo uri={image} style={{width: 104, height: 126, borderRadius: 18}} />
        <View style={{flex: 1, gap: 9}}>
          <View><T v="small" tint={c.deepMuted} style={{fontFamily: font.semi}}>{label}</T><T tint={c.onDeep} numberOfLines={2} style={{fontFamily: font.bold, fontSize: 23, lineHeight: 28}}>{b.salonName}</T></View>
          <View style={{height: 1, backgroundColor: c.deepLine}} />
          <View style={{flexDirection: 'row', gap: 8}}>{fact('calendar', day(b.date), 1.15)}{fact('clock', clock(b.timeSlot))}</View>
          {fact('scissors', b.services.map(s => s.name).join(', '), 0)}
        </View>
      </Tap>
      <View style={{flexDirection: 'row', gap: 10}}>
        {movable && <Tap accessibilityLabel="Change time" onPress={() => router.push({pathname: '/booking/move', params})} style={{flex: 1, minHeight: 48, borderRadius: 24, borderWidth: 1, borderColor: c.deepMuted, alignItems: 'center', justifyContent: 'center'}}><T tint={c.onDeep} style={{fontFamily: font.semi}}>Change time</T></Tap>}
        <Tap accessibilityLabel={pay ? 'Pay now' : 'View details'} onPress={() => (pay ? router.push({pathname: '/pay/[id]', params}) : open())} style={{flex: 1, minHeight: 48, borderRadius: 24, backgroundColor: c.onDeep, alignItems: 'center', justifyContent: 'center'}}><T tint="#2A1640" style={{fontFamily: font.semi}}>{pay ? 'Pay now' : 'View details'}</T></Tap>
      </View>
    </View>
  );
}

const tabs = ['Upcoming', 'Past', 'Cancelled'] as const;
const kindOf = (b: Booking) => (isUpcoming(b) ? 'Upcoming' : b.status === 'cancelled' || b.status === 'rejected' ? 'Cancelled' : 'Past');
export default function Bookings() {
  const c = useColors();
  const {top} = useSafeAreaInsets();
  const signed = useSignedIn();
  const [tab, setTab] = useState<(typeof tabs)[number]>('Upcoming');
  const q = useBookings();
  const refresh = usePull(q.refetch);
  const all = q.data ?? [];
  const way = tab === 'Upcoming' ? 1 : -1;
  const shown = all.filter(b => kindOf(b) === tab).sort((a, b) => way * (slotTime(a.date, a.timeSlot) - slotTime(b.date, b.timeSlot)));
  const covers = useCovers([...new Set(shown.slice(0, 20).map(b => b.salonId))]);
  const again = visited(all);
  return (
    <Page style={{paddingTop: top}}>
      <FlashList data={signed ? shown : []} keyExtractor={b => b.id} refreshControl={signed ? refresh : undefined} contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{paddingHorizontal: edge, paddingBottom: 120}}
        extraData={[...covers.values()].join()}
        ListHeaderComponent={<View style={{gap: 16, paddingTop: 12, paddingBottom: 16}}>
          <T v="display" accessibilityRole="header">Bookings</T>
          {signed && <View accessibilityRole="tablist" style={{flexDirection: 'row', borderRadius: 26, padding: 4, backgroundColor: c.tint}}>
            {tabs.map(label => {
              const on = tab === label;
              return <Tap key={label} accessibilityRole="tab" accessibilityLabel={label} accessibilityState={{selected: on}} onPress={() => {haptic.select(); setTab(label);}} style={{flex: 1, minHeight: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.accent : 'transparent'}}>
                <T tint={on ? c.onAccent : c.text} maxFontSizeMultiplier={1.2} style={{fontFamily: font.semi, fontSize: 15}}>{label}</T></Tap>;
            })}
          </View>}
        </View>}
        renderItem={({item, index}) => <View style={{paddingBottom: 14}}>{tab === 'Upcoming' && index === 0 ? <Next b={item} image={covers.get(item.salonId)} /> : <BookingCard b={item} image={covers.get(item.salonId)} />}</View>}
        ListFooterComponent={signed && tab === 'Upcoming' && again.length ? <View style={{gap: 12, paddingTop: 14}}><View style={{marginHorizontal: -edge}}><Section title="Book again" /></View><BookAgain visits={again} /></View> : null}
        ListEmptyComponent={!signed ? <Notice icon="calendar" title="Your bookings live here" text="Sign in to see them, or to make your first one." action="Sign in" onPress={() => router.push('/sign-in')} />
          : q.isPending ? <View style={{gap: 14}}><Bone height={124} /><Bone height={124} /></View> : q.isError ? <Failed error={q.error} retry={q.refetch} />
          : tab === 'Past' ? <Notice icon="clock" title="No past visits" /> : tab === 'Cancelled' ? <Notice icon="check" title="Nothing cancelled" /> : <Notice icon="calendar" title="Nothing booked yet" text="Find a salon you like and pick a time." action="Find a salon" onPress={() => router.navigate('/')} />} />
      <Visit />
    </Page>
  );
}
