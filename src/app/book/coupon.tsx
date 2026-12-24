import {useMutation} from '@tanstack/react-query';
import {router} from 'expo-router';
import {useState} from 'react';
import {View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {message, post} from '@/lib/api';
import {coupon} from '@/lib/coupon';
import {draft, total} from '@/lib/draft';
import {haptic} from '@/lib/haptics';
import {Button, Field, Problem, T} from '@/ui/kit';

export default function CouponSheet() {
  const {bottom} = useSafeAreaInsets();
  const [code, setCode] = useState('');
  const d = draft.useValue();
  const check = useMutation({
    mutationFn: async () => {
      const sum = total(d!.items);
      const {data} = await post<{data: {valid: boolean; reason?: string; discountAmount: number}}>('/api/user/coupons/validate', {code: code.trim().toUpperCase(), salonId: d!.salonId, bookingTotal: sum});
      if (!data.valid) throw new Error(data.reason || 'This coupon cannot be used here.');
      coupon.set({code: code.trim().toUpperCase(), amount: data.discountAmount, salonId: d!.salonId, total: sum});
    },
    onSuccess: () => {haptic.success(); router.back();},
    onError: () => haptic.error(),
  });
  return (
    <View style={{padding: 22, paddingTop: 30, paddingBottom: bottom + 22, gap: 16}}>
      <T v="title" accessibilityRole="header">Add a coupon</T>
      <Field label="Coupon code" value={code} onChangeText={v => {setCode(v); check.reset();}} autoCapitalize="characters" autoCorrect={false} returnKeyType="done" onSubmitEditing={() => code.trim() && check.mutate()} />
      <Problem text={check.error && message(check.error)} />
      <Button title="Apply" busy={check.isPending} disabled={!code.trim() || !d} onPress={() => check.mutate()} />
    </View>
  );
}
