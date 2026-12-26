import {useState} from 'react';
import {View} from 'react-native';
import Svg, {Circle} from 'react-native-svg';
import {Tap} from './kit';
import {area, Pin, type PinsProps} from './Pins.shared';
import {useColors} from './theme';

/** Android's street map needs a Google key, so until there is one the salons are placed to scale without streets. */
export function Pins({spots, me, chosen, onChoose, bottom}: PinsProps) {
  const c = useColors();
  const [size, setSize] = useState({width: 0, height: 0});
  const [view] = useState(() => area({spots, me, chosen}));
  // One scale for both directions, so distances look right.
  const height = Math.max(1, size.height - 130 - bottom);
  const scale = Math.min((size.width - 60) / (view.longitudeDelta * Math.cos(view.latitude * Math.PI / 180)), height / view.latitudeDelta);
  const at = (lat: number, lng: number) => ({left: size.width / 2 + (lng - view.longitude) * Math.cos(view.latitude * Math.PI / 180) * scale, top: 110 + height / 2 - (lat - view.latitude) * scale});
  const home = me && at(me.lat, me.lng);
  const middle = home ?? {left: size.width / 2, top: 110 + height / 2};
  return (
    <View onLayout={e => setSize(e.nativeEvent.layout)} style={{position: 'absolute', inset: 0, overflow: 'hidden', backgroundColor: c.tint}}>
      {size.width > 0 && <>
        <Svg width={size.width} height={size.height} style={{position: 'absolute'}}>{[2, 5, 10].map(km => <Circle key={km} cx={middle.left} cy={middle.top} r={km / 111 * scale} fill={c.card} fillOpacity={0.35} stroke={c.field} strokeDasharray="4 6" />)}</Svg>
        {home && <View style={{position: 'absolute', left: home.left - 10, top: home.top - 10, width: 20, height: 20, borderRadius: 10, backgroundColor: '#2F7BF6', borderWidth: 3, borderColor: '#fff'}} />}
        {[...spots].sort((a, b) => Number(a.id === chosen) - Number(b.id === chosen)).map(s => {
          const p = at(s.latitude, s.longitude);
          return <Tap key={s.id} hitSlop={6} accessibilityLabel={s.name} accessibilityState={{selected: s.id === chosen}} onPress={() => onChoose(s.id)} style={{position: 'absolute', left: p.left - 32, top: p.top - 42, width: 64, height: 46, alignItems: 'center', justifyContent: 'flex-end'}}><Pin salon={s} on={s.id === chosen} /></Tap>;
        })}
      </>}
    </View>
  );
}
