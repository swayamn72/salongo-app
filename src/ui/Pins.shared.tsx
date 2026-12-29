import {View} from 'react-native';
import type {Salon} from '@/lib/types';
import {Icon} from './Icon';
import {T} from './kit';
import {font, useColors} from './theme';

export type Spot = Salon & {latitude: number; longitude: number};
export type PinsProps = {spots: Spot[]; me?: {lat: number; lng: number}; chosen?: string; onChoose: (id: string) => void; bottom: number};

/** The part of the map to show: around the customer, or around the chosen salon's city. */
export function area({spots, me, chosen}: Pick<PinsProps, 'spots' | 'me' | 'chosen'>) {
  const middle = me ?? (s => ({lat: s?.latitude ?? 17.42, lng: s?.longitude ?? 78.43}))(spots.find(s => s.id === chosen) ?? spots[0]);
  const close = spots.filter(s => Math.abs(s.latitude - middle.lat) < 0.35 && Math.abs(s.longitude - middle.lng) < 0.35);
  const lats = [middle.lat, ...close.map(s => s.latitude)], lngs = [middle.lng, ...close.map(s => s.longitude)];
  const [south, north, west, east] = [Math.min(...lats), Math.max(...lats), Math.min(...lngs), Math.max(...lngs)];
  return {latitude: (south + north) / 2, longitude: (west + east) / 2, latitudeDelta: Math.max(0.03, (north - south) * 1.35), longitudeDelta: Math.max(0.03, (east - west) * 1.35)};
}

export function Pin({salon, on}: {salon: Salon; on: boolean}) {
  const c = useColors();
  const off = salon.activeDiscount?.percentage;
  return (
    <View style={{alignItems: 'center'}}>
      <View style={{minWidth: 38, height: on ? 42 : 34, paddingHorizontal: off ? 11 : 0, borderRadius: 21, backgroundColor: on ? c.deep : off ? c.accent : c.solid, borderWidth: 2, borderColor: off || on ? '#FFFFFF' : c.accent, alignItems: 'center', justifyContent: 'center'}}>
        {off ? <T allowFontScaling={false} tint={on ? c.onDeep : c.onAccent} style={{fontFamily: font.bold, fontSize: on ? 17 : 14, lineHeight: 20}}>{off}%</T> : <Icon name="scissors" size={on ? 20 : 16} tint={on ? c.onDeep : c.accent} />}
      </View>
      <View style={{width: 9, height: 9, marginTop: -5, transform: [{rotate: '45deg'}], backgroundColor: on ? c.deep : off ? c.accent : c.accent}} />
    </View>
  );
}
