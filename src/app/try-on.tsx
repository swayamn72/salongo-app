import AsyncStorage from '@react-native-async-storage/async-storage';
import {useMutation} from '@tanstack/react-query';
import {Image} from 'expo-image';
import {ImageManipulator, SaveFormat} from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import {router} from 'expo-router';
import {useEffect, useState} from 'react';
import {ActivityIndicator, Linking, Platform, ScrollView, StyleSheet, View} from 'react-native';
import {ApiError, call, message, post} from '@/lib/api';
import {filters} from '@/lib/filters';
import {haptic} from '@/lib/haptics';
import {client, useLooks, useSignedIn} from '@/lib/queries';
import type {Looks, Usage} from '@/lib/types';
import {Foot} from '@/ui/Foot';
import {Icon} from '@/ui/Icon';
import {Bone, Button, Chip, Failed, Notice, Problem, T, Tap} from '@/ui/kit';
import {font, useColors} from '@/ui/theme';

const CONSENT = 'salongo.tryon.consent';
const genders = [['All', ''], ['Women', 'women'], ['Men', 'men']] as const;
type Shot = {uri: string; ratio: number};

/** Crops to the shape the server uses, so before and after line up, and keeps the upload small. */
async function prepare(uri: string): Promise<Shot> {
  const {width: w, height: h} = await ImageManipulator.manipulate(uri).renderAsync();
  const ratio = Math.min(4 / 3, Math.max(3 / 4, w / h));
  const width = Math.floor(Math.min(w, h * ratio)), height = Math.floor(Math.min(h, w / ratio));
  const edit = ImageManipulator.manipulate(uri).crop({originX: Math.floor((w - width) / 2), originY: Math.floor((h - height) / 2), width, height});
  const max = Math.max(width, height);
  if (max > 1024) edit.resize({width: Math.round(width * 1024 / max)});
  const saved = await (await edit.renderAsync()).saveAsync({format: SaveFormat.JPEG, compress: 0.9});
  return {uri: saved.uri, ratio};
}

async function pick(from: 'camera' | 'library') {
  if (from === 'camera' && Platform.OS !== 'web' && !(await ImagePicker.requestCameraPermissionsAsync()).granted) throw new Error('Allow the camera in your phone settings, or choose a photo instead.');
  const options = {mediaTypes: ['images' as const], quality: 1};
  const picked = from === 'camera'
    ? await ImagePicker.launchCameraAsync({...options, cameraType: ImagePicker.CameraType.front}).catch(() => {throw new Error('The camera could not open. Choose a photo instead.');})
    : await ImagePicker.launchImageLibraryAsync(options);
  const file = picked.assets?.[0];
  return file ? prepare(file.uri).catch(() => {throw new Error('This photo could not be opened. Please try another one.');}) : null;
}

function Compare({shot, look, name}: {shot: Shot; look: string; name: string}) {
  const c = useColors();
  const [width, setWidth] = useState(0);
  const [split, setSplit] = useState(0.5);
  const move = (x: number) => {if (width) setSplit(Math.min(1, Math.max(0, x / width)));};
  return (
    <View onLayout={e => setWidth(e.nativeEvent.layout.width)} accessible accessibilityRole="adjustable" accessibilityLabel={`${name} on your photo. Swipe up or down to compare before and after.`}
      accessibilityValue={{min: 0, max: 100, now: Math.round((1 - split) * 100)}} accessibilityActions={[{name: 'increment'}, {name: 'decrement'}]}
      onAccessibilityAction={e => setSplit(v => Math.min(1, Math.max(0, v + (e.nativeEvent.actionName === 'increment' ? -0.25 : 0.25))))}
      onStartShouldSetResponder={() => true} onMoveShouldSetResponder={() => true} onResponderTerminationRequest={() => false}
      onResponderGrant={e => move(e.nativeEvent.locationX)} onResponderMove={e => move(e.nativeEvent.locationX)}
      style={{aspectRatio: shot.ratio, borderRadius: 24, borderCurve: 'continuous', overflow: 'hidden', backgroundColor: c.tint}}>
      <View style={[StyleSheet.absoluteFill, {pointerEvents: 'none'}]}>
        <Image source={{uri: look}} style={StyleSheet.absoluteFill} contentFit="cover" />
        <View style={{position: 'absolute', top: 0, bottom: 0, left: 0, width: width * split, overflow: 'hidden'}}>
          <Image source={{uri: shot.uri}} style={{width, height: '100%'}} contentFit="cover" />
        </View>
        <View style={{position: 'absolute', top: 0, bottom: 0, left: width * split - 1.5, width: 3, backgroundColor: '#fff'}} />
        <View style={[s.knob, {left: width * split - 22}]}><Icon name="left" size={16} tint="#241814" /><Icon name="right" size={16} tint="#241814" /></View>
        {split > 0.25 && <View style={[s.label, {left: 12}]}><T v="small" tint="#fff">Before</T></View>}
        {split < 0.75 && <View style={[s.label, {right: 12}]}><T v="small" tint="#fff">AI preview</T></View>}
      </View>
    </View>
  );
}

function Screen({looks}: {looks: Looks}) {
  const c = useColors();
  const signed = useSignedIn();
  const [shot, setShot] = useState<Shot | null>(null);
  const [gender, setGender] = useState('');
  const [styleId, setStyleId] = useState('');
  const [colourId, setColourId] = useState('');
  const [consent, setConsent] = useState(false);
  useEffect(() => {AsyncStorage.getItem(CONSENT).then(v => {if (v) setConsent(true);}).catch(() => {});}, []);
  const photo = useMutation({mutationFn: pick, onSuccess: next => {if (next) {setShot(next); create.reset();}}});
  const create = useMutation({
    mutationFn: async () => {
      const form = new FormData();
      if (Platform.OS === 'web') form.append('photo', await (await fetch(shot!.uri)).blob(), 'photo.jpg');
      else form.append('photo', {uri: shot!.uri, type: 'image/jpeg', name: 'photo.jpg'} as any);
      form.append('styleId', styleId);
      form.append('colourId', colourId);
      form.append('consent', 'true');
      return (await call('POST', '/api/user/try-on/looks', form)).data as {limitReached: boolean; image?: string; usage: Usage};
    },
    onSuccess: r => {client.setQueryData<Looks>(['looks', true], old => old && {...old, usage: r.usage}); if (r.limitReached) haptic.error(); else haptic.success();},
    // A failed try can still count, so ask the server what is left.
    onError: () => {haptic.error(); client.invalidateQueries({queryKey: ['looks']});},
  });
  const {usage} = looks;
  const left = Math.min(usage.userRemaining, usage.remaining);
  const style = looks.styles.find(x => x.id === styleId);
  const again = () => create.reset();
  const book = () => {
    post('/api/user/try-on/interest', {kind: 'styles', itemId: styleId, action: 'book'}).catch(() => {});
    filters.set({category: 'Hair'});
    router.dismissTo('/search');
  };
  const agree = () => {
    haptic.select();
    setConsent(!consent);
    (consent ? AsyncStorage.removeItem(CONSENT) : AsyncStorage.setItem(CONSENT, 'yes')).catch(() => {});
  };

  if (shot && create.data?.image) return (
    <Foot foot={<><Button title="Find a hair salon" onPress={book} /><Button kind="text" title={left ? 'Try another look' : 'Back to hairstyles'} onPress={again} /></>}>
      <Compare shot={shot} look={create.data.image} name={style!.name} />
      <T v="title" accessibilityRole="header">{style!.name}</T>
      <T tint={c.muted}>Drag across the photo to compare. This is an AI preview, so your salon result can look different.</T>
    </Foot>
  );
  if (shot && create.isPending) return (
    <Foot>
      <View style={{aspectRatio: shot.ratio, borderRadius: 24, borderCurve: 'continuous', overflow: 'hidden'}}>
        <Image source={{uri: shot.uri}} style={StyleSheet.absoluteFill} contentFit="cover" />
        <View style={[StyleSheet.absoluteFill, {backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center', gap: 14}]}><ActivityIndicator size="large" color="#fff" /></View>
      </View>
      <T v="title" accessibilityLiveRegion="polite" style={{textAlign: 'center'}}>Creating your {style?.name}</T>
      <T tint={c.muted} style={{textAlign: 'center'}}>This can take up to a minute. Keep this screen open.</T>
    </Foot>
  );
  const failed = create.error instanceof ApiError ? create.error.data?.message ?? create.error.message : create.error && message(create.error);
  return (
    <Foot foot={left ? <>
      <Problem text={failed} />
      <Button title={style ? `Try ${style.name}` : 'Choose a hairstyle'} disabled={!style || !shot || !consent} onPress={() => (signed ? create.mutate() : router.push('/sign-in'))} />
      <T v="small" style={{textAlign: 'center'}}>{!shot ? 'Add your photo first.' : !consent ? 'Tick the photo permission to continue.' : `${left} of ${usage.userLimit} looks left today`}</T>
    </> : <T style={{textAlign: 'center'}}>{usage.remaining ? 'You have used your looks for today.' : 'Today’s looks are all used.'} New ones open at {new Date(usage.resetsAt).toLocaleTimeString('en-IN', {hour: 'numeric', minute: '2-digit', hour12: true}).toUpperCase()}.</T>}>
      {shot ? <View style={{gap: 8}}>
        <Image source={{uri: shot.uri}} style={{alignSelf: 'center', height: 260, aspectRatio: shot.ratio, borderRadius: 24}} contentFit="cover" accessibilityLabel="Your photo" />
        <Button kind="text" small icon="camera" title="Change photo" onPress={() => {setShot(null); photo.reset(); create.reset();}} />
      </View> : <View style={{backgroundColor: c.tint, borderRadius: 24, borderCurve: 'continuous', padding: 20, gap: 12}}>
        <T v="title" accessibilityRole="header">Start with your photo</T>
        <T tint={c.muted}>Face the camera in good light, with all your hair in the picture.</T>
        <Button icon="camera" title="Take a photo" busy={photo.isPending && photo.variables === 'camera'} disabled={photo.isPending} onPress={() => photo.mutate('camera')} />
        <Button kind="outline" title="Choose from my photos" busy={photo.isPending && photo.variables === 'library'} disabled={photo.isPending} onPress={() => photo.mutate('library')} />
      </View>}
      <Problem text={photo.error && message(photo.error)} />
      <T v="title" accessibilityRole="header">Hairstyle</T>
      <View style={{flexDirection: 'row', gap: 8}}>{genders.map(([label, value]) => <Chip key={label} label={label} on={gender === value} onPress={() => setGender(value)} />)}</View>
      <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 10}}>
        {looks.styles.filter(x => !gender || x.gender === gender).map(x => {
          const on = x.id === styleId;
          return (
            <Tap key={x.id} accessibilityRole="radio" accessibilityState={{checked: on}} accessibilityLabel={`${x.name}. ${x.detail}`} onPress={() => {haptic.select(); setStyleId(x.id);}}
              style={{flexGrow: 1, flexBasis: '45%', padding: 14, gap: 2, borderRadius: 16, borderCurve: 'continuous', borderWidth: 1.5, borderColor: on ? c.rose : c.line, backgroundColor: on ? c.tint : c.card}}>
              <T v="strong">{x.name}</T><T v="small">{x.detail}</T>
            </Tap>
          );
        })}
      </View>
      <T v="title" accessibilityRole="header">Colour</T>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap: 14}}>
        {[{id: '', name: 'Keep mine', hex: ''}, ...looks.colours].map(x => {
          const on = x.id === colourId;
          return (
            <Tap key={x.id} accessibilityRole="radio" accessibilityState={{checked: on}} accessibilityLabel={x.name} onPress={() => {haptic.select(); setColourId(x.id);}} style={{width: 72, alignItems: 'center', gap: 6}}>
              <View style={{padding: 3, borderRadius: 30, borderWidth: 2, borderColor: on ? c.rose : 'transparent'}}>
                <View style={{width: 48, height: 48, borderRadius: 24, backgroundColor: x.hex || c.card, borderWidth: x.hex ? 0 : 1, borderColor: c.field, alignItems: 'center', justifyContent: 'center'}}>{!x.hex && <Icon name="person" size={22} />}</View>
              </View>
              <T v="small" tint={on ? c.text : c.muted} style={{textAlign: 'center', fontFamily: on ? font.semi : font.body}}>{x.name}</T>
            </Tap>
          );
        })}
      </ScrollView>
      <Tap accessibilityRole="checkbox" accessibilityState={{checked: consent}} accessibilityLabel="I am 18 or older, this is my photo, and I agree to send it to SalonGo's AI provider to create this look. SalonGo does not save it." onPress={agree} style={{flexDirection: 'row', gap: 12}}>
        <View style={{width: 26, height: 26, borderRadius: 8, borderWidth: 1.5, borderColor: consent ? c.rose : c.field, backgroundColor: consent ? c.rose : c.card, alignItems: 'center', justifyContent: 'center'}}>{consent && <Icon name="check" size={18} tint={c.onRose} weight={2.4} />}</View>
        <T v="small" style={{flex: 1}}>I am 18 or older, this is my photo, and I agree to send it to SalonGo’s AI provider to create this look. SalonGo does not save it.</T>
      </Tap>
      <Button kind="text" small title="Read the privacy policy" style={{alignSelf: 'flex-start'}} onPress={() => Linking.openURL('https://mysalongo.in/privacy')} />
    </Foot>
  );
}

export default function TryOn() {
  const q = useLooks();
  if (q.isError && !q.data) return <Foot><Failed error={q.error} retry={q.refetch} /></Foot>;
  if (!q.data) return <Foot><Bone height={220} /><Bone height={90} /><Bone height={90} /></Foot>;
  if (q.data.ready === false) return <Foot><Notice icon="scissors" title="Coming soon" text="Hairstyle previews are not open yet. Please check back later." /></Foot>;
  return <Screen looks={q.data} />;
}

const s = StyleSheet.create({
  knob: {position: 'absolute', top: '50%', marginTop: -22, width: 44, height: 44, borderRadius: 22, backgroundColor: '#fff', flexDirection: 'row', alignItems: 'center', justifyContent: 'center'},
  label: {position: 'absolute', bottom: 12, backgroundColor: 'rgba(0,0,0,0.55)', borderRadius: 14, paddingHorizontal: 11, paddingVertical: 4},
});
