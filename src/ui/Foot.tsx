import type {ReactNode} from 'react';
import {ScrollView, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {edge, useColors} from './theme';

/** A scrolling page with its main action always in reach. */
export function Foot({children, foot, flush, refresh}: {children: ReactNode; foot?: ReactNode; flush?: boolean; refresh?: any}) {
  const c = useColors();
  const {bottom} = useSafeAreaInsets();
  return (
    <View style={{flex: 1, backgroundColor: c.bg}}>
      <ScrollView keyboardShouldPersistTaps="handled" refreshControl={refresh} contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{paddingHorizontal: flush ? 0 : edge, paddingTop: 14, paddingBottom: foot ? 24 : bottom + 30, gap: 16}}>{children}</ScrollView>
      {foot && <View style={{paddingHorizontal: edge, paddingTop: 12, paddingBottom: Math.max(bottom, 14), gap: 10, borderTopWidth: 1, borderColor: c.line, backgroundColor: c.bg}}>{foot}</View>}
    </View>
  );
}
