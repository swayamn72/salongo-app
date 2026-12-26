import {Image} from 'expo-image';
import {forwardRef, useState, type ComponentRef, type ReactElement, type ReactNode} from 'react';
import {
  ActivityIndicator, Pressable, RefreshControl, StyleSheet, Text, TextInput, View,
  type PressableProps, type StyleProp, type TextInputProps, type TextProps, type ViewStyle,
} from 'react-native';
import {haptic} from '@/lib/haptics';
import {Icon, type IconName} from './Icon';
import {edge, font, useColors, useDark} from './theme';

const sizes = {
  body: {fontFamily: font.body, fontSize: 16, lineHeight: 22}, small: {fontFamily: font.body, fontSize: 14, lineHeight: 19},
  strong: {fontFamily: font.semi, fontSize: 16, lineHeight: 22}, head: {fontFamily: font.bold, fontSize: 18, lineHeight: 24},
  name: {fontFamily: font.serif, fontSize: 20, lineHeight: 26}, title: {fontFamily: font.serif, fontSize: 27, lineHeight: 33}, display: {fontFamily: font.serif, fontSize: 34, lineHeight: 41},
} as const;
export function T({v = 'body', tint, style, ...rest}: TextProps & {v?: keyof typeof sizes; tint?: string}) {
  const c = useColors();
  return <Text maxFontSizeMultiplier={1.5} {...rest} style={[sizes[v], {color: tint ?? (v === 'small' ? c.muted : c.text)}, style]} />;
}

/** Everything tappable answers on touch down, before any work starts. */
export function Tap({style, children, ...rest}: Omit<PressableProps, 'style'> & {style?: StyleProp<ViewStyle>}) {
  return (
    <Pressable accessibilityRole="button" {...rest}
      style={({pressed}) => [style, rest.disabled && {opacity: 0.45}, pressed && {opacity: 0.8, transform: [{scale: 0.97}]}]}>
      {children}
    </Pressable>
  );
}

export function Button({title, kind = 'main', busy, icon, onPress, disabled, style, small}: {
  title: string; kind?: 'main' | 'outline' | 'text' | 'danger'; busy?: boolean; icon?: IconName; onPress: () => void; disabled?: boolean; style?: StyleProp<ViewStyle>; small?: boolean;
}) {
  const c = useColors();
  const ink = kind === 'main' ? c.onRose : kind === 'danger' ? c.bad : kind === 'text' ? c.rose : c.text;
  return (
    <Tap accessibilityLabel={title} accessibilityState={{busy, disabled}} disabled={disabled || busy} onPress={() => {haptic.tap(); onPress();}}
      style={[s.button, small && s.smallButton, kind === 'main' && {backgroundColor: c.rose}, kind === 'outline' && {borderWidth: 1, borderColor: c.field, backgroundColor: c.card}, style]}>
      {busy ? <ActivityIndicator color={ink} /> : <>
        {icon && <Icon name={icon} size={20} tint={ink} />}
        <Text maxFontSizeMultiplier={1.3} numberOfLines={1} style={{fontFamily: font.semi, fontSize: small ? 15 : 17, color: ink}}>{title}</Text>
      </>}
    </Tap>
  );
}

export const Field = forwardRef<ComponentRef<typeof TextInput>, TextInputProps & {label: string; before?: string}>(function Field({label, before, style, ...rest}, ref) {
  const c = useColors();
  const dark = useDark();
  const [focus, setFocus] = useState(false);
  return (
    <View style={{gap: 6}}>
      <T v="small" style={{fontFamily: font.medium}}>{label}</T>
      <View style={[s.field, {backgroundColor: c.card, borderColor: focus ? c.rose : c.field}]}>
        {before && <T style={{paddingLeft: 16, paddingRight: 12, borderRightWidth: StyleSheet.hairlineWidth, borderColor: c.field}}>{before}</T>}
        <TextInput ref={ref} accessibilityLabel={label} placeholderTextColor={c.faint} keyboardAppearance={dark ? 'dark' : 'light'} selectionColor={c.rose} maxFontSizeMultiplier={1.3} {...rest}
          onFocus={e => {setFocus(true); rest.onFocus?.(e);}} onBlur={e => {setFocus(false); rest.onBlur?.(e);}} style={[s.input, {color: c.text}, style]} />
      </View>
    </View>
  );
});

export function Chip({on, label, icon, onPress, disabled, style}: {on?: boolean; label: string; icon?: IconName; onPress: () => void; disabled?: boolean; style?: StyleProp<ViewStyle>}) {
  const c = useColors();
  const ink = on ? c.onRose : c.text;
  return (
    <Tap accessibilityLabel={label} accessibilityState={{selected: !!on, disabled}} disabled={disabled} onPress={() => {haptic.select(); onPress();}}
      style={[s.chip, {borderColor: on ? c.rose : c.line, backgroundColor: on ? c.rose : c.card}, style]}>
      {icon && <Icon name={icon} size={18} tint={ink} />}
      <Text maxFontSizeMultiplier={1.3} numberOfLines={1} style={{fontFamily: font.medium, fontSize: 15, color: ink}}>{label}</Text>
    </Tap>
  );
}

export function Card({children, style}: {children: ReactNode; style?: StyleProp<ViewStyle>}) {
  const c = useColors();
  return <View style={[s.card, {backgroundColor: c.card, borderColor: c.line}, style]}>{children}</View>;
}
export function Row({icon, title, value, onPress, last, tint}: {icon?: IconName; title: string; value?: string; onPress: () => void; last?: boolean; tint?: string}) {
  const c = useColors();
  return (
    <Tap accessibilityLabel={value ? `${title}, ${value}` : title} onPress={onPress} style={[s.row, !last && {borderBottomWidth: StyleSheet.hairlineWidth, borderColor: c.line}]}>
      {icon && <Icon name={icon} size={23} tint={tint} />}
      <T tint={tint} style={{flex: 1}}>{title}</T>
      {value ? <T tint={c.muted}>{value}</T> : null}
      <Icon name="right" size={18} tint={c.faint} />
    </Tap>
  );
}
export function Line({gap = 0}: {gap?: number}) {
  const c = useColors();
  return <View style={{height: StyleSheet.hairlineWidth, backgroundColor: c.line, marginVertical: gap}} />;
}
export function Price({label, amount, strong}: {label: string; amount: string; strong?: boolean}) {
  return (
    <View style={{flexDirection: 'row', justifyContent: 'space-between', gap: 12}}>
      <T v={strong ? 'head' : 'body'} style={{flex: 1}}>{label}</T><T v={strong ? 'head' : 'body'}>{amount}</T>
    </View>
  );
}
export function Problem({text}: {text?: string | null}) {
  const c = useColors();
  return text ? <T v="small" tint={c.bad} accessibilityRole="alert" accessibilityLiveRegion="polite">{text}</T> : null;
}
export function Bone({height, style}: {height: number; style?: StyleProp<ViewStyle>}) {
  const c = useColors();
  return <View accessibilityLabel="Loading" style={[{height, borderRadius: 16, backgroundColor: c.line, opacity: 0.6}, style]} />;
}
export function Rating({value, count, size = 15}: {value?: number; count?: number; size?: number}) {
  const c = useColors();
  if (!value) return <T v="small">New</T>;
  return (
    <View accessible accessibilityLabel={`Rated ${value.toFixed(1)}${count ? `, ${count} reviews` : ''}`} style={{flexDirection: 'row', alignItems: 'center', gap: 4}}>
      <Icon name="star" size={size} tint={c.star} fill={c.star} />
      <T style={{fontFamily: font.semi, fontSize: size}}>{value.toFixed(1)}</T>
      {count ? <T v="small" style={{fontSize: size}}>({count})</T> : null}
    </View>
  );
}
export function Tag({label, text, back}: {label: string; text: string; back: string}) {
  return <View style={{alignSelf: 'flex-start', backgroundColor: back, borderRadius: 20, paddingHorizontal: 11, paddingVertical: 4}}><T v="small" tint={text} style={{fontFamily: font.semi}}>{label}</T></View>;
}
export function Photo({uri, style, label}: {uri?: string | null; style?: StyleProp<any>; label?: string}) {
  const c = useColors();
  return (
    <View style={[{backgroundColor: c.tint, overflow: 'hidden', alignItems: 'center', justifyContent: 'center'}, style]}>
      {uri ? <Image source={{uri}} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} accessibilityLabel={label} recyclingKey={uri} />
        : <Image source={require('@assets/mark.png')} style={{width: '42%', height: '42%', opacity: 0.45}} tintColor={c.rose} contentFit="contain" accessible={false} />}
    </View>
  );
}
export function Avatar({name, uri, size, on}: {name?: string; uri?: string | null; size: number; on?: boolean}) {
  const c = useColors();
  const letters = (name || '').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('');
  return (
    <View style={{width: size, height: size, borderRadius: size / 2, overflow: 'hidden', backgroundColor: c.tint, alignItems: 'center', justifyContent: 'center', borderWidth: on === undefined ? 0 : 2, borderColor: on ? c.rose : 'transparent'}}>
      {uri ? <Image source={{uri}} style={StyleSheet.absoluteFill} contentFit="cover" /> : letters
        ? <Text allowFontScaling={false} style={{fontFamily: font.serif, fontSize: size * 0.36, color: c.rose}}>{letters}</Text> : <Icon name="person" size={size * 0.45} tint={c.rose} />}
    </View>
  );
}

/** A section title with an optional way to see more. */
export function Section({title, action, icon, onPress}: {title: string; action?: string; icon?: IconName; onPress?: () => void}) {
  const c = useColors();
  return (
    <View style={{flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: edge}}>
      <T v="title" accessibilityRole="header" numberOfLines={1} style={{flex: 1}}>{title}</T>
      {action && onPress && <Tap hitSlop={8} accessibilityLabel={`${action}, ${title}`} onPress={onPress} style={{minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6}}>
        <T tint={c.rose} style={{fontFamily: font.semi, fontSize: 15}}>{action}</T><Icon name={icon ?? 'next'} size={18} tint={c.rose} />
      </Tap>}
    </View>
  );
}
/** Looks like a button inside a card that is itself the button. */
export function Pill({label, light, icon}: {label: string; light?: boolean; icon?: IconName}) {
  const c = useColors();
  return (
    <View style={{alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 20, minHeight: 36, paddingHorizontal: 16, backgroundColor: light ? '#FFF9FA' : c.rose}}>
      <T v="small" tint={light ? '#B01A48' : c.onRose} maxFontSizeMultiplier={1.2} style={{fontFamily: font.semi, fontSize: 15}}>{label}</T>
      {icon && <Icon name={icon} size={16} tint={light ? '#B01A48' : c.onRose} />}
    </View>
  );
}

/** One empty, failed or signed-out state, always with a way forward. */
export function Notice({icon = 'info', title, text, action, onPress}: {icon?: IconName; title: string; text?: string; action?: string; onPress?: () => void}) {
  const c = useColors();
  return (
    <View style={{alignItems: 'center', gap: 8, paddingVertical: 56, paddingHorizontal: 24}}>
      <View style={{width: 72, height: 72, borderRadius: 36, backgroundColor: c.tint, alignItems: 'center', justifyContent: 'center', marginBottom: 8}}><Icon name={icon} size={32} tint={c.rose} /></View>
      <T v="title" style={{textAlign: 'center'}}>{title}</T>
      {text && <T tint={c.muted} style={{textAlign: 'center'}}>{text}</T>}
      {action && onPress && <Button title={action} onPress={onPress} style={{marginTop: 14, paddingHorizontal: 30}} />}
    </View>
  );
}
export const Failed = ({error, retry}: {error: unknown; retry: () => void}) =>
  <Notice title="That did not load" text={error instanceof Error ? error.message : undefined} action="Try again" onPress={retry} />;

/** Shows the spinner only for a pull, never for quiet background updates. */
export function usePull(reload: () => Promise<unknown>): ReactElement<any> {
  const c = useColors();
  const [on, setOn] = useState(false);
  return <RefreshControl refreshing={on} onRefresh={() => {setOn(true); reload().finally(() => setOn(false));}} tintColor={c.rose} colors={[c.rose]} progressBackgroundColor={c.card} />;
}

const s = StyleSheet.create({
  button: {minHeight: 54, borderRadius: 27, borderCurve: 'continuous', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: 18},
  smallButton: {minHeight: 44, borderRadius: 22, paddingHorizontal: 18},
  field: {minHeight: 54, borderRadius: 16, borderCurve: 'continuous', borderWidth: 1, flexDirection: 'row', alignItems: 'center'},
  input: {flex: 1, minWidth: 0, paddingHorizontal: 16, paddingVertical: 12, fontFamily: font.body, fontSize: 17},
  chip: {minHeight: 44, borderRadius: 22, borderWidth: 1, paddingHorizontal: 16, flexDirection: 'row', gap: 7, alignItems: 'center', justifyContent: 'center'},
  card: {borderRadius: 20, borderCurve: 'continuous', borderWidth: StyleSheet.hairlineWidth, padding: 16},
  row: {minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 14},
});
export {edge};
