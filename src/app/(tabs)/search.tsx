import {useQuery} from '@tanstack/react-query';
import {FlashList} from '@shopify/flash-list';
import {router} from 'expo-router';
import {useDeferredValue, useEffect, useState} from 'react';
import {Keyboard, ScrollView, TextInput, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {get} from '@/lib/api';
import {count, filters, text} from '@/lib/filters';
import {useCategories, useSalons} from '@/lib/queries';
import {minimise} from '@/lib/visit';
import {Page} from '@/ui/Glass';
import {Icon} from '@/ui/Icon';
import {Bone, Chip, Failed, Notice, T, Tap} from '@/ui/kit';
import {SalonRow} from '@/ui/salons';
import {edge, font, useColors} from '@/ui/theme';
import {Visit} from '@/ui/Visit';

type Hint = {type: 'salon' | 'area' | 'service'; id?: string; name?: string; city?: string; matchedTerm: string};
function useSettled(value: string) {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value.trim()), 250);
    return () => clearTimeout(timer);
  }, [value]);
  return settled;
}

export default function Search() {
  const c = useColors();
  const {top} = useSafeAreaInsets();
  const f = filters.useValue();
  const chosen = text.useValue();
  const [typed, setTyped] = useState(chosen);
  const [typing, setTyping] = useState(false);
  // Another screen can ask for a search.
  const [asked, setAsked] = useState(chosen);
  if (asked !== chosen) {setAsked(chosen); setTyped(chosen); setTyping(false);}
  const settled = useSettled(typed);
  const categories = useCategories().data ?? [];
  const hints = useQuery({queryKey: ['hints', settled], enabled: typing && settled.length > 1, queryFn: () => get<{suggestions: Hint[]}>(`/api/user/salons/suggest?q=${encodeURIComponent(settled)}`).then(d => d.suggestions)});
  const list = useSalons({...f, search: chosen});
  const salons = useDeferredValue(list.data?.pages.flatMap(p => p.salons) ?? []);
  const total = list.data?.pages[0].total;
  const search = (value: string) => {
    setTyped(value);
    text.set(value.trim());
    setTyping(false);
    Keyboard.dismiss();
  };
  const active = count(f);
  const quick = (key: keyof typeof f, value: any, label: string) => <Chip label={label} on={f[key] === value} onPress={() => filters.set({...f, [key]: f[key] === value ? undefined : value})} />;
  return (
    <Page style={{paddingTop: top + 6}}>
      <View style={{flexDirection: 'row', alignItems: 'center', gap: 10, marginHorizontal: edge}}>
      <View style={{flex: 1, minHeight: 54, borderRadius: 27, borderWidth: 1, borderColor: typing ? c.accent : c.field, backgroundColor: c.card, flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 16}}>
        <Icon name="search" tint={c.accent} />
        <TextInput value={typed} onChangeText={v => {setTyped(v); setTyping(true);}} onFocus={() => {setTyping(true); minimise();}} onSubmitEditing={() => search(typed)} returnKeyType="search" autoCorrect={false}
          accessibilityLabel="Search salons or services" placeholder="Search salons or services" placeholderTextColor={c.muted} selectionColor={c.accent} maxFontSizeMultiplier={1.3} style={{flex: 1, minHeight: 52, color: c.text, fontFamily: font.body, fontSize: 17}} />
        {(typed || typing) ? <Tap accessibilityLabel="Clear search" onPress={() => search('')} style={{width: 48, height: 52, alignItems: 'center', justifyContent: 'center'}}><Icon name="close" size={20} /></Tap> : null}
      </View>
      <Tap accessibilityLabel="Map" onPress={() => router.push('/map')} style={{width: 54, height: 54, borderRadius: 27, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center'}}><Icon name="map" tint={c.onAccent} /></Tap>
      </View>
      {typing && settled.length > 1 ? (
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{padding: edge, paddingBottom: 120}}>
          {(hints.data ?? []).map(h => (
            <Tap key={h.type + (h.id ?? h.matchedTerm)} accessibilityLabel={h.name ?? h.matchedTerm} style={{minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 14, borderBottomWidth: 1, borderColor: c.line}}
              onPress={() => {if (h.type === 'salon' && h.id) {Keyboard.dismiss(); router.push({pathname: '/salon/[id]', params: {id: h.id}});} else search(h.matchedTerm);}}>
              <Icon name={h.type === 'area' ? 'pin' : h.type === 'salon' ? 'heart' : 'search'} size={20} tint={c.muted} />
              <View style={{flex: 1}}><T numberOfLines={1}>{h.name ?? h.matchedTerm}</T><T v="small">{h.type === 'salon' ? h.city || 'Salon' : h.type === 'area' ? 'Area' : 'Service'}</T></View>
            </Tap>
          ))}
          <Tap accessibilityLabel={`Search for ${settled}`} onPress={() => search(typed)} style={{minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 14}}>
            <Icon name="search" size={20} tint={c.accent} /><T tint={c.accent} style={{fontFamily: font.semi}}>Search for “{settled}”</T>
          </Tap>
        </ScrollView>
      ) : (
        <FlashList data={salons} keyExtractor={s => s.id} keyboardDismissMode="on-drag" contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{paddingBottom: 110}}
          onEndReached={() => {if (list.hasNextPage && !list.isFetchingNextPage) list.fetchNextPage();}}
          ListHeaderComponent={<View style={{gap: 14, paddingVertical: 14}}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap: 8, paddingHorizontal: edge}}>
              <Chip icon="filter" label={active ? `Filters (${active})` : 'Filters'} on={active > 0} onPress={() => router.push('/filters')} />
              {quick('maxPrice', 1500, 'Under ₹1,500')}{quick('rating', 4.5, '4.5+')}{quick('sort', 'discount', 'Best offers')}
            </ScrollView>
            {!chosen && categories.length > 0 && <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap: 8, paddingHorizontal: edge}}>
              {categories.map(name => <Chip key={name} label={name} on={f.category === name} onPress={() => filters.set({...f, category: f.category === name ? undefined : name})} />)}
            </ScrollView>}
            {total !== undefined && <T v="title" accessibilityRole="header" style={{paddingHorizontal: edge}}>{total === 1 ? '1 salon' : `${total} salons`}</T>}
          </View>}
          renderItem={({item}) => <View style={{paddingHorizontal: edge, paddingBottom: 12}}><SalonRow salon={item} /></View>}
          ListEmptyComponent={list.isPending ? <View style={{paddingHorizontal: edge, gap: 12}}>{[0, 1, 2, 3].map(i => <Bone key={i} height={136} />)}</View>
            : list.isError ? <Failed error={list.error} retry={list.refetch} />
            : <Notice icon="search" title="Nothing matches" text="Try a different word or fewer filters." action="Clear everything" onPress={() => {filters.set({}); search('');}} />} />
      )}
      <Visit />
    </Page>
  );
}
