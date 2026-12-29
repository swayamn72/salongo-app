import {BlurView} from 'expo-blur';
import {GlassView, isGlassEffectAPIAvailable, isLiquidGlassAvailable} from 'expo-glass-effect';
import {useId, type ReactNode} from 'react';
import {Platform, StyleSheet, View, type StyleProp, type ViewStyle} from 'react-native';
import Svg, {Defs, RadialGradient, Rect, Stop} from 'react-native-svg';
import {useColors, useDark} from './theme';

// Eased, because a straight fade leaves visible bands where two glows meet.
const fade = [[0, 1], [0.2, 0.9], [0.4, 0.65], [0.6, 0.35], [0.8, 0.1], [1, 0]];
/** Soft colour behind the glass. A page with a title bar keeps its top plain, so the bar has no visible edge. */
export function Glow({plain, height}: {plain?: boolean; height?: number}) {
  const c = useColors();
  const id = useId().replace(/\W/g, '');
  const spots = [...(plain ? [['50%', '45%', '75%', '32%', c.glowB, 0.55] as const] : [['6%', '0%', '90%', '50%', c.glowA, 1] as const, ['98%', '6%', '90%', '50%', c.glowB, 1] as const]), // With a set height the page goes on below, so nothing may touch the bottom edge.
    ...(height ? [] : [['80%', '104%', '80%', '34%', c.glowA, 1] as const])];
  return (
    <View pointerEvents="none" style={{position: 'absolute', top: 0, left: 0, right: 0, height: height ?? '100%'}}>
      <Svg width="100%" height="100%">
        <Defs>{spots.map(([cx, cy, rx, ry, colour, strength], i) => <RadialGradient key={i} id={`${id}${i}`} cx={cx} cy={cy} rx={rx} ry={ry}>
          {fade.map(([at, left]) => <Stop key={at} offset={at} stopColor={colour} stopOpacity={c.glow * strength * left} />)}</RadialGradient>)}</Defs>
        {spots.map((_, i) => <Rect key={i} width="100%" height="100%" fill={`url(#${id}${i})`} />)}
      </Svg>
    </View>
  );
}
export function Page({children, plain, style}: {children: ReactNode; plain?: boolean; style?: StyleProp<ViewStyle>}) {
  const c = useColors();
  return <View style={{flex: 1, backgroundColor: c.bg}}><Glow plain={plain} /><View style={[{flex: 1}, style]}>{children}</View></View>;
}

// The same material as the iPhone's own tab bar, from iOS 26 on.
const liquid = Platform.OS === 'ios' && isLiquidGlassAvailable() && isGlassEffectAPIAvailable();
/** Glass for things that float over a page: Apple's own where there is one, else frosted. Android has no cheap blur, so it gets a solid colour. */
export function Float({children, style}: {children: ReactNode; style?: StyleProp<ViewStyle>}) {
  const c = useColors();
  const dark = useDark();
  if (liquid) return (
    <View style={style}>
      <GlassView colorScheme={dark ? 'dark' : 'light'} style={[StyleSheet.absoluteFill, {borderRadius: 32, borderCurve: 'continuous'}]} />
      {children}
    </View>
  );
  return (
    <View style={[{borderRadius: 32, borderCurve: 'continuous', boxShadow: '0 10px 26px rgba(20,8,34,0.22)'}, style]}>
      <View style={[StyleSheet.absoluteFill, {borderRadius: 32, borderCurve: 'continuous', overflow: 'hidden', borderWidth: 1, borderColor: dark ? c.line : '#FFFFFF', backgroundColor: Platform.OS === 'android' ? c.solid : undefined}]}>
        {Platform.OS !== 'android' && <BlurView intensity={60} tint={dark ? 'dark' : 'light'} style={[StyleSheet.absoluteFill, {backgroundColor: c.bar}]} />}
      </View>
      {children}
    </View>
  );
}
