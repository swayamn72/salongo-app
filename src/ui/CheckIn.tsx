import {View} from 'react-native';
import {clockAt, day} from '@/lib/format';
import {useNow} from '@/lib/now';
import type {Booking} from '@/lib/types';
import {split, useCode} from '@/lib/visit';
import {Icon} from './Icon';
import {T} from './kit';
import {font, useColors} from './theme';

function Countdown({left}: {left: number}) {
  const c = useColors();
  const {days, ...time} = split(left);
  const cells = Object.entries(days ? {[days === 1 ? 'day' : 'days']: days, ...time} : time);
  return (
    <View accessible accessibilityRole="timer" accessibilityLabel={`Opens in ${cells.slice(0, -1).filter(([, n]) => n).map(([unit, n]) => `${n} ${unit}`).join(' ') || 'less than a minute'}`} style={{flexDirection: 'row', gap: 8}}>
      {cells.map(([unit, n]) => (
        <View key={unit} style={{flex: 1, alignItems: 'center', borderRadius: 14, borderCurve: 'continuous', backgroundColor: c.deepLine, paddingVertical: 6}}>
          <T tint={c.onDeep} maxFontSizeMultiplier={1.1} style={{fontFamily: font.bold, fontSize: 24, lineHeight: 29, fontVariant: ['tabular-nums']}}>{String(n).padStart(2, '0')}</T>
          <T tint={c.deepMuted} maxFontSizeMultiplier={1.1} style={{fontSize: 12, lineHeight: 15}}>{unit}</T>
        </View>
      ))}
    </View>
  );
}

/** The check-in OTP, or a live countdown until it opens. */
export function CheckIn({b, watching}: {b: Booking; watching?: boolean}) {
  const c = useColors();
  const {opens, open, left, code, ended} = useCode(b, watching);
  const from = `${day(new Date(opens + 330 * 60000).toISOString().slice(0, 10)).replace(/^To/, 'to')}, ${clockAt(opens)}`;
  return (
    <View style={{flexGrow: 1, justifyContent: 'center', gap: 10, borderRadius: 24, borderCurve: 'continuous', backgroundColor: c.deep, padding: 14}}>
      <View style={{flexDirection: 'row', alignItems: 'center', gap: 8}}>
        <Icon name={code ? 'check' : 'lock'} size={19} tint={c.deepMuted} />
        <T tint={c.onDeep} maxFontSizeMultiplier={1.2} style={{flex: 1, fontFamily: font.semi}}>Check-in OTP</T>
        <T v="small" tint={c.deepMuted} maxFontSizeMultiplier={1.2}>{code ? 'Ready' : ended ? 'Ended' : open ? 'Opening' : `Opens ${from}`}</T>
      </View>
      {code ? <T selectable tint={c.onDeep} maxFontSizeMultiplier={1.1} accessibilityLabel={code.split('').join(' ')} style={{textAlign: 'center', fontFamily: font.bold, fontSize: 44, lineHeight: 52, letterSpacing: 12, paddingLeft: 12}}>{code}</T>
        : !open && <Countdown left={left} />}
      <T v="small" tint={c.deepMuted} maxFontSizeMultiplier={1.2} style={{textAlign: 'center'}}>
        {code ? 'Show this when you arrive' : ended ? 'This OTP has ended. Please speak to the salon.' : open ? 'Getting your OTP' : 'Unlocks 15 minutes before your appointment'}
      </T>
    </View>
  );
}

/** How long an unpaid time is still kept. */
export function Hold({b}: {b: Booking}) {
  const c = useColors();
  const now = useNow(1000);
  const left = b.pendingUntil ? Math.max(0, Math.floor((new Date(b.pendingUntil).getTime() - now) / 1000)) : 0;
  return <View style={{borderRadius: 18, backgroundColor: c.waitTint, padding: 16}}><T tint={c.wait} style={{fontFamily: font.semi}}>{left ? `Pay within ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')} to keep this time.` : 'This time is no longer held.'}</T></View>;
}
