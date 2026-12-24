import {router} from 'expo-router';
import {View} from 'react-native';
import {cover, place, rupees} from '@/lib/format';
import {useSave} from '@/lib/queries';
import type {Salon} from '@/lib/types';
import {Icon} from './Icon';
import {Photo, Rating, T, Tap} from './kit';
import {font, useColors} from './theme';

const open = (s: Salon) => router.push({pathname: '/salon/[id]', params: {id: s.id}});
const where = (s: Salon) => (s.distanceKm !== undefined ? `${s.distanceKm} km` : place(s));

/** Sits on a photo, so it keeps its own dark backing in both looks. */
export function Heart({salon}: {salon?: Salon}) {
  const {saved, press} = useSave(salon);
  return (
    <Tap hitSlop={6} accessibilityLabel={saved ? 'Remove from saved' : 'Save salon'} accessibilityState={{selected: saved}} onPress={press}
      style={{width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(23,16,13,0.55)', alignItems: 'center', justifyContent: 'center'}}>
      <Icon name="heart" size={23} tint={saved ? '#FF8FA5' : '#fff'} fill={saved ? '#FF8FA5' : 'none'} />
    </Tap>
  );
}

export function SalonCard({salon, width}: {salon: Salon; width?: number}) {
  const c = useColors();
  const off = salon.activeDiscount?.percentage;
  return (
    <View style={{width}}>
      <Tap accessibilityLabel={`${salon.name}, ${where(salon)}`} onPress={() => open(salon)}
        style={{borderRadius: 22, borderCurve: 'continuous', overflow: 'hidden', backgroundColor: c.card, borderWidth: 1, borderColor: c.line}}>
        <Photo uri={cover(salon)} style={{width: '100%', aspectRatio: width ? 1.45 : 1.75}} />
        <View style={{padding: 14, gap: 3}}>
          <View style={{flexDirection: 'row', alignItems: 'center', gap: 10}}>
            <T v="name" numberOfLines={1} style={{flex: 1}}>{salon.name}</T><Rating value={salon.averageRating} />
          </View>
          <View style={{flexDirection: 'row', justifyContent: 'space-between', gap: 10}}>
            <T v="small" numberOfLines={1} style={{flex: 1}}>{where(salon)}</T>
            {salon.minPrice ? <T v="small">From {rupees(salon.minPrice)}</T> : null}
          </View>
        </View>
        {off ? <View style={{position: 'absolute', top: 12, left: 12, backgroundColor: c.rose, borderRadius: 16, paddingHorizontal: 11, paddingVertical: 5}}>
          <T v="small" tint={c.onRose} style={{fontFamily: font.semi}}>{off}% off</T></View> : null}
      </Tap>
      <View style={{position: 'absolute', top: 10, right: 10}}><Heart salon={salon} /></View>
    </View>
  );
}

export function SalonRow({salon}: {salon: Salon}) {
  const c = useColors();
  return (
    <Tap accessibilityLabel={`${salon.name}, ${where(salon)}`} onPress={() => open(salon)}
      style={{flexDirection: 'row', gap: 14, alignItems: 'center', padding: 9, borderRadius: 20, borderCurve: 'continuous', backgroundColor: c.card, borderWidth: 1, borderColor: c.line}}>
      <Photo uri={cover(salon)} style={{width: 98, height: 92, borderRadius: 14}} />
      <View style={{flex: 1, gap: 4}}>
        <View style={{flexDirection: 'row', alignItems: 'center', gap: 6}}><T v="name" numberOfLines={1} style={{flex: 1}}>{salon.name}</T><Icon name="right" size={18} tint={c.faint} /></View>
        <View style={{flexDirection: 'row', alignItems: 'center', gap: 10}}>
          <Rating value={salon.averageRating} count={salon.reviewCount} size={14} />
          {salon.activeDiscount?.percentage ? <T v="small" tint={c.rose} style={{fontFamily: font.semi}}>{salon.activeDiscount.percentage}% off</T> : null}
        </View>
        <View style={{flexDirection: 'row', justifyContent: 'space-between', gap: 8, paddingRight: 6}}>
          <T v="small" numberOfLines={1} style={{flex: 1}}>{where(salon)}</T>
          {salon.minPrice ? <T v="small" tint={c.text} style={{fontFamily: font.semi}}>From {rupees(salon.minPrice)}</T> : null}
        </View>
      </View>
    </Tap>
  );
}
