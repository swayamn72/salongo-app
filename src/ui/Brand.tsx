import {Image} from 'expo-image';
import {View} from 'react-native';
import Svg, {Path} from 'react-native-svg';
import {useColors} from './theme';

/** The gold and silver logo needs a dark backing, or its silver half fades. */
export function Badge({size}: {size: number}) {
  const c = useColors();
  return (
    <View accessible accessibilityRole="image" accessibilityLabel="SalonGo" style={{width: size, height: size, borderRadius: size * 0.3, borderCurve: 'continuous', backgroundColor: c.deep, alignItems: 'center', justifyContent: 'center'}}>
      <Image source={require('@assets/mark.png')} style={{width: size * 0.72, height: size * 0.72}} contentFit="contain" accessible={false} />
    </View>
  );
}
export function Wordmark({width}: {width: number}) {
  const c = useColors();
  return <Image source={require('@assets/word.png')} tintColor={c.text} style={{width, height: width * (123 / 700)}} contentFit="contain" accessible={false} />;
}
/** Scissors and comb on a soft violet shape. */
export function Tools({size}: {size: number}) {
  const c = useColors();
  return (
    <View pointerEvents="none" style={{width: size, height: size, alignItems: 'center', justifyContent: 'center'}}>
      <Svg width={size} height={size} viewBox="0 0 100 100" style={{position: 'absolute'}}><Path d="M22 10C40-4 74 2 84 20s2 26 10 42-8 36-32 37S34 88 18 78-4 48 6 34 8 21 22 10Z" fill={c.blob} opacity={0.75} /></Svg>
      <Image source={require('@assets/tools.png')} style={{width: size * 0.8, height: size * 0.8}} contentFit="contain" accessible={false} />
    </View>
  );
}
