import {FlashList} from '@shopify/flash-list';
import {router} from 'expo-router';
import {View} from 'react-native';
import {put} from '@/lib/api';
import {ago} from '@/lib/format';
import {client, useNotes, useSignedIn} from '@/lib/queries';
import type {Note} from '@/lib/types';
import {Bone, Button, Failed, Notice, T, Tap, usePull} from '@/ui/kit';
import {edge, font, useColors} from '@/ui/theme';

const read = (which: (n: Note) => boolean, path: string) => {
  client.setQueryData<Note[]>(['notes'], old => old?.map(n => (which(n) ? {...n, read: true} : n)));
  put(path).catch(() => client.invalidateQueries({queryKey: ['notes']}));
};
export default function Notes() {
  const c = useColors();
  const signed = useSignedIn();
  const q = useNotes();
  const refresh = usePull(q.refetch);
  if (!signed) return <Notice icon="bell" title="Sign in to see updates" action="Sign in" onPress={() => router.push('/sign-in')} />;
  return <FlashList data={q.data ?? []} keyExtractor={n => n.id} refreshControl={refresh} contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{paddingHorizontal: edge, paddingBottom: 50}}
    ListHeaderComponent={q.data?.some(n => !n.read) ? <Button kind="text" small title="Mark all as read" style={{alignSelf: 'flex-end', paddingHorizontal: 4}} onPress={() => read(() => true, '/api/user/notifications/read-all')} /> : null}
    renderItem={({item: n}) => <Tap accessibilityLabel={`${n.read ? '' : 'New. '}${n.title}. ${n.body}`} onPress={() => {if (!n.read) read(x => x.id === n.id, `/api/user/notifications/${n.id}/read`); if (n.bookingId) router.push({pathname: '/booking/[id]', params: {id: n.bookingId}});}}
      style={{flexDirection: 'row', gap: 12, paddingVertical: 16, borderBottomWidth: 1, borderColor: c.line}}>
      <View style={{width: 9, height: 9, borderRadius: 5, marginTop: 7, backgroundColor: n.read ? 'transparent' : c.accent}} />
      <View style={{flex: 1, gap: 3}}><T style={{fontFamily: n.read ? font.medium : font.bold}}>{n.title}</T><T tint={c.muted} style={{fontSize: 15, lineHeight: 21}}>{n.body}</T><T v="small" tint={c.faint}>{ago(n.createdAt)}</T></View>
    </Tap>}
    ListEmptyComponent={q.isPending ? <View style={{gap: 12, paddingTop: 12}}><Bone height={90} /><Bone height={90} /></View> : q.isError ? <Failed error={q.error} retry={q.refetch} /> : <Notice icon="bell" title="No updates yet" text="Booking news will show up here." />} />;
}
