import * as Location from 'expo-location';
import {router} from 'expo-router';
import {useState} from 'react';
import {Linking, ScrollView, View} from 'react-native';
import {client, place, useCities, type Place} from '@/lib/queries';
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
  const choose = (next: Place) => {
    place.set(next);
    client.invalidateQueries({queryKey: ['salons']});
    router.back();
  };
  const locate = async () => {
    setBusy(true);
    setProblem('');
    try {
      const {granted, canAskAgain} = await Location.requestForegroundPermissionsAsync();
      if (!granted) {
        setBlocked(!canAskAgain);
        setProblem('Location is off for SalonGo. You can still pick a city below.');
        return;
      }
      const {coords} = await Location.getCurrentPositionAsync({accuracy: Location.Accuracy.Balanced});
      const [found] = await Location.reverseGeocodeAsync(coords).catch(() => []);
      const label = [found?.district || found?.subregion, found?.city].filter((x, i, all) => x && all.indexOf(x) === i).join(', ') || 'Near you';
      choose({label, lat: Number(coords.latitude.toFixed(3)), lng: Number(coords.longitude.toFixed(3))});
    } catch {
      setProblem('Your location could not be found. Please pick a city.');
    } finally {setBusy(false);}
  };
  return (
    <ScrollView contentContainerStyle={{padding: 22, paddingTop: 30, gap: 14}}>
      <T v="title" accessibilityRole="header">Where are you looking?</T>
      <Button title="Use my location" icon="target" busy={busy} onPress={locate} />
      <Problem text={problem} />
      {blocked && <Button kind="outline" small title="Open settings" onPress={() => Linking.openSettings()} />}
      <View>
        {[{label: 'All areas'} as Place, ...(cities.data ?? []).map(city => ({label: city, city}))].map(p => (
          <Tap key={p.label} accessibilityLabel={p.label} accessibilityState={{selected: at.label === p.label}} onPress={() => choose(p)} style={{minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: 1, borderColor: c.line}}>
            <Icon name="pin" size={20} tint={c.muted} /><T style={{flex: 1}}>{p.label}</T>{at.label === p.label && <Icon name="check" tint={c.rose} />}
          </Tap>
        ))}
        {cities.isPending && <Bone height={54} style={{marginTop: 8}} />}
      </View>
    </ScrollView>
  );
}
