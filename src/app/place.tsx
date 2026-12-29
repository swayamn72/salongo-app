import {router} from 'expo-router';
import {useState} from 'react';
import {Linking, ScrollView, View} from 'react-native';
import {locate, setPlace} from '@/lib/prefs';
import {place, useCities, type Place} from '@/lib/queries';
import {Icon} from '@/ui/Icon';
import {Bone, Button, Problem, T, Tap} from '@/ui/kit';
import {useColors} from '@/ui/theme';

export default function PlaceSheet() {
  const c = useColors();
  const at = place.useValue();
  const cities = useCities();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const [blocked, setBlocked] = useState(false);
  const choose = (next: Place) => {setPlace(next); router.back();};
  const here = async () => {
    setBusy(true);
    setProblem('');
    const result = await locate();
    setBusy(false);
    setBlocked(!!result.blocked);
    if (result.problem) setProblem(result.problem);
    else router.back();
  };
  return (
    <ScrollView contentContainerStyle={{padding: 22, paddingTop: 30, gap: 14}}>
      <T v="title" accessibilityRole="header">Where are you looking?</T>
      <Button title="Use my location" icon="target" busy={busy} onPress={here} />
      <Problem text={problem} />
      {blocked && <Button kind="outline" small title="Open settings" onPress={() => Linking.openSettings()} />}
      <View>
        {[{label: 'All areas'} as Place, ...(cities.data ?? []).map(city => ({label: city, city}))].map(p => (
          <Tap key={p.label} accessibilityLabel={p.label} accessibilityState={{selected: at.label === p.label}} onPress={() => choose(p)} style={{minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: 1, borderColor: c.line}}>
            <Icon name="pin" size={20} tint={c.muted} /><T style={{flex: 1}}>{p.label}</T>{at.label === p.label && <Icon name="check" tint={c.accent} />}
          </Tap>
        ))}
        {cities.isPending && <Bone height={54} style={{marginTop: 8}} />}
      </View>
    </ScrollView>
  );
}
