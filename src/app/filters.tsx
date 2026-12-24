import {router} from 'expo-router';
import {useState, type ReactNode} from 'react';
import {ScrollView, View} from 'react-native';
import {filters} from '@/lib/filters';
import {rupees} from '@/lib/format';
import {place, useCategories} from '@/lib/queries';
import {Button, Chip, T} from '@/ui/kit';

const Group = ({title, children}: {title: string; children: ReactNode}) =>
  <View style={{gap: 10}}><T v="head" accessibilityRole="header">{title}</T><View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}>{children}</View></View>;

export default function FiltersSheet() {
  const [f, setF] = useState(filters.get());
  const near = !!place.useValue().lat;
  const categories = useCategories().data ?? [];
  const chip = (key: keyof typeof f, value: any, label: string) => <Chip key={label} label={label} on={f[key] === value} onPress={() => setF({...f, [key]: f[key] === value ? undefined : value})} />;
  return (
    <ScrollView contentContainerStyle={{padding: 22, paddingTop: 30, gap: 24}}>
      <T v="title" accessibilityRole="header">Filters</T>
      <Group title="Sort by">{chip('sort', undefined, 'Rating')}{near && chip('sort', 'distance', 'Distance')}{chip('sort', 'price_asc', 'Lowest price')}{chip('sort', 'price_desc', 'Highest price')}{chip('sort', 'discount', 'Best offers')}</Group>
      <Group title="For">{[['Women', 'women'], ['Men', 'men'], ['Kids', 'child'], ['Unisex', 'unisex']].map(([label, value]) => chip('gender', value, label))}</Group>
      {near && <Group title="Distance">{[2, 5, 10].map(km => chip('maxDistance', km, `Within ${km} km`))}</Group>}
      <Group title="Starting price">{[500, 1000, 1500, 3000].map(n => chip('maxPrice', n, `Under ${rupees(n)}`))}</Group>
      <Group title="Rating">{[4.5, 4, 3.5].map(n => chip('rating', n, `${n}+`))}</Group>
      {categories.length > 0 && <Group title="Service">{categories.map(name => chip('category', name, name))}</Group>}
      <View style={{gap: 6}}>
        <Button title="Show salons" onPress={() => {filters.set(f); router.back();}} />
        <Button kind="text" title="Clear all" onPress={() => setF({})} />
      </View>
    </ScrollView>
  );
}
