import {router, Stack, useLocalSearchParams} from 'expo-router';
import {StatusBar} from 'expo-status-bar';
import {useState} from 'react';
import {FlatList, Linking, Platform, ScrollView, Share, View, useWindowDimensions} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {comboItem, draft, serviceItem, toggleItem, total, type Item} from '@/lib/draft';
import {ago, clock, minutes, openLine, place, rupees} from '@/lib/format';
import {haptic} from '@/lib/haptics';
import {useReviews, useSalon, useSignedIn} from '@/lib/queries';
import type {Review, Salon} from '@/lib/types';
import {Icon, type IconName} from '@/ui/Icon';
import {Avatar, Bone, Button, Card, Chip, Failed, Line, Photo, Rating, T, Tap} from '@/ui/kit';
import {Heart} from '@/ui/salons';
import {edge, font, useColors, useDark} from '@/ui/theme';

const Round = ({icon, label, onPress}: {icon: IconName; label: string; onPress: () => void}) => (
  <Tap hitSlop={6} accessibilityLabel={label} onPress={onPress} style={{width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(23,16,13,0.55)', alignItems: 'center', justifyContent: 'center'}}><Icon name={icon} tint="#fff" /></Tap>
);

function Pick({item, on, detail, onPress}: {item: Item; on: boolean; detail?: string; onPress: () => void}) {
  const c = useColors();
  const cheaper = Math.round(item.price) < item.was;
  return (
    <Tap accessibilityRole="checkbox" accessibilityState={{checked: on}} accessibilityLabel={`${item.name}, ${minutes(item.minutes)}, ${rupees(Math.round(item.price))}`} onPress={() => {haptic.select(); onPress();}}
      style={{flexDirection: 'row', alignItems: 'center', gap: 12, padding: 15, borderRadius: 18, borderCurve: 'continuous', backgroundColor: c.card, borderWidth: 1, borderColor: on ? c.rose : c.line}}>
      <View style={{flex: 1, gap: 2}}>
        <T v="strong">{item.name}</T><T v="small">{minutes(item.minutes)}</T>
        {detail ? <T v="small" numberOfLines={3}>{detail}</T> : null}
      </View>
      <View style={{alignItems: 'flex-end'}}>
        <T v="strong">{rupees(Math.round(item.price))}</T>
        {cheaper && <T v="small" style={{textDecorationLine: 'line-through'}}>{rupees(item.was)}</T>}
      </View>
      <View style={{width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.rose : 'transparent', borderWidth: 1.5, borderColor: c.rose}}>
        <Icon name={on ? 'check' : 'plus'} size={18} tint={on ? c.onRose : c.rose} weight={2.2} />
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
  const row = (item: Item, detail?: string) => <Pick key={item.id} item={item} detail={detail} on={chosen.some(i => i.id === item.id)} onPress={() => toggleItem(salon, item)} />;
  if (!services.length && !salon.combos?.length) return <T v="small" style={{paddingVertical: 24}}>This salon has not added its services yet.</T>;
  return (
    <View style={{gap: 22}}>
      {genders.length > 1 && <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap: 8}}>
        {['', ...genders].map(g => <Chip key={g} label={g || 'All'} on={gender === g} onPress={() => setGender(g)} />)}
      </ScrollView>}
      {!!salon.combos?.length && !gender && <View style={{gap: 10}}><T v="head" accessibilityRole="header">Packages</T>
        {salon.combos.map(x => row(comboItem(x, salon), x.services?.map(s => s.name).join(', ')))}</View>}
      {groups.map(g => <View key={g} style={{gap: 10}}><T v="head" accessibilityRole="header">{g}</T>{shown.filter(s => (s.category || 'Services') === g).map(s => row(serviceItem(s, salon), s.description))}</View>)}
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

const tabs = ['Services', 'Reviews', 'About'] as const;
export default function SalonScreen() {
  const {id} = useLocalSearchParams<{id: string}>();
  const c = useColors();
  const dark = useDark();
  const {top, bottom} = useSafeAreaInsets();
  const {width} = useWindowDimensions();
  const signed = useSignedIn();
  const q = useSalon(id);
  const salon = q.data;
  const d = draft.useValue();
  const items = d?.salonId === id ? d.items : [];
  const [tab, setTab] = useState<(typeof tabs)[number]>('Services');
  const [photo, setPhoto] = useState(0);
  const hero = salon?.heroImageIndex ?? 0;
  const photos = salon?.images?.length ? [salon.images[hero], ...salon.images.filter((_, i) => i !== hero)].filter(Boolean) : [undefined];
  const next = () => router.push(signed ? '/book/time' : {pathname: '/sign-in', params: {next: '/book/time'}});
  return (
    <View style={{flex: 1, backgroundColor: c.bg}}>
      {Platform.OS === 'ios' ? <Stack.Screen options={{statusBarStyle: q.isError && !dark ? 'dark' : 'light'}} /> : <StatusBar style={q.isError ? (dark ? 'light' : 'dark') : 'light'} />}
      <ScrollView contentInsetAdjustmentBehavior="never" contentContainerStyle={{paddingBottom: bottom + (items.length ? 130 : 40)}}>
        {!q.isError && <View>
          <FlatList horizontal pagingEnabled showsHorizontalScrollIndicator={false} data={photos} keyExtractor={(_, i) => String(i)} style={{height: 330}}
            onMomentumScrollEnd={e => setPhoto(Math.round(e.nativeEvent.contentOffset.x / width))}
            renderItem={({item, index}) => <Photo uri={item} label={`${salon?.name ?? 'Salon'} photo ${index + 1}`} style={{width, height: 330}} />} />
          <View style={{position: 'absolute', top: 0, left: 0, right: 0, height: top + 30, backgroundColor: 'rgba(23,16,13,0.25)'}} pointerEvents="none" />
          {photos.length > 1 && <View pointerEvents="none" style={{position: 'absolute', bottom: 38, right: 14, backgroundColor: 'rgba(23,16,13,0.6)', borderRadius: 14, paddingHorizontal: 11, paddingVertical: 4}}><T v="small" tint="#fff">{photo + 1} of {photos.length}</T></View>}
        </View>}
        <View style={{marginTop: q.isError ? top + 50 : -26, borderTopLeftRadius: 28, borderTopRightRadius: 28, borderCurve: 'continuous', backgroundColor: c.bg, paddingHorizontal: edge, paddingTop: 22, gap: 16}}>
          {q.isError ? <Failed error={q.error} retry={q.refetch} /> : !salon ? <><Bone height={40} style={{width: '65%'}} /><Bone height={22} style={{width: '45%'}} /><Bone height={76} /><Bone height={76} /><Bone height={76} /></> : <>
            <View style={{gap: 6}}>
              <T v="display" accessibilityRole="header">{salon.name}</T>
              <View style={{flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 12, rowGap: 4}}><Rating value={salon.averageRating} count={salon.reviewCount} size={16} /><T tint={c.muted}>{openLine(salon)}</T></View>
              {place(salon) ? <T v="small">{place(salon)}</T> : null}
              {salon.activeDiscount?.percentage ? <T tint={c.rose} style={{fontFamily: font.semi}}>{salon.activeDiscount.percentage}% off {salon.activeDiscount.discountType === 'specific' ? 'selected services' : 'every service'}</T> : null}
            </View>
            <View accessibilityRole="tablist" style={{flexDirection: 'row', borderBottomWidth: 1, borderColor: c.line}}>
              {tabs.map(name => <Tap key={name} accessibilityRole="tab" accessibilityState={{selected: tab === name}} accessibilityLabel={name} onPress={() => {haptic.select(); setTab(name);}}
                style={{flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 3, borderColor: tab === name ? c.rose : 'transparent'}}>
                <T tint={tab === name ? c.rose : c.muted} style={{fontFamily: font.semi}}>{name}</T></Tap>)}
            </View>
            {tab === 'Services' ? <Services salon={salon} /> : tab === 'Reviews' ? <Reviews salon={salon} /> : <About salon={salon} />}
          </>}
        </View>
      </ScrollView>
      <View style={{position: 'absolute', top: top + 4, left: edge, right: edge, flexDirection: 'row', gap: 10}} pointerEvents="box-none">
        <Round icon="left" label="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
        <View style={{flex: 1}} pointerEvents="none" />
        {salon && <><Round icon="share" label="Share" onPress={() => {Share.share({message: `${salon.name} on SalonGo\nhttps://mysalongo.in/salon/${salon.slug}`}).catch(() => {});}} /><Heart salon={salon} /></>}
      </View>
      {items.length > 0 && <View style={{position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: c.card, borderTopLeftRadius: 24, borderTopRightRadius: 24, borderWidth: 1, borderBottomWidth: 0, borderColor: c.line, padding: edge, paddingTop: 14, paddingBottom: Math.max(bottom, 14)}}>
        <View style={{flex: 1}}><T v="small">{items.length === 1 ? '1 service' : `${items.length} services`}</T><T v="head" style={{fontSize: 22, lineHeight: 28}}>{rupees(total(items))}</T></View>
        <Button title="Choose time" onPress={next} style={{paddingHorizontal: 30}} />
      </View>}
    </View>
  );
}
