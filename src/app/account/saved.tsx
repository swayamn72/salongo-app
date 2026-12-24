import {FlashList} from '@shopify/flash-list';
import {router} from 'expo-router';
import {View} from 'react-native';
import {useSaved, useSignedIn} from '@/lib/queries';
import {Bone, Failed, Notice, usePull} from '@/ui/kit';
import {SalonCard} from '@/ui/salons';
import {edge} from '@/ui/theme';

export default function Saved() {
  const signed = useSignedIn();
  const q = useSaved();
  const refresh = usePull(q.refetch);
  if (!signed) return <Notice icon="heart" title="Sign in to save salons" action="Sign in" onPress={() => router.push('/sign-in')} />;
  return <FlashList data={q.data ?? []} keyExtractor={s => s.id} refreshControl={refresh} contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{padding: edge, paddingBottom: 50}}
    renderItem={({item}) => <View style={{paddingBottom: 14}}><SalonCard salon={item} /></View>}
    ListEmptyComponent={q.isPending ? <Bone height={270} /> : q.isError ? <Failed error={q.error} retry={q.refetch} /> : <Notice icon="heart" title="Nothing saved yet" text="Tap the heart on a salon to keep it here." action="Find a salon" onPress={() => router.dismissTo('/')} />} />;
}
