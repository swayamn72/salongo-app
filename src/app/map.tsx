import {router} from 'expo-router';
import {useRef, useState} from 'react';
import {FlatList, useWindowDimensions, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {haptic} from '@/lib/haptics';
import {place, useSalons} from '@/lib/queries';
import {Icon} from '@/ui/Icon';
import {Failed, Notice, T, Tap} from '@/ui/kit';
import {Pins} from '@/ui/Pins';
import type {Spot} from '@/ui/Pins.shared';
import {SalonRow} from '@/ui/salons';
import {edge, font, useColors} from '@/ui/theme';

export default function MapScreen() {
  const c = useColors();
  const {top, bottom} = useSafeAreaInsets();
  const {width} = useWindowDimensions();
  const at = place.useValue();
  const [deals, setDeals] = useState(false);
  const [picked, setPicked] = useState('');
  const cards = useRef<FlatList<Spot>>(null);
  const q = useSalons({sort: at.lat ? 'distance' : undefined});
  const all = (q.data?.pages.flatMap(p => p.salons) ?? []).filter((s): s is Spot => !!s.latitude && !!s.longitude);
  const spots = deals ? all.filter(s => s.activeDiscount?.percentage) : all;
  const chosen = spots.some(s => s.id === picked) ? picked : spots[0]?.id;
  const card = width - edge * 2 - 14;
  const choose = (id: string) => {
    haptic.select();
    setPicked(id);
    cards.current?.scrollToOffset({offset: spots.findIndex(s => s.id === id) * (card + 10), animated: true});
  };
  const me = at.lat && at.lng ? {lat: at.lat, lng: at.lng} : undefined;
  return (
    <View style={{flex: 1, backgroundColor: c.tint}}>
      {spots.length > 0 && <Pins key={`${at.label}${deals}`} spots={spots} me={me} chosen={chosen} onChoose={choose} bottom={bottom + 160} />}
      <View pointerEvents="box-none" style={{position: 'absolute', top: top + 8, left: edge, right: edge, flexDirection: 'row', gap: 10}}>
        <Tap accessibilityLabel="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} style={{width: 48, height: 48, borderRadius: 24, backgroundColor: c.solid, borderWidth: 1, borderColor: c.line, alignItems: 'center', justifyContent: 'center'}}><Icon name="left" /></Tap>
        <Tap accessibilityLabel={`Area: ${at.label}. Change`} onPress={() => router.push('/place')} style={{flex: 1, height: 48, borderRadius: 24, backgroundColor: c.solid, borderWidth: 1, borderColor: c.line, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16}}>
          <Icon name="pin" size={19} tint={c.accent} /><T numberOfLines={1} style={{flex: 1, fontFamily: font.medium}}>{at.label}</T><Icon name="down" size={18} tint={c.muted} />
        </Tap>
        <Tap accessibilityLabel="Offers only" accessibilityState={{selected: deals}} onPress={() => {haptic.select(); setDeals(!deals); setPicked(''); cards.current?.scrollToOffset({offset: 0, animated: false});}}
          style={{height: 48, borderRadius: 24, backgroundColor: deals ? c.accent : c.solid, borderWidth: 1, borderColor: deals ? c.accent : c.line, flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 16}}>
          <Icon name="tag" size={18} tint={deals ? c.onAccent : c.accent} /><T tint={deals ? c.onAccent : c.text} style={{fontFamily: font.medium}}>Offers</T>
        </Tap>
      </View>
      {!spots.length && <View style={{flex: 1, justifyContent: 'center'}}>{q.isError ? <Failed error={q.error} retry={q.refetch} /> : q.isPending ? null : <Notice icon="pin" title="No salons to show" text="Try another area." action="Change area" onPress={() => router.push('/place')} />}</View>}
      <FlatList ref={cards} horizontal data={spots} keyExtractor={s => s.id} showsHorizontalScrollIndicator={false} decelerationRate="fast" snapToInterval={card + 10} getItemLayout={(_, index) => ({index, length: card + 10, offset: (card + 10) * index})}
        style={{position: 'absolute', left: 0, right: 0, bottom: Math.max(bottom, 14) + 4, flexGrow: 0}} contentContainerStyle={{gap: 10, paddingHorizontal: edge}}
        onMomentumScrollEnd={e => {const s = spots[Math.round(e.nativeEvent.contentOffset.x / (card + 10))]; if (s && s.id !== chosen) {haptic.select(); setPicked(s.id);}}}
        renderItem={({item}) => <SalonRow salon={item} width={card} solid />} />
    </View>
  );
}
