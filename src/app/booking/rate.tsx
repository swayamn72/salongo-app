import {useMutation} from '@tanstack/react-query';
import {router, useLocalSearchParams} from 'expo-router';
import {useState} from 'react';
import {View} from 'react-native';
import {message, post} from '@/lib/api';
import {haptic} from '@/lib/haptics';
import {client} from '@/lib/queries';
import {Foot} from '@/ui/Foot';
import {Icon} from '@/ui/Icon';
import {Button, Field, Problem, T, Tap} from '@/ui/kit';
import {useColors} from '@/ui/theme';

export default function Rate() {
  const {id, salonId, name} = useLocalSearchParams<{id: string; salonId: string; name: string}>();
  const c = useColors();
  const [stars, setStars] = useState(0);
  const [comment, setComment] = useState('');
  const send = useMutation({
    mutationFn: () => post('/api/user/reviews', {salonId, bookingId: id, rating: stars, comment: comment.trim()}),
    onSuccess: () => {haptic.success(); client.invalidateQueries({queryKey: ['reviews', salonId]}); client.invalidateQueries({queryKey: ['salon', salonId]}); router.back();},
    onError: () => haptic.error(),
  });
  return (
    <Foot foot={<><Problem text={send.error && message(send.error)} /><Button title="Send review" disabled={!stars} busy={send.isPending} onPress={() => send.mutate()} /></>}>
      <T v="title" accessibilityRole="header" style={{textAlign: 'center', marginTop: 20}}>How was {name || 'your visit'}?</T>
      <View style={{flexDirection: 'row', justifyContent: 'center', gap: 6}}>
        {[1, 2, 3, 4, 5].map(n => <Tap key={n} accessibilityLabel={n === 1 ? '1 star' : `${n} stars`} accessibilityState={{selected: stars === n}} onPress={() => {haptic.select(); setStars(n);}} style={{padding: 6}}>
          <Icon name="star" size={42} tint={n <= stars ? c.star : c.field} fill={n <= stars ? c.star : 'none'} weight={1.3} /></Tap>)}
      </View>
      <Field label="Anything to add? (optional)" value={comment} onChangeText={setComment} multiline maxLength={500} style={{minHeight: 130, textAlignVertical: 'top', paddingTop: 14}} />
      <T v="small" style={{textAlign: 'center'}}>Your first name and rating are shown to everyone.</T>
    </Foot>
  );
}
