import {router} from 'expo-router';
import {Platform, View} from 'react-native';
import Animated, {FadeInDown, FadeOutDown} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {clock, day, slotTime} from '@/lib/format';
import {haptic} from '@/lib/haptics';
import {useNow} from '@/lib/now';
import {hidden, hide} from '@/lib/prefs';
import {useBookings, useCovers} from '@/lib/queries';
import {isUpcoming, professional} from '@/lib/status';
import type {Booking} from '@/lib/types';
import {Float} from './Glass';
import {Icon} from './Icon';
import {Photo, T, Tap} from './kit';
import {move} from './motion';
import {edge, font, useColors} from './theme';

/** Crossing a booking off hides it until its time or status changes. */
const keyOf = (b: Booking) => [b.id, b.status, b.date, b.timeSlot].join(' ');

function headline(b: Booking, now: number) {
  if (b.status === 'pending') {
    const left = b.pendingUntil ? Math.ceil((new Date(b.pendingUntil).getTime() - now) / 60000) : 0;
    return left > 0 ? `Pay within ${left} min` : 'Payment pending';
  }
  if (b.status === 'arrived') return 'You are checked in';
  if (b.status === 'reschedule_requested') return 'Waiting for the salon';
  const left = Math.ceil((slotTime(b.date, b.timeSlot) - now) / 60000);
  if (left <= 0) return `Started at ${clock(b.timeSlot)}`;
  return left <= 60 ? `Starts in ${left} min` : `${day(b.date)}, ${clock(b.timeSlot)}`;
}

/** The current booking, floating above the tab bar until it is over or crossed off. */
export function Visit() {
  const c = useColors();
  const {bottom} = useSafeAreaInsets();
  const now = useNow(20000);
  const gone = hidden.useValue();
  const b = useBookings().data?.filter(x => isUpcoming(x) && !gone.includes(keyOf(x))).sort((x, y) => slotTime(x.date, x.timeSlot) - slotTime(y.date, y.timeSlot))[0];
  const image = useCovers(b ? [b.salonId] : []).get(b?.salonId ?? '');
  if (!b) return null;
  const pay = b.status === 'pending';
  const first = headline(b, now);
  const who = `${b.salonName}, ${professional(b)}`;
  // On iPhone the page runs under the tab bar, and the tab's own inset includes that bar. Elsewhere the page already ends above it.
  return (
    <Animated.View key={b.id} entering={move(FadeInDown.duration(350))} exiting={move(FadeOutDown.duration(200))} style={{position: 'absolute', left: edge - 4, right: edge - 4, bottom: (Platform.OS === 'ios' ? bottom : 0) + 10}}>
      <Float>
        <View style={{flexDirection: 'row', alignItems: 'center', paddingRight: 6}}>
          <Tap accessibilityLabel={`${pay ? 'Finish paying' : 'Your booking'}, ${who}, ${first}`} onPress={() => router.push({pathname: pay ? '/pay/[id]' : '/booking/[id]', params: {id: b.id}})}
            style={{flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 9}}>
            <Photo uri={image} style={{width: 54, height: 54, borderRadius: 23}} />
            <View style={{flex: 1}}>
              <T numberOfLines={1} maxFontSizeMultiplier={1.2} style={{fontFamily: font.bold, fontSize: 17}}>{first}</T>
              <T v="small" numberOfLines={1} maxFontSizeMultiplier={1.2}>{who}</T>
            </View>
          </Tap>
          <Tap accessibilityLabel="Hide this booking" onPress={() => {haptic.tap(); hide(keyOf(b));}} style={{width: 46, height: 46, alignItems: 'center', justifyContent: 'center'}}><Icon name="close" size={20} tint={c.muted} /></Tap>
        </View>
      </Float>
    </Animated.View>
  );
}
