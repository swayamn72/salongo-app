import {router} from 'expo-router';
import {View} from 'react-native';
import {plainDate} from '@/lib/format';
import {useMemberships, useSignedIn} from '@/lib/queries';
import {Foot} from '@/ui/Foot';
import {Bone, Button, Failed, Notice, Photo, T, Tag, Tap, usePull} from '@/ui/kit';
import {useColors} from '@/ui/theme';

export default function Memberships() {
  const c = useColors();
  const signed = useSignedIn();
  const q = useMemberships();
  const refresh = usePull(q.refetch);
  if (!signed) return <Notice icon="card" title="Sign in to see memberships" action="Sign in" onPress={() => router.push('/sign-in')} />;
  return (
    <Foot refresh={refresh}>
      {q.isPending ? <><Bone height={260} /><Bone height={260} /></> : q.isError ? <Failed error={q.error} retry={q.refetch} />
        : !q.data.length ? <Notice icon="card" title="No memberships yet" text="Salons sell these at the counter. Buy one with this phone number and it appears here." />
        : q.data.map(m => {
          const all = m.visitsRemaining === null ? 0 : m.visitsUsed + m.visitsRemaining;
          return (
            <View key={m.purchaseId} style={{borderRadius: 22, borderCurve: 'continuous', overflow: 'hidden', borderWidth: 1, borderColor: c.line, backgroundColor: c.card}}>
              <Tap accessibilityLabel={`${m.plan.name} at ${m.salon?.name}`} onPress={() => router.push({pathname: '/membership/[id]', params: {id: m.purchaseId}})}>
                <Photo uri={m.salon?.logo} style={{height: 130}} />
                <View style={{padding: 16, gap: 4}}>
                  <View style={{flexDirection: 'row', alignItems: 'center', gap: 10}}><T v="name" numberOfLines={1} style={{flex: 1}}>{m.salon?.name ?? 'Salon'}</T><Tag label={m.plan.name} text={c.accent} back={c.tint} /></View>
                  <T tint={c.muted}>{m.status === 'active' ? `Valid until ${plainDate(m.expiryDate)}` : m.status[0].toUpperCase() + m.status.slice(1).replace(/_/g, ' ')}</T>
                  {m.benefits.slice(0, 3).map(x => <T key={x} v="small" tint={c.text}>{x}</T>)}
                  {all > 0 && <><T v="small" style={{marginTop: 4}}>{m.visitsRemaining} of {all} visits left</T><View style={{height: 8, borderRadius: 4, backgroundColor: c.line}}><View style={{height: 8, borderRadius: 4, backgroundColor: c.accent, width: `${(m.visitsRemaining! / all) * 100}%`}} /></View></>}
                </View>
              </Tap>
              {m.bookable && m.salon && <Button title="Book with this plan" style={{margin: 16, marginTop: 0}} onPress={() => router.push({pathname: '/salon/[id]', params: {id: m.salon!.id}})} />}
            </View>
          );
        })}
    </Foot>
  );
}
