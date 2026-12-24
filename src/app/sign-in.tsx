import {useMutation} from '@tanstack/react-query';
import {Image} from 'expo-image';
import {router, useLocalSearchParams, type Href} from 'expo-router';
import {useEffect, useRef, useState, type ComponentRef} from 'react';
import {Platform, TextInput, View} from 'react-native';
import {KeyboardAwareScrollView} from 'react-native-keyboard-controller';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {message, post} from '@/lib/api';
import {haptic} from '@/lib/haptics';
import {signedIn} from '@/lib/queries';
import {Icon} from '@/ui/Icon';
import {Button, Field, Problem, T, Tap} from '@/ui/kit';
import {font, useColors} from '@/ui/theme';

type Step = 'who' | 'name' | 'code';
export default function SignIn() {
  const {next} = useLocalSearchParams<{next?: string}>();
  const c = useColors();
  const {top: inset, bottom} = useSafeAreaInsets();
  // On iPhone this is a card that already starts below the clock.
  const top = Platform.OS === 'ios' ? 0 : inset;
  const [by, setBy] = useState<'phone' | 'email'>('phone');
  const [step, setStep] = useState<Step>('who');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [first, setFirst] = useState('');
  const [last, setLast] = useState('');
  const [code, setCode] = useState('');
  const [wait, setWait] = useState(0);
  const box = useRef<ComponentRef<typeof TextInput>>(null);
  useEffect(() => {
    if (!wait) return;
    const timer = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const base = `/api/user/auth/${by}`;
  const id = by === 'phone' ? {phone} : {email: email.trim()};
  const sent = () => {setStep('code'); setCode(''); setWait(60);};
  const start = useMutation({
    mutationFn: async () => {
      const {isNewUser} = await post<{isNewUser: boolean}>(`${base}/check`, id);
      if (isNewUser && by === 'email') throw new Error('No account uses this email yet. Please continue with your phone number.');
      if (isNewUser) return 'name' as const;
      await post(`${base}/send-otp`, id);
      return 'code' as const;
    },
    onSuccess: to => (to === 'code' ? sent() : setStep('name')),
    onError: () => haptic.error(),
  });
  const join = useMutation({mutationFn: () => post(`${base}/send-otp`, {phone, firstName: first.trim(), lastName: last.trim(), ...(email.trim() && {email: email.trim()})}), onSuccess: sent, onError: () => haptic.error()});
  const again = useMutation({mutationFn: () => post(`${base}/resend-otp`, id), onSuccess: sent, onError: () => haptic.error()});
  const check = useMutation({
    mutationFn: (otp: string) => post<{token: string}>(`${base}/verify-otp`, {...id, otp, ...(first && {firstName: first.trim(), lastName: last.trim()}), ...(first && email.trim() && {email: email.trim()})}),
    onSuccess: async ({token}) => {
      await signedIn(token);
      haptic.success();
      if (next) router.replace(next as Href);
      else router.back();
    },
    onError: () => {haptic.error(); setCode(''); box.current?.focus();},
  });
  const problem = start.error ?? join.error ?? again.error ?? check.error;
  const clear = () => {start.reset(); join.reset(); again.reset(); check.reset();};
  const valid = by === 'phone' ? /^[6-9]\d{9}$/.test(phone) : /^\S+@\S+\.\S+$/.test(email.trim());
  const back = () => {clear(); setStep('who');};

  return (
    <View style={{flex: 1, backgroundColor: c.bg}}>
      <KeyboardAwareScrollView bottomOffset={90} keyboardShouldPersistTaps="handled" contentContainerStyle={{flexGrow: 1, paddingHorizontal: 24, paddingTop: Math.max(top, 16) + 48, paddingBottom: bottom + 20, gap: 20}}>
        <View style={{alignItems: 'center', gap: 10, paddingBottom: 6}}>
          <Image source={require('@assets/logo.png')} style={{width: 116, height: 116}} contentFit="contain" accessibilityLabel="SalonGo" />
          <T v="display" accessibilityRole="header" style={{textAlign: 'center'}}>{step === 'who' ? 'Welcome to SalonGo' : step === 'name' ? 'What is your name?' : 'Enter the code'}</T>
          <T tint={c.muted} style={{textAlign: 'center'}}>{step === 'who' ? 'Book trusted salons near you' : step === 'name' ? 'The salon will use it to greet you.' : `Sent to ${by === 'phone' ? `+91 ${phone.slice(0, 5)} ${phone.slice(5)}` : email.trim()}`}</T>
        </View>
        {step === 'who' && <>
          {by === 'phone' ? <Field key="phone" label="Phone number" before="+91" value={phone} onChangeText={v => {setPhone(v.replace(/\D/g, '').replace(/^(91|0)(?=\d{10})/, '').slice(0, 10)); clear();}} keyboardType="number-pad" textContentType="telephoneNumber" autoComplete="tel" placeholder="98765 43210" autoFocus />
            : <Field key="email" label="Email" value={email} onChangeText={v => {setEmail(v); clear();}} keyboardType="email-address" textContentType="emailAddress" autoComplete="email" autoCapitalize="none" autoCorrect={false} placeholder="you@example.com" autoFocus onSubmitEditing={() => valid && start.mutate()} />}
          <Problem text={problem && message(problem)} />
          <Button title="Send code" disabled={!valid} busy={start.isPending} onPress={() => start.mutate()} />
          <Button kind="text" title={by === 'phone' ? 'Use email instead' : 'Use phone instead'} onPress={() => {clear(); setBy(by === 'phone' ? 'email' : 'phone');}} />
          <View style={{flex: 1}} />
          <Tap accessibilityLabel="Look around first" onPress={() => router.back()} style={{minHeight: 48, alignItems: 'center', justifyContent: 'center'}}><T tint={c.muted}>Look around first</T></Tap>
        </>}
        {step === 'name' && <>
          <Field label="First name" value={first} onChangeText={setFirst} textContentType="givenName" autoComplete="given-name" autoCapitalize="words" maxLength={50} autoFocus />
          <Field label="Last name" value={last} onChangeText={setLast} textContentType="familyName" autoComplete="family-name" autoCapitalize="words" maxLength={50} />
          <Field label="Email for booking updates (optional)" value={email} onChangeText={setEmail} keyboardType="email-address" textContentType="emailAddress" autoCapitalize="none" autoCorrect={false} />
          <Problem text={problem && message(problem)} />
          <Button title="Send code" disabled={!first.trim() || !last.trim() || (!!email.trim() && !/^\S+@\S+\.\S+$/.test(email.trim()))} busy={join.isPending} onPress={() => join.mutate()} />
          <Button kind="text" title="Change number" onPress={back} />
        </>}
        {step === 'code' && <>
          <Tap accessible={false} onPress={() => box.current?.focus()} style={{flexDirection: 'row', justifyContent: 'center', gap: 8}}>
            {[0, 1, 2, 3, 4, 5].map(i => <View key={i} style={{flex: 1, maxWidth: 54, height: 62, borderRadius: 14, borderCurve: 'continuous', borderWidth: code.length === i ? 2 : 1, borderColor: code.length === i ? c.rose : c.field, backgroundColor: c.card, alignItems: 'center', justifyContent: 'center'}}>
              <T maxFontSizeMultiplier={1.1} style={{fontFamily: font.bold, fontSize: 26, lineHeight: 32}}>{code[i] ?? ''}</T></View>)}
          </Tap>
          {/* One real field over the boxes, so the code from Messages fills in by itself. */}
          <TextInput ref={box} value={code} autoFocus accessibilityLabel="6-digit code" keyboardType="number-pad" textContentType="oneTimeCode" autoComplete="one-time-code" maxLength={6} caretHidden
            onChangeText={v => {const digits = v.replace(/\D/g, '').slice(0, 6); setCode(digits); if (problem) clear(); if (digits.length === 6 && !check.isPending) check.mutate(digits);}}
            style={{marginTop: -82, height: 62, opacity: 0.02, color: 'transparent', fontSize: 26}} />
          <Problem text={problem && message(problem)} />
          <Button title="Continue" disabled={code.length < 6} busy={check.isPending} onPress={() => check.mutate(code)} />
          <Button kind="text" title={wait ? `Send again in ${wait}s` : 'Send again'} disabled={wait > 0} busy={again.isPending} onPress={() => again.mutate()} />
          <Button kind="text" title={by === 'phone' ? 'Change number' : 'Change email'} onPress={back} />
        </>}
      </KeyboardAwareScrollView>
      <Tap accessibilityLabel="Close" onPress={() => router.back()} style={{position: 'absolute', top: Math.max(top, 14), right: 14, width: 46, height: 46, alignItems: 'center', justifyContent: 'center'}}><Icon name="close" size={24} /></Tap>
    </View>
  );
}
