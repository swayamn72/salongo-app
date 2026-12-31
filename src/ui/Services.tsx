import {Image} from 'expo-image';
import {useState} from 'react';
import {ScrollView, TextInput, View} from 'react-native';
import {comboItem, draft, serviceItem, toggleItem, type Item} from '@/lib/draft';
import {minutes, rupees} from '@/lib/format';
import {haptic} from '@/lib/haptics';
import {iconFor} from '@/lib/kinds';
import type {Salon, Service} from '@/lib/types';
import {Icon} from './Icon';
import {Chip, T, Tap} from './kit';
import {font, useColors} from './theme';

// The website's own service pictures. The first match wins, so "Beard colour" is a beard and "Skin fade" is a haircut.
const pictures: [RegExp, number][] = [
  [/beard|shav|groom/i, require('@assets/services/beard.webp')], [/manicure/i, require('@assets/services/manicure.webp')], [/pedicure/i, require('@assets/services/pedicure.webp')],
  [/make.?up|bridal/i, require('@assets/services/bridal-makeup.webp')], [/keratin|smooth|straight/i, require('@assets/services/keratin.webp')],
  [/balayage|highlight|colou?r|root/i, require('@assets/services/balayage.webp')], [/cut|fade/i, require('@assets/services/haircut.webp')], [/facial|clean.?up/i, require('@assets/services/facial.webp')],
];
export function ServicePill({name, onPress}: {name: string; onPress: () => void}) {
  const c = useColors();
  const picture = pictures.find(([match]) => match.test(name))?.[1];
  return (
    <Tap accessibilityLabel={`${name}, find salons`} onPress={onPress} style={{minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 9, borderRadius: 22, borderWidth: 1, borderColor: c.line, backgroundColor: c.card, paddingLeft: 5, paddingRight: 16}}>
      {picture ? <Image source={picture} style={{width: 34, height: 34, borderRadius: 17}} contentFit="cover" accessible={false} />
        : <View style={{width: 34, height: 34, borderRadius: 17, backgroundColor: c.tint, alignItems: 'center', justifyContent: 'center'}}><Icon name={iconFor(name)} size={19} tint={c.accent} /></View>}
      <T maxFontSizeMultiplier={1.3} style={{fontFamily: font.medium, fontSize: 15}}>{name}</T>
    </Tap>
  );
}

function Pick({item, on, detail, first, onPress}: {item: Item; on: boolean; detail?: string; first: boolean; onPress: () => void}) {
  const c = useColors();
  const cheaper = Math.round(item.price) < item.was;
  return (
    <Tap accessibilityRole="checkbox" aria-checked={on} accessibilityLabel={`${item.name}, ${minutes(item.minutes)}, ${rupees(Math.round(item.price))}`} onPress={() => {haptic.select(); onPress();}}
      style={{minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 11, backgroundColor: on ? c.tint : 'transparent', borderTopWidth: first ? 0 : 1, borderColor: c.line}}>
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

const plain = (v?: string) => (v ?? '').toLowerCase().replace(/\s+/g, '');
const keyOf = (s: Service) => `${plain(s.gender)}|${plain(s.category || 'Other')}`;
const GENDERS = ['Men', 'Women', 'Children', 'Unisex'];
type Group = {key: string; name: string; gender: string; services: Service[]};
/** The same groups as the website: one per category and gender, in the order the salon set in its portal, cheapest service first. */
function grouped(salon: Salon, services: Service[]) {
  const groups = new Map<string, Group>();
  for (const s of services) {
    const key = keyOf(s);
    if (!groups.has(key)) groups.set(key, {key, name: s.category || 'Other', gender: s.gender ?? '', services: []});
    groups.get(key)!.services.push(s);
  }
  const order = (salon.categories ?? []).map(x => `${plain(x.gender)}|${plain(x.name)}`);
  const rank = (g: Group) => (order.includes(g.key) ? order.indexOf(g.key) : order.length);
  return [...groups.values()].sort((a, b) => rank(a) - rank(b)).map(g => ({...g, services: [...g.services].sort((a, b) => a.price - b.price)}));
}

export function Services({salon}: {salon: Salon}) {
  const c = useColors();
  const d = draft.useValue();
  const [gender, setGender] = useState('');
  const [typed, setTyped] = useState('');
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const chosen = d?.salonId === salon.id ? d.items : [];
  const has = (id: string) => chosen.some(i => i.id === id);
  const all = salon.services ?? [];
  const genders = GENDERS.filter(g => all.some(s => s.gender === g));
  const term = plain(typed);
  const groups = grouped(salon, all.filter(s => (!gender || s.gender === gender) && (!term || [s.name, s.description, s.category].some(x => plain(x).includes(term)))));
  const combos = (salon.combos ?? []).filter(x => (!gender || !x.genderTags?.length || x.genderTags.includes(gender)) && (!term || plain(x.name).includes(term)));
  if (!all.length && !salon.combos?.length) return <T v="small" style={{paddingVertical: 24}}>This salon has not added its services yet.</T>;
  const box = {borderRadius: 22, borderCurve: 'continuous', borderWidth: 1, borderColor: c.line, backgroundColor: c.card, overflow: 'hidden'} as const;
  return (
    <View style={{gap: 14}}>
      {all.length > 8 && <View style={{minHeight: 50, borderRadius: 25, borderWidth: 1, borderColor: c.field, backgroundColor: c.card, flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 16}}>
        <Icon name="search" size={20} tint={c.accent} />
        <TextInput value={typed} onChangeText={setTyped} returnKeyType="search" autoCorrect={false} accessibilityLabel="Search services" placeholder={`Search ${all.length} services`} placeholderTextColor={c.muted} selectionColor={c.accent} maxFontSizeMultiplier={1.3}
          style={{flex: 1, minHeight: 48, color: c.text, fontFamily: font.body, fontSize: 16}} />
        {typed ? <Tap accessibilityLabel="Clear search" onPress={() => setTyped('')} style={{width: 48, height: 48, alignItems: 'center', justifyContent: 'center'}}><Icon name="close" size={18} /></Tap> : null}
      </View>}
      {genders.length > 1 && <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap: 8}}>
        {['', ...genders].map(g => <Chip key={g} label={g || 'All'} on={gender === g} onPress={() => setGender(g)} />)}
      </ScrollView>}
      {!groups.length && !combos.length && <T v="small" style={{paddingVertical: 24, textAlign: 'center'}}>No service matches. Try another word.</T>}
      {groups.map(g => {
        const picked = g.services.filter(s => has(s.id)).length;
        // Searching opens every match. Otherwise a category opens when tapped, or when "Book again" chose something in it.
        const open = !!term || (touched[g.key] ?? picked > 0);
        const items = g.services.map(s => ({s, item: serviceItem(s, salon)}));
        const about = [genders.length > 1 && g.gender, g.services.length === 1 ? '1 service' : `${g.services.length} services`, `from ${rupees(Math.round(Math.min(...items.map(x => x.item.price))))}`].filter(Boolean).join(', ');
        return (
          <View key={g.key} style={box}>
            <Tap accessibilityLabel={`${g.name}, ${about}${picked ? `, ${picked} chosen` : ''}`} aria-expanded={open} onPress={() => {haptic.select(); setTouched({...touched, [g.key]: !open});}} style={{minHeight: 72, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12}}>
              <View style={{width: 48, height: 48, borderRadius: 16, borderCurve: 'continuous', backgroundColor: c.tint, alignItems: 'center', justifyContent: 'center'}}><Icon name={iconFor(g.name)} size={26} tint={c.accent} weight={1.5} /></View>
              <View style={{flex: 1, gap: 1}}><T v="head">{g.name}</T><T v="small">{about}</T></View>
              {picked > 0 && <View style={{minWidth: 26, height: 26, borderRadius: 13, paddingHorizontal: 8, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center'}}><T v="small" tint={c.onAccent} maxFontSizeMultiplier={1.1} style={{fontFamily: font.bold}}>{picked}</T></View>}
              <View style={{transform: [{rotate: open ? '180deg' : '0deg'}]}}><Icon name="down" tint={c.muted} /></View>
            </Tap>
            {open && <View style={{borderTopWidth: 1, borderColor: c.line}}>{items.map(({s, item}, i) => <Pick key={s.id} first={!i} item={item} detail={s.description} on={has(s.id)} onPress={() => {setTouched({...touched, [g.key]: true}); toggleItem(salon, item);}} />)}</View>}
          </View>
        );
      })}
      {combos.length > 0 && <><T v="head" accessibilityRole="header" style={{marginTop: 8}}>Packages</T><View style={box}>
        {combos.map((x, i) => {const item = comboItem(x, salon); return <Pick key={x.id} first={!i} item={item} detail={x.services?.map(s => s.name).join(', ')} on={has(x.id)} onPress={() => toggleItem(salon, item)} />;})}</View></>}
    </View>
  );
}
