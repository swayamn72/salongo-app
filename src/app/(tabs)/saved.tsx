import {FlashList} from '@shopify/flash-list';
import {router} from 'expo-router';
import {View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {useSaved, useSignedIn} from '@/lib/queries';
import {Page} from '@/ui/Glass';
import {Bone, Failed, Notice, T, usePull} from '@/ui/kit';
import {SalonCard} from '@/ui/salons';
import {edge, useColors} from '@/ui/theme';
import {Visit} from '@/ui/Visit';

export default function Saved() {
  const c = useColors();
  const {top} = useSafeAreaInsets();
  const signed = useSignedIn();
  const q = useSaved();
  const refresh = usePull(q.refetch);
  return (
    <Page style={{paddingTop: top}}>
      <FlashList data={signed ? q.data ?? [] : []} keyExtractor={s => s.id} refreshControl={signed ? refresh : undefined} contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{paddingHorizontal: edge, paddingBottom: 120}}
        ListHeaderComponent={<T v="display" accessibilityRole="header" style={{paddingTop: 12, paddingBottom: 16}}>Saved</T>}
        renderItem={({item}) => <View style={{paddingBottom: 14}}><SalonCard salon={item} /></View>}
        ListEmptyComponent={!signed ? <Notice icon="heart" title="Keep your favourites here" text="Sign in, then tap the heart on any salon." action="Sign in" onPress={() => router.push('/sign-in')} />
          : q.isPending ? <Bone height={270} /> : q.isError ? <Failed error={q.error} retry={q.refetch} /> : <Notice icon="heart" title="Nothing saved yet" text="Tap the heart on a salon to keep it here." action="Find a salon" onPress={() => router.navigate('/search')} />} />
      <Visit />
    </Page>
  );
}
