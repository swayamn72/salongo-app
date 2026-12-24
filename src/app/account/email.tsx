import {useMutation} from '@tanstack/react-query';
import {router} from 'expo-router';
import {useState} from 'react';
import {message, post} from '@/lib/api';
import {haptic} from '@/lib/haptics';
import {client, useMe} from '@/lib/queries';
import {Foot} from '@/ui/Foot';
import {Button, Field, Problem, T} from '@/ui/kit';

export default function ConfirmEmail() {
  const me = useMe().data;
  const [code, setCode] = useState('');
  const send = useMutation({mutationFn: () => post('/api/user/auth/email/confirm/send-otp')});
  const check = useMutation({
    mutationFn: () => post('/api/user/auth/email/confirm/verify-otp', {otp: code}),
    onSuccess: async () => {haptic.success(); await client.invalidateQueries({queryKey: ['me']}); router.back();}, onError: () => haptic.error(),
  });
  const problem = send.error ?? check.error;
  return (
    <Foot>
      <T>Confirm {me?.email} with a code, and you can also sign in with it.</T>
      {send.isSuccess && <Field label="6-digit code" value={code} onChangeText={v => {setCode(v.replace(/\D/g, '').slice(0, 6)); check.reset();}} keyboardType="number-pad" textContentType="oneTimeCode" autoComplete="one-time-code" autoFocus />}
      <Problem text={problem && message(problem)} />
      {send.isSuccess ? <Button title="Confirm" disabled={code.length < 6} busy={check.isPending} onPress={() => check.mutate()} /> : <Button title="Send code" busy={send.isPending} onPress={() => send.mutate()} />}
      <Button kind="text" title="Later" onPress={() => router.back()} />
    </Foot>
  );
}
