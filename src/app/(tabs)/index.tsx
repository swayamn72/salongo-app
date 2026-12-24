import {FlashList} from '@shopify/flash-list';
import {Image} from 'expo-image';
import {router} from 'expo-router';
import {useState} from 'react';
import {ScrollView, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {clock, day, slotTime} from '@/lib/format';
import {client, place, useBookings, useLooks, useNotes, useSalons, useTrending} from '@/lib/queries';
import {isUpcoming} from '@/lib/status';
import {Icon} from '@/ui/Icon';
import {Bone, Chip, Failed, Notice, T, Tap, usePull} from '@/ui/kit';
import {SalonCard} from '@/ui/salons';
import {edge, font, useColors} from '@/ui/theme';

const genders = [['All', ''], ['Women', 'women'], ['Men', 'men'], ['Kids', 'child'], ['Unisex', 'unisex']] as const;

function Upcoming() {
  const c = useColors();
  const next = useBookings().data?.filter(isUpcoming).sort((a, b) => slotTime(a.date, a.timeSlot) - slotTime(b.date, b.timeSlot))[0];
  if (!next) return null;
  const pay = next.status === 'pending';
  return (
    <Tap accessibilityLabel={`${pay ? 'Payment pending' : 'Upcoming'}, ${next.salonName}, ${day(next.date)} ${clock(next.timeSlot)}`} onPress={() => router.push({pathname: '/booking/[id]', params: {id: next.id}})}
      style={{flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, borderRadius: 20, borderCurve: 'continuous', backgroundColor: c.card, borderWidth: 1, borderColor: c.line}}>
      <View style={{width: 54, height: 54, borderRadius: 14, backgroundColor: c.tint, alignItems: 'center', justifyContent: 'center'}}><Icon name={pay ? 'clock' : 'calendar'} size={26} tint={c.rose} /></View>
      <View style={{flex: 1, gap: 1}}>
        <T v="small" tint={pay ? c.wait : c.rose} style={{fontFamily: font.semi}}>{pay ? 'Payment pending' : 'Upcoming'}</T>
        <T v="name" numberOfLines={1}>{next.salonName}</T>
        <T v="small">{day(next.date)}, {clock(next.timeSlot)}</T>
      </View>
      <Icon name="right" size={20} tint={c.faint} />
    </Tap>
  );
}

function TryOn() {
  const c = useColors();
  const looks = useLooks().data;
  if (!looks || looks.ready === false) return null;
  return (
    <Tap accessibilityLabel="Try a hairstyle on your photo" onPress={() => router.push('/try-on')}
      style={{marginHorizontal: edge, flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, borderRadius: 20, borderCurve: 'continuous', backgroundColor: c.tint}}>
      <Icon name="scissors" size={26} tint={c.rose} />
      <View style={{flex: 1, gap: 1}}><T v="strong">Try a hairstyle</T><T v="small">See a new cut on your own photo</T></View>
      <Icon name="right" size={20} tint={c.rose} />
    </Tap>
  );
}

export default function Home() {
  const c = useColors();
  const {top} = useSafeAreaInsets();
  const at = place.useValue();
  const [gender, setGender] = useState('');
  const list = useSalons({gender});
  const trending = useTrending().data ?? [];
  const unread = useNotes().data?.some(n => !n.read);
  const refresh = usePull(() => client.invalidateQueries());
  const salons = list.data?.pages.flatMap(p => p.salons) ?? [];

  const header = (
    <View style={{gap: 16, paddingBottom: 14}}>
      <View style={{flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: edge}}>
        <Image source={require('@assets/logo.png')} style={{width: 46, height: 46}} contentFit="contain" accessibilityLabel="SalonGo" />
        <Tap accessibilityLabel={`Area: ${at.label}. Change`} onPress={() => router.push('/place')} style={{flex: 1, minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 4}}>
          <T v="strong" numberOfLines={1} style={{flexShrink: 1}}>{at.label}</T><Icon name="down" size={18} />
        </Tap>
        <Tap hitSlop={4} accessibilityLabel={unread ? 'Notifications, some unread' : 'Notifications'} onPress={() => router.push('/account/notes')} style={{width: 44, height: 44, alignItems: 'center', justifyContent: 'center'}}>
          <Icon name="bell" size={25} />
          {unread && <View style={{position: 'absolute', top: 9, right: 10, width: 10, height: 10, borderRadius: 5, backgroundColor: c.rose, borderWidth: 1.5, borderColor: c.bg}} />}
        </Tap>
      </View>
      <Tap accessibilityLabel="Search salons or services" accessibilityRole="search" onPress={() => router.navigate('/search')}
        style={{marginHorizontal: edge, minHeight: 54, borderRadius: 16, borderCurve: 'continuous', borderWidth: 1, borderColor: c.field, backgroundColor: c.card, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16}}>
        <Icon name="search" /><T tint={c.muted}>Search salons or services</T>
      </Tap>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap: 8, paddingHorizontal: edge}}>
        {genders.map(([label, value]) => <Chip key={label} label={label} on={gender === value} onPress={() => setGender(value)} />)}
      </ScrollView>
      <View style={{paddingHorizontal: edge}}><Upcoming /></View>
      <TryOn />
      {trending.length > 1 && !gender && <View style={{gap: 12}}>
        <T v="title" accessibilityRole="header" style={{paddingHorizontal: edge}}>Popular this week</T>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap: 12, paddingHorizontal: edge}}>
          {trending.map(s => <SalonCard key={s.id} salon={s} width={264} />)}
        </ScrollView>
      </View>}
      <T v="title" accessibilityRole="header" style={{paddingHorizontal: edge}}>{at.lat ? 'Near you' : at.city ? `Salons in ${at.city}` : 'All salons'}</T>
    </View>
  );
  return (
    <View style={{flex: 1, paddingTop: top, backgroundColor: c.bg}}>
      <FlashList data={salons} keyExtractor={s => s.id} refreshControl={refresh} ListHeaderComponent={header} contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{paddingTop: 6, paddingBottom: 110}} onEndReached={() => {if (list.hasNextPage && !list.isFetchingNextPage) list.fetchNextPage();}}
        renderItem={({item}) => <View style={{paddingHorizontal: edge, paddingBottom: 14}}><SalonCard salon={item} /></View>}
        ListEmptyComponent={list.isPending ? <View style={{paddingHorizontal: edge, gap: 14}}><Bone height={270} /><Bone height={270} /></View>
          : list.isError ? <Failed error={list.error} retry={list.refetch} />
          : <Notice icon="pin" title="No salons here yet" text="Try another area, or look at every salon." action="Change area" onPress={() => router.push('/place')} />} />
    </View>
  );
}
