import {Figtree_400Regular} from '@expo-google-fonts/figtree/400Regular';
import {Figtree_500Medium} from '@expo-google-fonts/figtree/500Medium';
import {Figtree_600SemiBold} from '@expo-google-fonts/figtree/600SemiBold';
import {Figtree_700Bold} from '@expo-google-fonts/figtree/700Bold';
import {QueryClientProvider, focusManager} from '@tanstack/react-query';
import {useFonts} from 'expo-font';
import {DarkTheme, DefaultTheme, Stack, ThemeProvider} from 'expo-router';
import {NavigationBar} from 'expo-navigation-bar';
import * as SplashScreen from 'expo-splash-screen';
import {useEffect, type ComponentProps} from 'react';
import {AppState, Platform} from 'react-native';
import {GestureHandlerRootView} from 'react-native-gesture-handler';
import {KeyboardProvider} from 'react-native-keyboard-controller';
import {useAppearance} from '@/lib/appearance';
import {usePrefs} from '@/lib/prefs';
import {client} from '@/lib/queries';
import {expand} from '@/lib/visit';
import {Page} from '@/ui/Glass';
import {font, useColors, useDark} from '@/ui/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

const sheet = {presentation: 'formSheet', headerShown: false, sheetAllowedDetents: 'fitToContents', sheetGrabberVisible: true} as const;
// Presentation and header must be known before the native push, so every screen is listed here.
const routes: Record<string, ComponentProps<typeof Stack.Screen>['options']> = {
  '(tabs)': {headerShown: false, title: 'SalonGo'},
  '+not-found': {title: ''},
  welcome: {headerShown: false, gestureEnabled: false, animation: 'fade'},
  map: {headerShown: false},
  'sign-in': {presentation: 'modal', headerShown: false},
  place: {...sheet, sheetAllowedDetents: [0.6, 1]},
  filters: {...sheet, sheetAllowedDetents: [0.8, 1]},
  'salon/[id]': {headerShown: false},
  'book/time': {title: 'Choose a time'},
  'book/review': {title: 'Review and pay'},
  'book/coupon': sheet,
  'pay/[id]': {presentation: 'modal', title: 'Payment', gestureEnabled: false},
  'booking/[id]': {title: ''},
  'booking/done': {headerShown: false, gestureEnabled: false, animation: 'fade'},
  'booking/cancel': sheet,
  'booking/move': {title: 'Choose a new time'},
  'booking/rate': {title: 'Your visit', presentation: 'modal'},
  'account/edit': {title: 'Your details'},
  'account/email': {title: 'Confirm your email'},
  'account/notes': {title: 'Notifications'},
  'account/appearance': sheet,
  'account/help': {title: 'Help'},
  'account/server': {title: 'Test server'},
  'try-on': {title: 'Try a hairstyle'},
  'membership/index': {title: 'Memberships'},
  'membership/[id]': {title: ''},
};

export const unstable_settings = {initialRouteName: '(tabs)'};

export default function Layout() {
  const [loaded, failed] = useFonts({Figtree_400Regular, Figtree_500Medium, Figtree_600SemiBold, Figtree_700Bold});
  const themed = useAppearance();
  const remembered = usePrefs();
  const ready = (loaded || !!failed) && themed && remembered;
  const c = useColors();
  const dark = useDark();
  useEffect(() => {if (ready) SplashScreen.hideAsync().catch(() => {});}, [ready]);
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const sub = AppState.addEventListener('change', state => focusManager.setFocused(state === 'active'));
    return () => sub.remove();
  }, []);
  useEffect(() => {
    let away = false;
    const sub = AppState.addEventListener('change', state => {
      if (state === 'background') away = true;
      // Coming back to the app shows the current appointment in full again.
      else if (state === 'active' && away) {away = false; expand();}
    });
    return () => sub.remove();
  }, []);
  if (!ready) return null;
  const base = dark ? DarkTheme : DefaultTheme;
  // Android draws a sheet flat on the dimmed page, so it needs its own colour and corners.
  const sheetStyle = {sheetCornerRadius: 28, contentStyle: {backgroundColor: c.solid, ...(Platform.OS === 'android' && {borderTopLeftRadius: 28, borderTopRightRadius: 28})}};
  return (
    <GestureHandlerRootView style={{flex: 1, backgroundColor: c.bg}}>
      <KeyboardProvider>
        <QueryClientProvider client={client}>
          <ThemeProvider value={{...base, colors: {...base.colors, background: c.bg, card: c.bg, text: c.text, border: c.line, primary: c.accent}}}>
            {/* Android's back, home and recents buttons follow the app's colours. */}
            {Platform.OS === 'android' && <NavigationBar style="auto" />}
            {/* The tabs draw their own glow, and a sheet must keep the height of what is in it. */}
            <Stack screenLayout={({children, route, options}) => (route.name === '(tabs)' || options.presentation === 'formSheet' ? <>{children}</> : <Page plain={options.headerShown !== false}>{children}</Page>)} screenOptions={{
              // The clock colour. Set per screen: a <StatusBar> on the salon page had no effect on phones.
              statusBarStyle: dark ? 'light' : 'dark',
              headerTintColor: c.text, headerTitleStyle: {fontFamily: font.bold, fontSize: 21}, headerBackButtonDisplayMode: 'minimal',
              headerShadowVisible: false, headerStyle: {backgroundColor: c.bg}, contentStyle: {backgroundColor: c.bg},
            }}>
              {Object.entries(routes).map(([name, options]) => <Stack.Screen key={name} name={name}
                options={typeof options === 'object' && options.presentation === 'formSheet' ? {...options, ...sheetStyle} : options} />)}
            </Stack>
          </ThemeProvider>
        </QueryClientProvider>
      </KeyboardProvider>
    </GestureHandlerRootView>
  );
}
