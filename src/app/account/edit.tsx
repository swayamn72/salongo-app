import {useMutation} from '@tanstack/react-query';
import * as ImagePicker from 'expo-image-picker';
import {router} from 'expo-router';
import {useState} from 'react';
import {Platform, View} from 'react-native';
import {call, message, post, put} from '@/lib/api';
import {haptic} from '@/lib/haptics';
import {client, signOut, useMe} from '@/lib/queries';
import type {Me} from '@/lib/types';
import {Foot} from '@/ui/Foot';
import {Avatar, Bone, Button, Field, Problem, T} from '@/ui/kit';

const reload = () => client.invalidateQueries({queryKey: ['me']});
function Form({me}: {me: Me}) {
  const [first, setFirst] = useState(me.firstName);
  const [last, setLast] = useState(me.lastName);
  const [email, setEmail] = useState(me.email ?? '');
  const moved = email.trim().toLowerCase() !== (me.email ?? '').toLowerCase();
  const save = useMutation({
    mutationFn: () => put('/api/user/auth/profile', {firstName: first.trim(), lastName: last.trim(), ...(moved && email.trim() && {email: email.trim()})}),
    onSuccess: async () => {haptic.success(); await reload(); if (moved && email.trim()) router.replace('/account/email'); else router.back();},
    onError: () => haptic.error(),
  });
  const photo = useMutation({
    mutationFn: async () => {
      const picked = await ImagePicker.launchImageLibraryAsync({mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.6});
      const file = picked.assets?.[0];
      if (!file) return;
      const form = new FormData();
      const type = file.mimeType ?? 'image/jpeg';
      if (Platform.OS === 'web') form.append('profilePicture', await (await fetch(file.uri)).blob(), 'photo.jpg');
      else form.append('profilePicture', {uri: file.uri, type, name: `photo.${type.split('/')[1]}`} as any);
      await call('POST', '/api/user/auth/profile/picture', form);
      await reload();
    },
  });
  const everywhere = useMutation({mutationFn: () => post('/api/user/auth/logout-all'), onSuccess: async () => {await signOut(); router.dismissTo('/profile');}});
  const problem = save.error ?? photo.error ?? everywhere.error;
  return (
    <Foot foot={<><Problem text={problem && message(problem)} /><Button title="Save" busy={save.isPending} disabled={!first.trim() || !last.trim() || (!!email.trim() && !/^\S+@\S+\.\S+$/.test(email.trim()))} onPress={() => save.mutate()} /></>}>
      <View style={{alignItems: 'center', gap: 6}}><Avatar size={110} name={me.name} uri={me.profilePicture} /><Button kind="text" small icon="camera" title="Change photo" busy={photo.isPending} onPress={() => photo.mutate()} /></View>
      <Field label="First name" value={first} onChangeText={setFirst} maxLength={50} autoCapitalize="words" />
      <Field label="Last name" value={last} onChangeText={setLast} maxLength={50} autoCapitalize="words" />
      <Field label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} />
      {!moved && me.email && me.emailVerified === false ? <Button kind="outline" small title="Confirm this email" style={{alignSelf: 'flex-start'}} onPress={() => router.push('/account/email')} /> : null}
      <T v="small">Your phone number {me.phone} is your account, so it cannot be changed here.</T>
      <Button kind="danger" title="Sign out on every device" busy={everywhere.isPending} onPress={() => everywhere.mutate()} />
    </Foot>
  );
}
export default function Edit() {
  const me = useMe().data;
  return me ? <Form me={me} /> : <Foot><Bone height={110} /><Bone height={54} /><Bone height={54} /></Foot>;
}
