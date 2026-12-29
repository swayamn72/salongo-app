import {router} from 'expo-router';
import {View} from 'react-native';
import Svg, {Defs, LinearGradient, Path, Rect, Stop} from 'react-native-svg';
import {cover, day, place, rupees} from '@/lib/format';
import {useCovers, useSave} from '@/lib/queries';
import type {Booking, Salon} from '@/lib/types';
import {Icon} from './Icon';
import {Photo, Pill, Rating, T, Tap} from './kit';
import {font, offer, shade, useColors} from './theme';

const open = (s: Salon) => router.push({pathname: '/salon/[id]', params: {id: s.id}});
export const where = (s: Salon) => (s.distanceKm !== undefined ? [`${s.distanceKm} km`, s.area].filter(Boolean).join(', ') : place(s));
export const offerText = (s: Salon) => (s.activeDiscount?.discountType === 'specific' ? 'on selected services' : 'on all services');

/** Sits on a photo, so it keeps its own dark backing in both looks. */
export function Heart({salon, plain}: {salon?: Salon; plain?: boolean}) {
  const c = useColors();
  const {saved, press} = useSave(salon);
  return (
    <Tap hitSlop={6} accessibilityLabel={saved ? 'Remove from saved' : 'Save salon'} accessibilityState={{selected: saved}} onPress={press}
      style={{width: 42, height: 42, borderRadius: 21, backgroundColor: plain ? undefined : shade, alignItems: 'center', justifyContent: 'center'}}>
      <Icon name="heart" size={23} tint={plain ? c.accent : saved ? '#E3C8FF' : '#fff'} fill={saved ? (plain ? c.accent : '#E3C8FF') : 'none'} />
    </Tap>
  );
}
const Where = ({salon}: {salon: Salon}) => {
  const c = useColors();
  return <View style={{flexDirection: 'row', alignItems: 'center', gap: 4}}><Icon name="pin" size={15} tint={c.muted} /><T v="small" numberOfLines={1} style={{flex: 1}}>{where(salon)}</T></View>;
};
const Tags = ({salon, most = 2}: {salon: Salon; most?: number}) => {
  const c = useColors();
  const names = salon.serviceCategories ?? [];
  return names.length ? <View style={{flexDirection: 'row', gap: 6}}>{[...names.slice(0, most), ...(names.length > most ? [`+${names.length - most}`] : [])].map(name =>
    <View key={name} style={{borderRadius: 12, backgroundColor: c.tint, paddingHorizontal: 10, paddingVertical: 3}}><T v="small" tint={c.text} style={{fontFamily: font.medium, fontSize: 13}}>{name}</T></View>)}</View> : null;
};
function Score({salon}: {salon: Salon}) {
  return (
    <View style={{position: 'absolute', top: 12, left: 12, flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: shade, borderRadius: 16, paddingHorizontal: 11, paddingVertical: 5}}>
      {salon.averageRating ? <><Icon name="star" size={14} tint="#fff" fill="#fff" /><T v="small" tint="#fff" style={{fontFamily: font.semi}}>{salon.averageRating.toFixed(1)}</T><T v="small" tint="#fff">({salon.reviewCount ?? 0})</T></> : <T v="small" tint="#fff" style={{fontFamily: font.semi}}>New</T>}
    </View>
  );
}
const label = (s: Salon) => [s.name, where(s), s.activeDiscount?.percentage && `${s.activeDiscount.percentage}% off`].filter(Boolean).join(', ');

/** Photo on top. Wide in a list, or a fixed width in a row that swipes. */
export function SalonCard({salon, width}: {salon: Salon; width?: number}) {
  const c = useColors();
  const off = salon.activeDiscount?.percentage;
  return (
    <View style={{width}}>
      <Tap accessibilityLabel={label(salon)} onPress={() => open(salon)} style={{borderRadius: 24, borderCurve: 'continuous', overflow: 'hidden', backgroundColor: c.card, borderWidth: 1, borderColor: c.line}}>
        <Photo uri={cover(salon)} style={{width: '100%', aspectRatio: width ? 1.55 : 1.8}} />
        <Score salon={salon} />
        <View style={{padding: 14, gap: 6}}>
          <T v="name" numberOfLines={1}>{salon.name}</T>
          <Where salon={salon} />
          <Tags salon={salon} most={width ? 2 : 3} />
          <View style={{flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4, minHeight: 44}}>
            <View style={{flex: 1}}>
              {salon.minPrice ? <T v="small">From <T style={{fontFamily: font.bold, fontSize: 16}}>{rupees(salon.minPrice)}</T></T> : null}
              {off ? <T v="small" tint={c.accent} style={{fontFamily: font.semi}}>{off}% off</T> : null}
            </View>
            <Pill label="Book" />
          </View>
        </View>
      </Tap>
      <View style={{position: 'absolute', top: 8, right: 8}}><Heart salon={salon} /></View>
    </View>
  );
}

export function SalonRow({salon, width, solid}: {salon: Salon; width?: number; solid?: boolean}) {
  const c = useColors();
  return (
    <View style={{width}}>
      <Tap accessibilityLabel={label(salon)} onPress={() => open(salon)}
        style={{flexDirection: 'row', gap: 14, alignItems: 'center', padding: 9, borderRadius: 22, borderCurve: 'continuous', backgroundColor: solid ? c.solid : c.card, borderWidth: 1, borderColor: c.line}}>
        <Photo uri={cover(salon)} style={{width: 108, height: 118, borderRadius: 16}} />
        <View style={{flex: 1, gap: 4}}>
          <T v="name" numberOfLines={1} style={{paddingRight: 34}}>{salon.name}</T>
          <Where salon={salon} />
          <View style={{flexDirection: 'row', alignItems: 'center', gap: 10}}>
            <Rating value={salon.averageRating} count={salon.reviewCount} size={14} />
            {salon.activeDiscount?.percentage ? <T v="small" tint={c.accent} style={{fontFamily: font.semi}}>{salon.activeDiscount.percentage}% off</T> : null}
          </View>
          <View style={{flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8}}>
            {salon.minPrice ? <T v="small">From <T v="small" tint={c.text} style={{fontFamily: font.bold}}>{rupees(salon.minPrice)}</T></T> : <View />}
            <Pill label="Book" />
          </View>
        </View>
      </Tap>
      <View style={{position: 'absolute', top: 4, right: 4}}><Heart salon={salon} plain /></View>
    </View>
  );
}

/** One offer, with the salon in a mirror-shaped frame. */
export function OfferBanner({salon, width, near}: {salon: Salon; width: number; near: boolean}) {
  return (
    <Tap accessibilityLabel={`Offer: ${salon.activeDiscount?.percentage}% off ${offerText(salon)} at ${salon.name}, ${where(salon)}`} onPress={() => open(salon)}
      style={{width, height: 186, borderRadius: 26, borderCurve: 'continuous', overflow: 'hidden', backgroundColor: offer.via}}>
      <Svg width={width} height={186} viewBox="0 0 324 186" preserveAspectRatio="none" style={{position: 'absolute'}}>
        <Defs><LinearGradient id="offer" x1="0" y1="0" x2="1" y2="0.6"><Stop offset="0" stopColor={offer.from} /><Stop offset="0.52" stopColor={offer.via} /><Stop offset="1" stopColor={offer.to} /></LinearGradient></Defs>
        <Rect width={324} height={186} fill="url(#offer)" />
        {[...Array(11).keys()].map(i => <Path key={i} d={`M${120 + i * 9} -6C${70 + i * 13} 56 ${230 + i * 9} 96 ${150 + i * 17} 194`} stroke={offer.ink} strokeOpacity={0.18} fill="none" />)}
      </Svg>
      {/* Two shapes, because iPhone cuts a photo flat inside a border this round. */}
      <View style={{position: 'absolute', right: 18, bottom: -3, width: 124, height: 164, padding: 3, borderTopLeftRadius: 62, borderTopRightRadius: 62, backgroundColor: 'rgba(255,255,255,0.7)'}}>
        <Photo uri={cover(salon)} style={{flex: 1, borderTopLeftRadius: 59, borderTopRightRadius: 59}} />
      </View>
      <View style={{flex: 1, paddingLeft: 18, paddingRight: 152, justifyContent: 'center'}}>
        <T v="small" tint={offer.ink} numberOfLines={1} maxFontSizeMultiplier={1.2} style={{fontFamily: font.semi}}>{near ? 'Offer near you' : 'Offer'}</T>
        <T tint={offer.ink} numberOfLines={1} maxFontSizeMultiplier={1.1} style={{fontFamily: font.bold, fontSize: 34, lineHeight: 40, letterSpacing: -0.8}}>{salon.activeDiscount?.percentage}% off</T>
        <T v="small" tint={offer.ink} numberOfLines={1} maxFontSizeMultiplier={1.2} style={{fontFamily: font.semi}}>{salon.name}</T>
        <T v="small" tint={offer.ink} numberOfLines={1} maxFontSizeMultiplier={1.1} style={{marginBottom: 9}}>{offerText(salon)}</T>
        <Pill dark label="Book now" icon="next" />
      </View>
    </Tap>
  );
}

/** The latest finished visit to each salon, newest first. */
export const visited = (all: Booking[] = []) => all.filter(b => b.status === 'completed').sort((a, b) => b.date.localeCompare(a.date))
  .filter((b, i, list) => list.findIndex(x => x.salonId === b.salonId) === i).slice(0, 3);
export function BookAgain({visits}: {visits: Booking[]}) {
  const c = useColors();
  const covers = useCovers(visits.map(b => b.salonId));
  return (
    <View style={{gap: 12}}>
      {visits.map(b => (
        <Tap key={b.id} accessibilityLabel={`Book again, ${b.salonName}, ${b.services.map(s => s.name).join(', ')}`} onPress={() => router.push({pathname: '/salon/[id]', params: {id: b.salonId, again: b.services.map(s => s.id).join(',')}})}
          style={{flexDirection: 'row', alignItems: 'center', gap: 14, padding: 9, borderRadius: 22, borderCurve: 'continuous', backgroundColor: c.card, borderWidth: 1, borderColor: c.line}}>
          <Photo uri={covers.get(b.salonId)} style={{width: 92, height: 92, borderRadius: 16}} />
          <View style={{flex: 1, gap: 3}}>
            <T v="name" numberOfLines={1}>{b.salonName}</T>
            <T v="small" numberOfLines={1}>{b.services.map(s => s.name).join(', ')}</T>
            <T v="small">Last visit {day(b.date, {today: false}).slice(4)}</T>
          </View>
          <View accessible={false} style={{width: 46, height: 46, borderRadius: 23, borderWidth: 1.5, borderColor: c.accent, alignItems: 'center', justifyContent: 'center', marginRight: 6}}><Icon name="again" size={21} tint={c.accent} /></View>
        </Tap>
      ))}
    </View>
  );
}
