import {useState} from 'react';
import {Linking, View} from 'react-native';
import {Foot} from '@/ui/Foot';
import {Icon} from '@/ui/Icon';
import {Button, T, Tap} from '@/ui/kit';
import {useColors} from '@/ui/theme';

const answers = [
  ['What do I pay online?', '30% of the total, to hold your time. You pay the rest at the salon after your visit. With a membership that covers the service, there is nothing to pay online.'],
  ['Can I cancel?', 'Yes, open the booking and tap Cancel booking. You see exactly how much comes back before you decide. Cancelling early, or within 15 minutes of booking, gives a full refund. In the last 15 minutes before a visit it is no longer possible.'],
  ['Can I change the time?', 'Yes, open the booking and tap Change time. Close to your visit, the salon has to agree first.'],
  ['How do I check in?', 'A 5-digit code appears in your booking 15 minutes before your visit. Show it at the salon.'],
  ['I paid but it still says pending', 'It usually confirms by itself within a few minutes. If it does not, email us your booking number, which is at the bottom of the booking page.'],
  ['When does my refund arrive?', 'It goes back to the way you paid, usually within 5 to 7 working days after it is sent.'],
];
export default function Help() {
  const c = useColors();
  const [open, setOpen] = useState(-1);
  return (
    <Foot>
      <View>{answers.map(([q, a], i) => <Tap key={q} accessibilityLabel={q} accessibilityState={{expanded: open === i}} onPress={() => setOpen(open === i ? -1 : i)} style={{paddingVertical: 17, gap: 8, borderBottomWidth: 1, borderColor: c.line}}>
        <View style={{flexDirection: 'row', alignItems: 'center', gap: 10}}><T v="strong" style={{flex: 1}}>{q}</T><View style={{transform: [{rotate: open === i ? '180deg' : '0deg'}]}}><Icon name="down" size={18} tint={c.faint} /></View></View>
        {open === i && <T tint={c.muted}>{a}</T>}</Tap>)}</View>
      <T v="head" style={{marginTop: 8}}>Still stuck?</T>
      <Button kind="outline" title="Email us" onPress={() => Linking.openURL('mailto:support.salongo@gmail.com')} />
      <Button kind="outline" icon="phone" title="Call us" onPress={() => Linking.openURL('tel:+918088951692')} />
      <T v="small" style={{textAlign: 'center'}}>Monday to Saturday, 10 AM to 7 PM</T>
    </Foot>
  );
}
