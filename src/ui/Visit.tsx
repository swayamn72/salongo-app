import {router, useIsFocused} from 'expo-router';
import {useEffect, useState} from 'react';
import {BackHandler, Platform, StyleSheet, useWindowDimensions, View} from 'react-native';
import {GestureDetector, usePanGesture} from 'react-native-gesture-handler';
import Animated, {Easing, useAnimatedStyle, useSharedValue, withTiming} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {scheduleOnRN} from 'react-native-worklets';
import {clock, day, rupees, slotTime} from '@/lib/format';
import {haptic} from '@/lib/haptics';
import {useBooking, useBookings, useCovers} from '@/lib/queries';
import {isUpcoming, professional} from '@/lib/status';
import type {Booking} from '@/lib/types';
import {brief, expand, full, minimise, useCode} from '@/lib/visit';
import {CheckIn, Hold} from './CheckIn';
import {Icon} from './Icon';
import {Button, Photo, T, Tap} from './kit';
import {edge, font, useColors} from './theme';

const glide = {duration: 320, easing: Easing.out(Easing.cubic)};
const settle = (up: boolean) => {
  if (up === full.get()) return;
  haptic.tap();
  if (up) expand(); else minimise();
};
// Letting go after a drag can also count as a tap, which would undo it.
let dropped = 0;
const drop = (up: boolean) => {dropped = Date.now(); settle(up);};
const tap = () => {if (Date.now() - dropped > 300) settle(!full.get());};
const hasCode = (b: Booking) => b.status === 'confirmed' || b.status === 'rescheduled';

/** The one thing worth seeing while the sheet is a strip. */
function Glance({b, watching}: {b: Booking; watching: boolean}) {
  const c = useColors();
  const {code, left, ended} = useCode(b, watching && hasCode(b));
  const label = b.status === 'pending' ? 'Pay now' : b.status === 'arrived' ? 'Checked in' : !hasCode(b) ? 'Waiting' : code ?? (ended ? 'OTP ended' : left ? brief(left) : 'OTP');
  return (
    <View style={{flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 18, backgroundColor: c.deep, paddingHorizontal: 12, minHeight: 36}}>
      {hasCode(b) && !code && !ended && <Icon name="lock" size={15} tint={c.deepMuted} />}
      <T tint={c.onDeep} maxFontSizeMultiplier={1.1} style={{fontFamily: font.bold, fontSize: 15, fontVariant: ['tabular-nums'], letterSpacing: code ? 2 : 0}}>{label}</T>
    </View>
  );
}

const Money = ({label, amount}: {label: string; amount: number}) => {
  const c = useColors();
  return (
    <View accessible style={{flex: 1, borderRadius: 18, borderCurve: 'continuous', backgroundColor: c.tint, paddingHorizontal: 14, paddingVertical: 8}}>
      <T v="small" numberOfLines={1} maxFontSizeMultiplier={1.2}>{label}</T><T v="name" maxFontSizeMultiplier={1.2}>{rupees(amount)}</T>
    </View>
  );
};

function Sheet({b, tabs}: {b: Booking; tabs: boolean}) {
  const c = useColors();
  const {bottom} = useSafeAreaInsets();
  const {height} = useWindowDimensions();
  const watching = useIsFocused();
  const open = full.useValue();
  const image = useCovers([b.salonId]).get(b.salonId);
  const [area, setArea] = useState(height);
  const [size, setSize] = useState(0);
  // On iPhone the page runs under the tab bar, and the tab's own inset includes that bar. Elsewhere the page already ends above it.
  const under = tabs && Platform.OS !== 'ios' ? 0 : bottom;
  const strip = Math.max(height * 0.1, 78);
  const rest = Math.max(0, size - strip - under);
  const y = useSharedValue(height);
  const from = useSharedValue(0);
  const target = open ? 0 : rest;
  useEffect(() => {if (size) y.set(withTiming(target, glide));}, [size, target, y]);
  useEffect(() => {
    if (Platform.OS !== 'android' || !watching || !open) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {minimise(); return true;});
    return () => sub.remove();
  }, [watching, open]);
  const pan = usePanGesture({
    activeOffsetY: [-8, 8], failOffsetX: [-24, 24],
    onActivate: () => {'worklet'; from.set(y.get());},
    onUpdate: e => {'worklet'; y.set(Math.min(rest, Math.max(0, from.get() + e.translationY)));},
    onDeactivate: e => {
      'worklet';
      const up = Math.abs(e.velocityY) > 400 ? e.velocityY < 0 : y.get() < rest / 2;
      y.set(withTiming(up ? 0 : rest, glide));
      scheduleOnRN(drop, up);
    },
  });
  const slide = useAnimatedStyle(() => ({transform: [{translateY: y.get()}]}));
  // As a strip, the details would show through the tab bar or behind the phone's own buttons.
  const fade = useAnimatedStyle(() => ({opacity: Math.min(1, Math.max(0, (rest - y.get()) / 60))}));
  const params = {id: b.id};
  const pay = b.status === 'pending';
  const when = `${day(b.date)}, ${clock(b.timeSlot)}`;
  return (
    <View pointerEvents="box-none" onLayout={e => setArea(e.nativeEvent.layout.height)} style={[StyleSheet.absoluteFill, {overflow: 'hidden'}]}>
      <GestureDetector gesture={pan}>
        {/* Its top edge sits a little below the middle of the screen, or higher when large text needs the room. */}
        <Animated.View onLayout={e => setSize(e.nativeEvent.layout.height)} style={[{
          position: 'absolute', left: 0, right: 0, bottom: 0, minHeight: Math.max(0, area - height * 0.53), paddingBottom: under + 14, backgroundColor: c.solid,
          borderTopLeftRadius: 28, borderTopRightRadius: 28, borderCurve: 'continuous', borderWidth: 1, borderBottomWidth: 0, borderColor: c.line, boxShadow: '0 -8px 28px rgba(20,8,34,0.18)',
        }, slide]}>
          <Tap accessibilityLabel={`Your booking, ${b.salonName}, ${when}`} accessibilityHint={open ? 'Makes it smaller' : 'Shows the details and check-in OTP'} aria-expanded={open} onPress={tap} style={{height: strip, paddingHorizontal: edge, paddingTop: 8}}>
            <View style={{alignSelf: 'center', width: 38, height: 5, borderRadius: 3, backgroundColor: c.field}} />
            <View style={{flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12}}>
              <Photo uri={image} style={{width: 46, height: 46, borderRadius: 15}} />
              <View style={{flex: 1}}>
                <T numberOfLines={1} maxFontSizeMultiplier={1.2} style={{fontFamily: font.bold, fontSize: 18, lineHeight: 23}}>{b.salonName}</T>
                <T v="small" numberOfLines={1} maxFontSizeMultiplier={1.2}>{open ? `${when}, ${professional(b)}` : when}</T>
              </View>
              {!open && <Glance b={b} watching={watching} />}
              <View style={{transform: [{rotate: open ? '0deg' : '180deg'}]}}><Icon name="down" tint={c.muted} /></View>
            </View>
          </Tap>
          <Animated.View pointerEvents={open ? 'auto' : 'none'} accessibilityElementsHidden={!open} importantForAccessibility={open ? 'auto' : 'no-hide-descendants'} aria-hidden={!open} style={[{flexGrow: 1, paddingHorizontal: edge, paddingTop: 4, gap: 12}, fade]}>
            <View style={{flexDirection: 'row', alignItems: 'center', gap: 10}}>
              <Icon name="scissors" size={19} tint={c.accent} />
              <T numberOfLines={2} maxFontSizeMultiplier={1.2} style={{flex: 1}}>{b.services.map(s => s.name).join(', ')}</T>
              <Tap hitSlop={12} accessibilityLabel="Booking details" onPress={() => router.push({pathname: '/booking/[id]', params})}><T tint={c.accent} maxFontSizeMultiplier={1.2} style={{fontFamily: font.semi}}>Details</T></Tap>
            </View>
            <View style={{flexDirection: 'row', gap: 10}}><Money label={pay ? 'Advance to pay' : 'Advance paid'} amount={b.advanceAmount} /><Money label="Pending at salon" amount={b.remainingAmount} /></View>
            {pay ? <><Hold b={b} /><Button title={`Pay ${rupees(b.advanceAmount)}`} onPress={() => router.push({pathname: '/pay/[id]', params})} /></>
              : hasCode(b) ? <CheckIn b={b} watching={watching} />
              : <View style={{flexGrow: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 24, borderCurve: 'continuous', backgroundColor: c.deep, padding: 18}}>
                <T tint={c.onDeep} style={{textAlign: 'center', fontFamily: font.semi}}>{b.status === 'arrived' ? 'You are checked in. Enjoy your visit.' : 'Waiting for the salon to accept your new time.'}</T></View>}
          </Animated.View>
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

/** The current appointment over the page: the one just booked if its id is given, else the next one, until it is over. */
export function Visit({id}: {id?: string}) {
  const made = useBooking(id ?? '').data;
  const next = useBookings().data?.filter(isUpcoming).sort((x, y) => slotTime(x.date, x.timeSlot) - slotTime(y.date, y.timeSlot))[0];
  const b = id ? made : next;
  return b ? <Sheet key={b.id} b={b} tabs={!id} /> : null;
}
