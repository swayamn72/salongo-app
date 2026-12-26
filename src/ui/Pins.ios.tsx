import {useEffect, useRef} from 'react';
import {StyleSheet} from 'react-native';
import MapView, {Marker} from 'react-native-maps';
import {area, Pin, type PinsProps} from './Pins.shared';
import {useDark} from './theme';

/** Apple Maps, which needs no key. */
export function Pins({spots, me, chosen, onChoose, bottom}: PinsProps) {
  const dark = useDark();
  const map = useRef<MapView>(null);
  const shown = useRef(chosen);
  useEffect(() => {
    if (shown.current === chosen) return;
    shown.current = chosen;
    const s = spots.find(x => x.id === chosen);
    if (s) map.current?.animateToRegion({latitude: s.latitude, longitude: s.longitude, latitudeDelta: 0.05, longitudeDelta: 0.05}, 350);
  }, [chosen, spots]);
  return (
    <MapView ref={map} mapType="mutedStandard" style={StyleSheet.absoluteFill} initialRegion={area({spots, me, chosen})} showsUserLocation={!!me} showsPointsOfInterests={false} showsCompass={false} userInterfaceStyle={dark ? 'dark' : 'light'} mapPadding={{top: 70, left: 0, right: 0, bottom}}>
      {spots.map(s => <Marker key={s.id} identifier={s.id} coordinate={s} anchor={{x: 0.5, y: 1}} centerOffset={{x: 0, y: -20}} zIndex={s.id === chosen ? 2 : 1} accessibilityLabel={s.name} onPress={() => onChoose(s.id)}><Pin salon={s} on={s.id === chosen} /></Marker>)}
    </MapView>
  );
}
