import {useQuery} from '@tanstack/react-query';
import {router, Stack, useLocalSearchParams} from 'expo-router';
import {View} from 'react-native';
import {get} from '@/lib/api';
import {plainDate, rupees} from '@/lib/format';
import {useSignedIn} from '@/lib/queries';
import type {Membership} from '@/lib/types';
import {Foot} from '@/ui/Foot';
import {Bone, Button, Card, Failed, Price, T} from '@/ui/kit';
import {useColors} from '@/ui/theme';

export default function MembershipScreen() {
  const {id} = useLocalSearchParams<{id: string}>();
  const c = useColors();
  const q = useQuery({queryKey: ['membership', id], enabled: useSignedIn(), queryFn: () => get<Membership>(`/api/user/memberships/${id}`)});
  const m = q.data;
  if (q.isError) return <Failed error={q.error} retry={q.refetch} />;
  if (!m) return <Foot><Bone height={90} /><Bone height={200} /></Foot>;
  return (
    <Foot foot={m.bookable && m.salon ? <Button title="Book with this plan" onPress={() => router.push({pathname: '/salon/[id]', params: {id: m.salon!.id}})} /> : undefined}>
      <Stack.Screen options={{title: m.plan.name}} />
      <View style={{gap: 4}}><T v="display">{m.salon?.name}</T><T tint={c.muted}>{plainDate(m.startDate)} to {plainDate(m.expiryDate)}</T></View>
      <Card style={{gap: 12}}>
        {m.benefits.map(x => <T key={x}>{x}</T>)}
        {m.credits.available > 0 && <Price label="Credits left" amount={rupees(m.credits.available)} />}
        {m.cashbackBalance > 0 && <Price label="Cashback" amount={rupees(m.cashbackBalance)} />}
        {m.balanceDue > 0 && <Price label="Still to pay at the salon" amount={rupees(m.balanceDue)} />}
      </Card>
      {!!m.memberServices?.length && <><T v="head">Your prices</T><Card style={{gap: 14}}>
        {m.memberServices.map(s => <View key={s.serviceId}><Price label={s.name} amount={s.memberPrice ? rupees(s.memberPrice) : 'Free'} /><T v="small">Usually {rupees(s.originalPrice)}{s.usesLeft !== null ? `, ${s.usesLeft} left` : ''}</T></View>)}</Card></>}
    </Foot>
  );
}
