import {router} from 'expo-router';
import {useEffect, useRef, useState} from 'react';
import {BackHandler, Linking, ScrollView, useWindowDimensions, View} from 'react-native';
import Animated, {FadeIn, FadeInDown, FadeInRight, ZoomIn} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Svg, {Path, Rect} from 'react-native-svg';
import {haptic} from '@/lib/haptics';
import {kinds} from '@/lib/kinds';
import {locate, picks, setPicks, setPlace, setWelcomed} from '@/lib/prefs';
import {useCities, useSignedIn} from '@/lib/queries';
import {Badge, Tools, Wordmark} from '@/ui/Brand';
import {Icon} from '@/ui/Icon';
import {Bone, Button, Chip, Problem, T, Tap} from '@/ui/kit';
import {move} from '@/ui/motion';
import {font, useColors} from '@/ui/theme';

const finish = () => {
  haptic.success();
  setWelcomed();
  router.replace('/');
};
const big = {fontFamily: font.bold, fontSize: 38, lineHeight: 44} as const;


/** Streets drawn in the app's own colours, with the logo where the customer is. */
function Streets({height}: {height: number}) {
  const c = useColors();
  const pin = (left: string, top: string, delay: number, icon: 'scissors' | 'nails' | 'spa' | 'beard') => (
    <Animated.View key={icon} entering={move(ZoomIn.delay(delay))} style={{position: 'absolute', left: left as '10%', top: top as '10%', width: 44, height: 44, borderRadius: 22, backgroundColor: c.accent, borderWidth: 3, borderColor: c.solid, alignItems: 'center', justifyContent: 'center'}}><Icon name={icon} size={20} tint={c.onAccent} /></Animated.View>
  );
  return (
    <View accessible={false} style={{height, borderRadius: 32, borderCurve: 'continuous', overflow: 'hidden', backgroundColor: c.tint}}>
      <Svg width="100%" height="100%" viewBox="0 0 340 270" preserveAspectRatio="xMidYMid slice">
        <Rect x={214} y={18} width={92} height={62} rx={20} fill={c.blob} /><Rect x={24} y={172} width={84} height={70} rx={20} fill={c.blob} />
        {['M-10 96C70 70 130 150 350 112', 'M96-10C120 80 60 170 130 280', 'M-10 210C90 160 210 240 350 196', 'M236-10C190 90 260 180 226 280', 'M-10 30 350 60'].map((d, i) => <Path key={d} d={d} stroke={c.solid} strokeWidth={i < 2 ? 13 : 8} fill="none" />)}
      </Svg>
      {pin('14%', '20%', 350, 'scissors')}{pin('74%', '26%', 450, 'nails')}{pin('20%', '68%', 550, 'spa')}{pin('70%', '66%', 650, 'beard')}
      <Animated.View entering={move(ZoomIn.delay(150))} style={{position: 'absolute', left: '50%', top: '50%', marginLeft: -42, marginTop: -42}}><Badge size={84} /></Animated.View>
    </View>
  );
}

export default function Welcome() {
  const c = useColors();
  const {top, bottom} = useSafeAreaInsets();
  const {height: tall} = useWindowDimensions();
  const signed = useSignedIn();
  const [step, setStep] = useState(0);
  const [liked, setLiked] = useState(picks.get());
  const [cities, setCities] = useState(false);
  const [busy, setBusy] = useState(false);
  const [issue, setIssue] = useState<{problem?: string; blocked?: boolean}>({});
  const list = useCities();
  const joining = useRef(false);
  useEffect(() => {
    // Back from signing in on the first page: carry on instead of asking again.
    if (signed && joining.current) {joining.current = false; setStep(1);}
  }, [signed]);
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {if (!step) return false; setStep(step - 1); return true;});
    return () => sub.remove();
  }, [step]);
  const here = async () => {
    setBusy(true);
    const result = await locate();
    setBusy(false);
    if (!result.problem) return finish();
    setIssue(result);
    setCities(true);
  };
  const shell = {flex: 1, paddingTop: top + 14, paddingBottom: Math.max(bottom, 16) + 6, paddingHorizontal: 24} as const;

  if (step === 0) return (
    <View style={shell}>
      <Animated.View entering={move(ZoomIn.duration(500))} style={{alignItems: 'center', gap: 12, paddingTop: 12}}><Badge size={96} /><Wordmark width={150} /></Animated.View>
      <Animated.View entering={move(FadeIn.delay(250).duration(500))} style={{flex: 1, minHeight: 150, alignItems: 'center', justifyContent: 'center'}}><Tools size={250} /></Animated.View>
      <Animated.View entering={move(FadeInDown.delay(350).duration(450))} style={{gap: 10, alignItems: 'center'}}>
        <T accessibilityRole="header" maxFontSizeMultiplier={1.2} style={{...big, textAlign: 'center'}}>Your next{'\n'}<T maxFontSizeMultiplier={1.2} style={{...big, color: c.accent}}>good hair day</T></T>
        <T tint={c.muted} style={{textAlign: 'center'}}>Salons near you, booked in a minute.</T>
        <Button title="Get started" onPress={() => setStep(1)} style={{alignSelf: 'stretch', marginTop: 16}} />
        {signed ? <View style={{height: 54}} /> : <Button kind="text" title="I have an account" onPress={() => {joining.current = true; router.push('/sign-in');}} />}
      </Animated.View>
    </View>
  );
  return (
    <View style={shell}>
      <View style={{flexDirection: 'row', alignItems: 'center', gap: 14, paddingBottom: 24}}>
        <Badge size={44} />
        <View accessible accessibilityLabel={`Step ${step} of 2`} style={{flex: 1, flexDirection: 'row', gap: 6}}>{[1, 2].map(n => <View key={n} style={{flex: 1, height: 5, borderRadius: 3, backgroundColor: n <= step ? c.accent : c.field}} />)}</View>
        <Tap hitSlop={8} accessibilityLabel="Skip" onPress={() => (step === 1 ? setStep(2) : finish())} style={{minHeight: 44, justifyContent: 'center'}}><T tint={c.muted} style={{fontFamily: font.semi}}>Skip</T></Tap>
      </View>
      {step === 1 ? (
        <Animated.View key="likes" entering={move(FadeInRight.duration(300))} style={{flex: 1}}>
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{gap: 22, paddingBottom: 16}}>
            <View style={{gap: 8}}><T accessibilityRole="header" maxFontSizeMultiplier={1.2} style={big}>What do you <T maxFontSizeMultiplier={1.2} style={{...big, color: c.accent}}>usually book?</T></T><T tint={c.muted}>Pick as many as you like. They come first on your home screen.</T></View>
            <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 12}}>
              {kinds.map((k, i) => {
                const on = liked.includes(k.name);
                return (
                  <Animated.View key={k.name} entering={move(FadeInDown.delay(80 + i * 60))} style={{width: i < 2 ? '48%' : '30.6%', flexGrow: 1}}>
                    <Tap accessibilityRole="checkbox" accessibilityLabel={k.name} accessibilityState={{checked: on}} onPress={() => {haptic.tap(); setLiked(on ? liked.filter(x => x !== k.name) : [...liked, k.name]);}}
                      style={{height: Math.max(118, tall * (i < 2 ? 0.215 : 0.18)), borderRadius: 28, borderCurve: 'continuous', backgroundColor: on ? c.accent : c.tint, alignItems: 'center', justifyContent: 'center', gap: 10}}>
                      <Icon name={k.icon} size={i < 2 ? 46 : 38} weight={1.4} tint={on ? c.onAccent : c.accent} /><T v="strong" tint={on ? c.onAccent : c.text}>{k.name}</T>
                      {on && <View style={{position: 'absolute', top: 12, right: 12}}><Icon name="check" size={20} tint={c.onAccent} weight={2.4} /></View>}
                    </Tap>
                  </Animated.View>
                );
              })}
            </View>
          </ScrollView>
          <Button title="Continue" onPress={() => {setPicks(liked); setStep(2);}} />
        </Animated.View>
      ) : (
        <Animated.View key="place" entering={move(FadeInRight.duration(300))} style={{flex: 1}}>
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{gap: 22, paddingBottom: 16}}>
            <Streets height={Math.max(230, tall * 0.4)} />
            <View style={{gap: 8}}><T accessibilityRole="header" maxFontSizeMultiplier={1.2} style={big}>Find salons <T maxFontSizeMultiplier={1.2} style={{...big, color: c.accent}}>near you</T></T><T tint={c.muted}>See what is close, how far it is, and today’s offers around you.</T></View>
            <Problem text={issue.problem} />
            {issue.blocked && <Button kind="outline" small title="Open settings" onPress={() => Linking.openSettings()} />}
            {cities && (list.isPending ? <Bone height={48} /> : <Animated.View entering={move(FadeInDown)} style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}>
              {(list.data ?? []).map(city => <Chip key={city} icon="pin" label={city} onPress={() => {setPlace({label: city, city}); finish();}} />)}<Chip label="All areas" onPress={finish} />
            </Animated.View>)}
          </ScrollView>
          <Button icon="target" title="Use my location" busy={busy} onPress={here} />
          {!cities && <Button kind="text" title="Choose a city" onPress={() => setCities(true)} />}
        </Animated.View>
      )}
    </View>
  );
}
