import {router} from 'expo-router';
import {View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {look, setLook, type Look} from '@/lib/appearance';
import {haptic} from '@/lib/haptics';
import {Icon} from '@/ui/Icon';
import {T, Tap} from '@/ui/kit';
import {useColors} from '@/ui/theme';

const options: [Look, string, string][] = [['automatic', 'Automatic', 'Follows your phone'], ['light', 'Light', 'Soft violet'], ['dark', 'Dark', 'Deep violet, easier on the eyes at night']];
export default function AppearanceSheet() {
  const c = useColors();
  const {bottom} = useSafeAreaInsets();
  const now = look.useValue();
  return (
    <View style={{padding: 22, paddingTop: 32, paddingBottom: bottom + 18}}>
      <T v="title" accessibilityRole="header" style={{marginBottom: 8}}>Appearance</T>
      {options.map(([value, title, text]) => <Tap key={value} accessibilityRole="radio" accessibilityLabel={title} accessibilityState={{selected: now === value}} onPress={() => {haptic.select(); setLook(value); router.back();}} style={{minHeight: 66, flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderColor: c.line}}>
        <View style={{flex: 1}}><T v="strong">{title}</T><T v="small">{text}</T></View>{now === value && <Icon name="check" tint={c.accent} weight={2.2} />}</Tap>)}
    </View>
  );
}
