import {router, Stack, useLocalSearchParams} from 'expo-router';
import {useEffect, useState} from 'react';
import {FlatList, Linking, Platform, ScrollView, Share, View, useWindowDimensions} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Svg, {Defs, LinearGradient, Rect, Stop} from 'react-native-svg';
import {comboItem, draft, serviceItem, toggleItem, total, type Item} from '@/lib/draft';
import {ago, clock, minutes, openLine, place, rupees} from '@/lib/format';
import {haptic} from '@/lib/haptics';
import {iconFor} from '@/lib/kinds';
import {useReviews, useSalon, useSignedIn} from '@/lib/queries';
import type {Review, Salon} from '@/lib/types';
import {Float, Glow} from '@/ui/Glass';
import {Icon, type IconName} from '@/ui/Icon';
import {Avatar, Bone, Button, Card, Chip, Failed, Line, Photo, Rating, T, Tap} from '@/ui/kit';
import {Heart, offerText, where} from '@/ui/salons';
import {edge, font, shade, useColors, useDark} from '@/ui/theme';

const Round = ({icon, label, onPress}: {icon: IconName; label: string; onPress: () => void}) => (
  <Tap hitSlop={6} accessibilityLabel={label} onPress={onPress} style={{width: 42, height: 42, borderRadius: 21, backgroundColor: shade, alignItems: 'center', justifyContent: 'center'}}><Icon name={icon} tint="#fff" /></Tap>
);

function Pick({item, on, detail, icon, onPress}: {item: Item; on: boolean; detail?: string; icon: IconName; onPress: () => void}) {
  const c = useColors();
  const cheaper = Math.round(item.price) < item.was;
  return (
    <Tap accessibilityRole="checkbox" accessibilityState={{checked: on}} accessibilityLabel={`${item.name}, ${minutes(item.minutes)}, ${rupees(Math.round(item.price))}`} onPress={() => {haptic.select(); onPress();}}
      style={{flexDirection: 'row', alignItems: 'center', gap: 12, padding: 13, borderRadius: 20, borderCurve: 'continuous', backgroundColor: on ? c.tint : c.card, borderWidth: 1.5, borderColor: on ? c.accent : c.line}}>
      <View style={{width: 48, height: 48, borderRadius: 16, borderCurve: 'continuous', backgroundColor: on ? c.card : c.tint, alignItems: 'center', justifyContent: 'center'}}><Icon name={icon} size={26} tint={c.accent} weight={1.5} /></View>
      <View style={{flex: 1, gap: 2}}>
        <T v="strong">{item.name}</T><T v="small">{minutes(item.minutes)}</T>
        {detail ? <T v="small" numberOfLines={3}>{detail}</T> : null}
      </View>
      <View style={{alignItems: 'flex-end'}}>
        <T v="strong">{rupees(Math.round(item.price))}</T>
        {cheaper && <T v="small" style={{textDecorationLine: 'line-through'}}>{rupees(item.was)}</T>}
      </View>
      <View style={{width: 28, height: 28, borderRadius: 9, borderCurve: 'continuous', alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.accent : 'transparent', borderWidth: 1.5, borderColor: on ? c.accent : c.field}}>
        {on && <Icon name="check" size={18} tint={c.onAccent} weight={2.4} />}
      </View>
    </Tap>
  );
}

function Services({salon}: {salon: Salon}) {
  const d = draft.useValue();
  const [gender, setGender] = useState('');
  const chosen = d?.salonId === salon.id ? d.items : [];
  const services = salon.services ?? [];
  const genders = [...new Set(services.map(s => s.gender).filter((g): g is string => !!g))];
  const shown = services.filter(s => !gender || s.gender === gender);
  const order = new Map((salon.categories ?? []).map(x => [x.name, x.order]));
  const groups = [...new Set(shown.map(s => s.category || 'Services'))].sort((a, b) => (order.get(a) ?? 99) - (order.get(b) ?? 99));
  const row = (item: Item, icon: IconName, detail?: string) => <Pick key={item.id} item={item} icon={icon} detail={detail} on={chosen.some(i => i.id === item.id)} onPress={() => toggleItem(salon, item)} />;
  if (!services.length && !salon.combos?.length) return <T v="small" style={{paddingVertical: 24}}>This salon has not added its services yet.</T>;
  return (
    <View style={{gap: 22}}>
      {genders.length > 1 && <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap: 8}}>
        {['', ...genders].map(g => <Chip key={g} label={g || 'All'} on={gender === g} onPress={() => setGender(g)} />)}
      </ScrollView>}
      {!!salon.combos?.length && !gender && <View style={{gap: 10}}><T v="head" accessibilityRole="header">Packages</T>
        {salon.combos.map(x => row(comboItem(x, salon), 'tag', x.services?.map(s => s.name).join(', ')))}</View>}
      {groups.map(g => <View key={g} style={{gap: 10}}><T v="head" accessibilityRole="header">{g}</T>{shown.filter(s => (s.category || 'Services') === g).map(s => row(serviceItem(s, salon), iconFor(s.category), s.description))}</View>)}
    </View>
  );
}

function ReviewRow({r}: {r: Review}) {
  const c = useColors();
  return (
    <View style={{gap: 6, paddingVertical: 14, borderBottomWidth: 1, borderColor: c.line}}>
      <View style={{flexDirection: 'row', alignItems: 'center', gap: 10}}>
        <Avatar name={r.userName} size={38} />
        <View style={{flex: 1}}><T v="strong">{r.userName}</T><T v="small">{[r.verified && 'Visited', ago(r.createdAt)].filter(Boolean).join(', ')}</T></View>
        <Rating value={r.rating} />
      </View>
      {r.comment ? <T>{r.comment}</T> : null}
      {r.partnerReply ? <View style={{padding: 12, borderRadius: 14, backgroundColor: c.tint}}><T v="small" tint={c.text}><T v="small" tint={c.text} style={{fontFamily: font.semi}}>Salon replied: </T>{r.partnerReply}</T></View> : null}
    </View>
  );
}
function Reviews({salon}: {salon: Salon}) {
  const more = useReviews(salon.id, true);
  const all = more.data?.pages.flatMap(p => p.data) ?? salon.reviews ?? [];
  if (more.isPending && !all.length) return <Bone height={160} />;
  if (!all.length) return <T v="small" style={{paddingVertical: 24}}>No reviews yet. After a visit, yours could be the first.</T>;
  return <View>{all.map(r => <ReviewRow key={r.id} r={r} />)}{more.hasNextPage && <Button kind="text" title="Show more" busy={more.isFetchingNextPage} onPress={() => more.fetchNextPage()} />}</View>;
}

export const directions = (s: {latitude?: number | null; longitude?: number | null; name: string; address?: string}) => {
  const target = s.latitude && s.longitude ? `${s.latitude},${s.longitude}` : encodeURIComponent([s.name, s.address].filter(Boolean).join(', '));
  Linking.openURL(Platform.OS === 'ios' ? `https://maps.apple.com/?daddr=${target}&q=${encodeURIComponent(s.name)}` : `https://www.google.com/maps/dir/?api=1&destination=${target}`);
};

function About({salon}: {salon: Salon}) {
  const c = useColors();
  const team = salon.chairs?.filter(x => x.barberName?.trim()) ?? [];
  const address = [salon.address, place(salon), salon.pincode].filter(Boolean).join(', ');
  return (
    <View style={{gap: 22}}>
      {salon.about ? <T>{salon.about}</T> : null}
      {salon.workingHours?.from ? <View style={{gap: 6}}><T v="head">Hours</T>
        <T>{clock(salon.workingHours.from)} to {clock(salon.workingHours.to)}</T>
        {salon.weeklyOff?.length ? <T v="small">Closed on {salon.weeklyOff.join(', ')}</T> : null}</View> : null}
      {address ? <View style={{gap: 8}}><T v="head">Address</T><T>{address}</T><Button kind="outline" small icon="route" title="Directions" style={{alignSelf: 'flex-start'}} onPress={() => directions({...salon, address})} /></View> : null}
      {salon.phone ? <Button kind="outline" small icon="phone" title="Call salon" style={{alignSelf: 'flex-start'}} onPress={() => Linking.openURL(`tel:${salon.phone}`)} /> : null}
      {team.length > 0 && <View style={{gap: 12}}><T v="head">Team</T>
        {team.map(x => <View key={String(x.chairNumber)} style={{flexDirection: 'row', alignItems: 'center', gap: 12}}><Avatar name={x.barberName} size={46} />
          <View><T v="strong">{x.barberName}</T>{x.experience ? <T v="small">{/^\d+$/.test(x.experience) ? `${x.experience} years of experience` : x.experience}</T> : null}</View></View>)}</View>}
      {!!salon.amenities?.length && <View style={{gap: 10}}><T v="head">Good to know</T><View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}>
        {salon.amenities.map(a => <View key={a.name} style={{borderRadius: 18, borderWidth: 1, borderColor: c.line, backgroundColor: c.card, paddingHorizontal: 13, paddingVertical: 8}}><T v="small" tint={c.text}>{a.name}</T></View>)}</View></View>}
    </View>
  );
}

const tabs = [['Services', 'scissors'], ['Reviews', 'star'], ['About', 'info']] as const;
export default function SalonScreen() {
  const {id, again} = useLocalSearchParams<{id: string; again?: string}>();
  const c = useColors();
  const dark = useDark();
  const {top, bottom} = useSafeAreaInsets();
  const {width} = useWindowDimensions();
  const signed = useSignedIn();
  const q = useSalon(id);
  const salon = q.data;
  const d = draft.useValue();
  const items = d?.salonId === id ? d.items : [];
  const [tab, setTab] = useState<(typeof tabs)[number][0]>('Services');
  const [photo, setPhoto] = useState(0);
  // Once the photo has scrolled away, the clock and buttons need something plain behind them.
  const [past, setPast] = useState(false);
  useEffect(() => {
    // Opened from "Book again": the same services are chosen, at today's prices.
    if (!salon || !again || draft.get()?.salonId === salon.id) return;
    const wanted = again.split(',');
    salon.services?.filter(s => wanted.includes(s.id)).forEach(s => toggleItem(salon, serviceItem(s, salon)));
    salon.combos?.filter(x => wanted.includes(x.id)).forEach(x => toggleItem(salon, comboItem(x, salon)));
  }, [salon, again]);
  const was = Math.round(items.reduce((sum, i) => sum + i.was, 0));
  const hero = salon?.heroImageIndex ?? 0;
  const photos = salon?.images?.length ? [salon.images[hero], ...salon.images.filter((_, i) => i !== hero)].filter(Boolean) : [undefined];
  const next = () => router.push(signed ? '/book/time' : {pathname: '/sign-in', params: {next: '/book/time'}});
  return (
    <View style={{flex: 1}}>
      <Stack.Screen options={{statusBarStyle: (q.isError || past) && !dark ? 'dark' : 'light'}} />
      <ScrollView contentInsetAdjustmentBehavior="never" scrollEventThrottle={32} onScroll={e => setPast(e.nativeEvent.contentOffset.y > 304 - top - 56)} contentContainerStyle={{paddingBottom: bottom + (items.length ? 130 : 40)}}>
        {!q.isError && <View>
          <FlatList horizontal pagingEnabled showsHorizontalScrollIndicator={false} data={photos} keyExtractor={(_, i) => String(i)} style={{height: 330}}
            onMomentumScrollEnd={e => setPhoto(Math.round(e.nativeEvent.contentOffset.x / width))}
            renderItem={({item, index}) => <Photo uri={item} label={`${salon?.name ?? 'Salon'} photo ${index + 1}`} style={{width, height: 330}} />} />
          <View style={{position: 'absolute', top: 0, left: 0, right: 0, height: top + 90}} pointerEvents="none"><Svg width="100%" height="100%">
            <Defs><LinearGradient id="top" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#1B1223" stopOpacity={0.5} /><Stop offset="0.5" stopColor="#1B1223" stopOpacity={0.22} /><Stop offset="1" stopColor="#1B1223" stopOpacity={0} /></LinearGradient></Defs>
            <Rect width="100%" height="100%" fill="url(#top)" /></Svg></View>
          {photos.length > 1 && <View pointerEvents="none" style={{position: 'absolute', bottom: 38, right: 14, backgroundColor: shade, borderRadius: 14, paddingHorizontal: 11, paddingVertical: 4}}><T v="small" tint="#fff">{photo + 1} of {photos.length}</T></View>}
        </View>}
        <View style={{marginTop: q.isError ? top + 50 : -26, borderTopLeftRadius: 28, borderTopRightRadius: 28, borderCurve: 'continuous', overflow: 'hidden', backgroundColor: c.bg, paddingHorizontal: edge, paddingTop: 22, gap: 16}}>
          <Glow height={520} />
          {q.isError ? <Failed error={q.error} retry={q.refetch} /> : !salon ? <><Bone height={40} style={{width: '65%'}} /><Bone height={22} style={{width: '45%'}} /><Bone height={76} /><Bone height={76} /><Bone height={76} /></> : <>
            <View style={{gap: 6}}>
              <T v="display" accessibilityRole="header">{salon.name}</T>
              <View style={{flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 12, rowGap: 4}}><Rating value={salon.averageRating} count={salon.reviewCount} size={16} /><T tint={c.muted}>{openLine(salon)}</T></View>
              <View style={{flexDirection: 'row', alignItems: 'center', gap: 10}}>
                <Icon name="pin" size={18} tint={c.accent} /><T v="small" numberOfLines={2} style={{flex: 1, marginLeft: -4}}>{where(salon)}</T>
                <Button small kind="outline" icon="route" title="Directions" onPress={() => directions({...salon, address: [salon.address, place(salon), salon.pincode].filter(Boolean).join(', ')})} />
              </View>
            </View>
            {salon.activeDiscount?.percentage ? <View style={{flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, borderRadius: 20, borderCurve: 'continuous', backgroundColor: c.tint}}>
              <Icon name="tag" size={28} tint={c.accent} /><View style={{flex: 1}}><T v="name">{salon.activeDiscount.percentage}% off {offerText(salon)}</T><T v="small">Already taken off the prices below</T></View></View> : null}
            <View accessibilityRole="tablist" style={{flexDirection: 'row', borderBottomWidth: 1, borderColor: c.line}}>
              {tabs.map(([name, icon]) => <Tap key={name} accessibilityRole="tab" accessibilityState={{selected: tab === name}} accessibilityLabel={name} onPress={() => {haptic.select(); setTab(name);}}
                style={{flex: 1, minHeight: 50, flexDirection: 'row', gap: 7, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 3, borderColor: tab === name ? c.accent : 'transparent'}}>
                <Icon name={icon} size={18} tint={tab === name ? c.accent : c.muted} /><T tint={tab === name ? c.accent : c.muted} style={{fontFamily: font.semi}}>{name}</T></Tap>)}
            </View>
            {tab === 'Services' ? <Services salon={salon} /> : tab === 'Reviews' ? <Reviews salon={salon} /> : <About salon={salon} />}
          </>}
        </View>
      </ScrollView>
      {past && !q.isError && <View pointerEvents="none" style={{position: 'absolute', top: 0, left: 0, right: 0, height: top + 56, backgroundColor: c.solid, borderBottomWidth: 1, borderColor: c.line}} />}
      <View style={{position: 'absolute', top: top + 4, left: edge, right: edge, flexDirection: 'row', gap: 10}} pointerEvents="box-none">
        <Round icon="left" label="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
        <View style={{flex: 1}} pointerEvents="none" />
        {salon && <><Round icon="share" label="Share" onPress={() => {Share.share({message: `${salon.name} on SalonGo\nhttps://mysalongo.in/salon/${salon.slug}`}).catch(() => {});}} /><Heart salon={salon} /></>}
      </View>
      {items.length > 0 && <Float style={{position: 'absolute', left: edge - 4, right: edge - 4, bottom: Math.max(bottom, 14)}}><View style={{flexDirection: 'row', alignItems: 'center', gap: 14, padding: 8, paddingLeft: 22}}>
        <View style={{flex: 1}}><T v="small">{items.length === 1 ? '1 service' : `${items.length} services`}</T><View style={{flexDirection: 'row', alignItems: 'baseline', gap: 8}}><T v="head" style={{fontSize: 22, lineHeight: 28}}>{rupees(total(items))}</T>{was > total(items) && <T v="small" style={{textDecorationLine: 'line-through'}}>{rupees(was)}</T>}</View></View>
        <Button title="Choose time" onPress={next} style={{paddingHorizontal: 26}} />
      </View></Float>}
    </View>
  );
}
