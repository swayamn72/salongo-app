import {Redirect, router} from 'expo-router';
import {useState} from 'react';
import {ScrollView, useWindowDimensions, View} from 'react-native';
import Animated, {FadeInDown} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {filters, text} from '@/lib/filters';
import {haptic} from '@/lib/haptics';
import {explore, exploreService, kinds} from '@/lib/kinds';
import {picks, welcomed} from '@/lib/prefs';
import {client, place, useBookings, useCategories, useLooks, useMe, useNotes, useSalons, useTopServices} from '@/lib/queries';
import type {Salon} from '@/lib/types';
import {Badge, Tools} from '@/ui/Brand';
import {Page} from '@/ui/Glass';
import {Icon} from '@/ui/Icon';
import {Bone, Failed, Notice, Section, T, Tap, usePull} from '@/ui/kit';
import {BookAgain, OfferBanner, SalonCard, visited} from '@/ui/salons';
import {ServicePill} from '@/ui/Services';
import {Visit} from '@/ui/Visit';
import {move} from '@/ui/motion';
import {edge, font, useColors} from '@/ui/theme';

const seeAll = (next = {}) => {filters.set(next); text.set(''); router.navigate('/search');};

function Offers({salons, near}: {salons: Salon[]; near: boolean}) {
  const c = useColors();
  const {width} = useWindowDimensions();
  const [at, setAt] = useState(0);
  // The next offer peeks in, so it is clear that there are more.
  const card = Math.min(width - edge * 2 - (salons.length > 1 ? 14 : 0), 460);
  return (
    <View style={{gap: 12}}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} decelerationRate="fast" snapToInterval={card + 12} snapToAlignment="start" scrollEventThrottle={32} contentContainerStyle={{gap: 12, paddingHorizontal: edge}}
        onScroll={e => {const now = Math.max(0, Math.min(salons.length - 1, Math.round(e.nativeEvent.contentOffset.x / (card + 12)))); if (now !== at) {setAt(now); haptic.select();}}}>
        {salons.map(s => <OfferBanner key={s.id} salon={s} width={card} near={near} />)}
      </ScrollView>
      {salons.length > 1 && <View accessible={false} style={{flexDirection: 'row', justifyContent: 'center', gap: 7}}>
        {salons.map((s, i) => <View key={s.id} style={{height: 7, width: i === at ? 22 : 7, borderRadius: 4, backgroundColor: i === at ? c.accent : c.field}} />)}
      </View>}
    </View>
  );
}

/** What people book most, in two rows that swipe together. */
function TopServices() {
  const top = useTopServices();
  if (!top.isPending && !top.data?.length) return null;
  const rows = [0, 1].map(row => (top.data ?? []).filter((_, i) => i % 2 === row));
  return (
    <View style={{gap: 12}}>
      <Section title="Top services" action="See all" onPress={() => seeAll()} />
      {top.isPending ? <Bone height={98} style={{marginHorizontal: edge}} /> : <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{paddingHorizontal: edge}}>
        <View style={{gap: 10}}>{rows.map((names, row) => <View key={row} style={{flexDirection: 'row', gap: 10, paddingLeft: row * 22}}>{names.map(name => <ServicePill key={name} name={name} onPress={() => {haptic.select(); exploreService(name);}} />)}</View>)}</View>
      </ScrollView>}
    </View>
  );
}

function TryOn() {
  const c = useColors();
  const looks = useLooks().data;
  if (!looks || looks.ready === false) return null;
  return (
    <Tap accessibilityLabel="Try a hairstyle on your photo" onPress={() => router.push('/try-on')}
      style={{marginHorizontal: edge, flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 20, paddingRight: 8, paddingVertical: 8, borderRadius: 26, borderCurve: 'continuous', backgroundColor: c.tint}}>
      <View style={{flex: 1, gap: 4}}>
        <T style={{fontFamily: font.bold, fontSize: 23, lineHeight: 28}}>Try it before{'\n'}<T style={{fontFamily: font.bold, fontSize: 23, lineHeight: 28}}>you cut it</T></T>
        <T v="small">New hairstyles on your own photo</T>
      </View>
      <Tools size={104} />
    </Tap>
  );
}

export default function Home() {
  const c = useColors();
  const {top} = useSafeAreaInsets();
  const at = place.useValue();
  const seen = welcomed.useValue();
  const liked = picks.useValue();
  const me = useMe().data;
  const bookings = useBookings().data;
  const categories = useCategories().data ?? [];
  const unread = useNotes().data?.some(n => !n.read);
  const near = useSalons({sort: at.lat ? 'distance' : undefined});
  const best = useSalons({sort: 'discount'});
  const refresh = usePull(() => client.invalidateQueries());
  if (!seen) return <Redirect href="/welcome" />;

  const fits = (s: Salon) => Number(kinds.some(k => liked.includes(k.name) && s.serviceCategories?.some(x => k.match.test(x))));
  const found = near.data?.pages[0].salons ?? [];
  const salons = (at.lat ? found : [...found].sort((a, b) => fits(b) - fits(a))).slice(0, 10);
  const deals = (best.data?.pages[0].salons ?? []).filter(s => s.activeDiscount?.percentage);
  const offers = (at.lat ? [...deals].sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999)) : [...deals].sort((a, b) => fits(b) - fits(a))).slice(0, 5);
  const again = visited(bookings);
  const tiles = [...kinds].sort((a, b) => Number(liked.includes(b.name)) - Number(liked.includes(a.name)));
  return (
    <Page style={{paddingTop: top}}>
      <ScrollView refreshControl={refresh} showsVerticalScrollIndicator={false} contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{paddingTop: 6, paddingBottom: 200, gap: 26}}>
        <View style={{gap: 18}}>
          <View style={{flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: edge}}>
            <Badge size={48} />
            <Tap accessibilityLabel={`Area: ${at.label}. Change`} onPress={() => router.push('/place')} style={{flex: 1, minHeight: 46, justifyContent: 'center'}}>
              <T v="small" style={{fontFamily: font.medium}}>{me?.firstName ? `Hi ${me.firstName}` : 'Hi there'}</T>
              <View style={{flexDirection: 'row', alignItems: 'center', gap: 4}}><T numberOfLines={1} style={{flexShrink: 1, fontFamily: font.bold, fontSize: 17}}>{at.label}</T><Icon name="down" size={15} tint={c.muted} /></View>
            </Tap>
            <Tap accessibilityLabel={unread ? 'Notifications, some unread' : 'Notifications'} onPress={() => router.push('/account/notes')} style={{width: 46, height: 46, borderRadius: 23, backgroundColor: c.card, alignItems: 'center', justifyContent: 'center'}}>
              <Icon name="bell" size={23} />
              {unread && <View style={{position: 'absolute', top: 10, right: 11, width: 10, height: 10, borderRadius: 5, backgroundColor: c.accent, borderWidth: 1.5, borderColor: c.solid}} />}
            </Tap>
          </View>
          <View style={{marginHorizontal: edge, flexDirection: 'row', alignItems: 'center', borderRadius: 29, backgroundColor: c.card, borderWidth: 1, borderColor: c.line}}>
            <Tap accessibilityLabel="Search salons or services" accessibilityRole="search" onPress={() => seeAll()} style={{flex: 1, minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 18}}>
              <Icon name="search" tint={c.accent} /><T tint={c.muted} numberOfLines={1}>Search salons or services</T>
            </Tap>
            <Tap accessibilityLabel="Filters" onPress={() => {seeAll(filters.get()); router.push('/filters');}} style={{width: 58, height: 56, alignItems: 'center', justifyContent: 'center'}}><Icon name="filter" tint={c.accent} /></Tap>
          </View>
          <View style={{flexDirection: 'row', gap: 8, paddingHorizontal: edge}}>
            {tiles.map(k => (
              <Tap key={k.name} accessibilityLabel={`${k.name} salons`} onPress={() => {haptic.select(); explore(k, categories);}} style={{flex: 1, alignItems: 'center', gap: 7}}>
                <View style={{alignSelf: 'stretch', height: 62, borderRadius: 20, borderCurve: 'continuous', backgroundColor: c.card, borderWidth: 1, borderColor: c.line, alignItems: 'center', justifyContent: 'center'}}><Icon name={k.icon} size={30} tint={c.accent} weight={1.5} /></View>
                <T v="small" tint={c.text} maxFontSizeMultiplier={1.2} style={{fontFamily: font.medium}}>{k.name}</T>
              </Tap>
            ))}
          </View>
        </View>
        <TopServices />
        {best.isPending ? <Bone height={186} style={{marginHorizontal: edge, borderRadius: 26}} /> : offers.length > 0 && <Animated.View entering={move(FadeInDown.duration(350))}><Offers key={offers.map(s => s.id).join()} salons={offers} near={!!(at.lat || at.city)} /></Animated.View>}
        <View style={{gap: 12}}>
          <Section title={at.lat ? 'Nearby salons' : at.city ? `Salons in ${at.city}` : 'Popular salons'} action="Map" icon="map" onPress={() => router.push('/map')} />
          {near.isPending ? <View style={{paddingHorizontal: edge}}><Bone height={300} /></View> : near.isError ? <Failed error={near.error} retry={near.refetch} />
            : !salons.length ? <Notice icon="pin" title="No salons here yet" text="Try another area, or look at every salon." action="Change area" onPress={() => router.push('/place')} />
            : <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap: 12, paddingHorizontal: edge}}>
              {salons.map(s => <SalonCard key={s.id} salon={s} width={256} />)}
              <Tap accessibilityLabel="See all salons" onPress={() => seeAll()} style={{width: 130, borderRadius: 24, borderCurve: 'continuous', backgroundColor: c.tint, alignItems: 'center', justifyContent: 'center', gap: 10}}><Icon name="next" size={28} tint={c.accent} /><T v="strong" tint={c.accent}>See all</T></Tap>
            </ScrollView>}
        </View>
        {again.length > 0 && <View style={{gap: 12}}><Section title="Book again" /><View style={{paddingHorizontal: edge}}><BookAgain visits={again} /></View></View>}
        <TryOn />
      </ScrollView>
      <Visit />
    </Page>
  );
}
