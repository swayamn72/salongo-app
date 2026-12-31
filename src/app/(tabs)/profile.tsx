import {router} from 'expo-router';
import {Linking, ScrollView, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {TEST_BUILD} from '@/lib/api';
import {look} from '@/lib/appearance';
import {signOut, useMe, useNotes, useSignedIn} from '@/lib/queries';
import {Page} from '@/ui/Glass';
import {Avatar, Bone, Button, Card, Row, T, Tap} from '@/ui/kit';
import {edge, font, useColors} from '@/ui/theme';
import {Visit} from '@/ui/Visit';

const phoneText = (p?: string) => (p ? p.replace(/^\+91(\d{5})(\d{5})$/, '+91 $1 $2') : '');
export default function Profile() {
  const c = useColors();
  const {top} = useSafeAreaInsets();
  const signed = useSignedIn();
  const me = useMe();
  const unread = useNotes().data?.filter(n => !n.read).length ?? 0;
  const mode = look.useValue();
  const web = (path: string) => Linking.openURL(`https://mysalongo.in${path}`);
  return (
    <Page style={{paddingTop: top}}>
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{paddingHorizontal: edge, paddingTop: 20, paddingBottom: 110, gap: 16}}>
        {!signed ? <View style={{alignItems: 'center', gap: 10, paddingVertical: 14}}>
          <Avatar size={110} /><T v="display" accessibilityRole="header">Hello</T><T tint={c.muted} style={{textAlign: 'center'}}>Sign in to book, save salons and see your visits.</T>
          <Button title="Sign in" style={{alignSelf: 'stretch', marginTop: 8}} onPress={() => router.push('/sign-in')} />
        </View> : <Tap accessibilityLabel={`${me.data?.name ?? ""} Edit your details`.trim()} onPress={() => router.push('/account/edit')} style={{alignItems: 'center', gap: 4, paddingBottom: 6}}>
          <Avatar size={122} name={me.data?.name} uri={me.data?.profilePicture} />
          {me.data ? <><T v="display" accessibilityRole="header" style={{textAlign: 'center', marginTop: 8}}>{me.data.name}</T><T tint={c.muted}>{phoneText(me.data.phone)}</T></> : <Bone height={40} style={{width: 180, marginTop: 10}} />}
          <T tint={c.accent} style={{fontFamily: font.semi, marginTop: 4}}>Edit</T>
        </Tap>}
        {signed && <Card style={{paddingVertical: 2}}><Row icon="heart" title="Saved salons" onPress={() => router.push('/saved')} /><Row icon="card" title="Memberships" last onPress={() => router.push('/membership')} /></Card>}
        <Card style={{paddingVertical: 2}}>
          {signed && <Row icon="bell" title="Notifications" value={unread ? `${unread} new` : undefined} onPress={() => router.push('/account/notes')} />}
          <Row icon="contrast" title="Appearance" value={mode[0].toUpperCase() + mode.slice(1)} last onPress={() => router.push('/account/appearance')} />
        </Card>
        <Card style={{paddingVertical: 2}}>
          <Row icon="help" title="Help" onPress={() => router.push('/account/help')} />
          <Row icon="info" title="Refund policy" onPress={() => web('/refund-policy')} />
          <Row icon="shield" title="Privacy" onPress={() => web('/privacy')} />
          <Row icon="shield" title="Terms" last onPress={() => web('/terms')} />
        </Card>
        {TEST_BUILD && <Card style={{paddingVertical: 2}}><Row icon="server" title="Test server" last onPress={() => router.push('/account/server')} /></Card>}
        {signed && <Card style={{paddingVertical: 2}}><Tap accessibilityLabel="Sign out" onPress={signOut} style={{minHeight: 56, justifyContent: 'center'}}><T tint={c.bad} style={{fontFamily: font.semi}}>Sign out</T></Tap></Card>}
      </ScrollView>
      <Visit />
    </Page>
  );
}
