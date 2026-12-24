import {router} from 'expo-router';
import {draft, duration, total} from '@/lib/draft';
import {istDay, rupees} from '@/lib/format';
import {Foot} from '@/ui/Foot';
import {Button, Notice, T} from '@/ui/kit';
import {TimePicker} from '@/ui/TimePicker';
import {font} from '@/ui/theme';

export default function ChooseTime() {
  const d = draft.useValue();
  if (!d?.items.length) return <Notice icon="calendar" title="Pick a service first" action="Find a salon" onPress={() => router.dismissTo('/')} />;
  const sum = total(d.items);
  const now = Math.round(sum * 0.3);
  const bold = {fontFamily: font.bold};
  return (
    <Foot flush foot={<>
      <T style={{textAlign: 'center'}}>Pay <T style={bold}>{rupees(now)}</T> now, <T style={bold}>{rupees(sum - now)}</T> at the salon</T>
      <Button title="Continue" disabled={!d.time} onPress={() => router.push('/book/review')} />
    </>}>
      <TimePicker salonId={d.salonId} minutes={duration(d.items)} value={{date: d.date ?? istDay(), time: d.time, chair: d.chair, chairName: d.chairName}} onChange={v => draft.set({...d, ...v})} />
    </Foot>
  );
}
