import {useQuery} from '@tanstack/react-query';
import {ScrollView, View} from 'react-native';
import {get, query} from '@/lib/api';
import {clockFull, day, dayNumber, istDay, weekday} from '@/lib/format';
import {haptic} from '@/lib/haptics';
import {useSalon} from '@/lib/queries';
import {Icon} from './Icon';
import {Avatar, Bone, Button, Failed, T, Tap} from './kit';
import {edge, font, useColors} from './theme';

type Slot = {time: string; locked: boolean};
export type Pick = {date: string; time?: string; chair: string; chairName?: string};
const parts = [['Morning', 0, 12, 'sunrise'], ['Afternoon', 12, 17, 'sun'], ['Evening', 17, 24, 'moon']] as const;

/** Day, stylist and time. The server decides what is free and what still fits before closing. */
export function TimePicker({salonId, minutes, value, onChange, bookingId}: {salonId: string; minutes: number; value: Pick; onChange: (next: Pick) => void; bookingId?: string}) {
  const c = useColors();
  const salon = useSalon(salonId);
  const team = (salon.data?.chairs ?? []).filter(x => x.barberName?.trim());
  const slots = useQuery({
    queryKey: ['slots', salonId, value.date, value.chair, minutes, bookingId], staleTime: 15000, refetchInterval: 60000,
    queryFn: () => get<{slots: Slot[]}>(`/api/user/salons/${salonId}/available-slots${query({date: value.date, serviceDurationMin: minutes, chairNumber: value.chair, currentBookingId: bookingId})}`).then(d => d.slots),
  });
  const free = slots.data?.some(s => !s.locked);
  const days = [0, 1, 2, 3, 4, 5].map(n => istDay(n));
  const following = days[days.indexOf(value.date) + 1];
  return (
    <View style={{gap: 24}}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap: 8, paddingHorizontal: edge}}>
        {days.map(date => {
          const on = value.date === date;
          return (
            <Tap key={date} accessibilityLabel={`${weekday(date)} ${dayNumber(date)}`} accessibilityState={{selected: on}} onPress={() => {haptic.select(); onChange({...value, date, time: undefined});}}
              style={{width: 66, height: 78, borderRadius: 16, borderCurve: 'continuous', borderWidth: 1, borderColor: on ? c.accent : c.line, backgroundColor: on ? c.accent : c.card, alignItems: 'center', justifyContent: 'center'}}>
              <T v="small" tint={on ? c.onAccent : c.muted} maxFontSizeMultiplier={1.2} style={{fontFamily: font.medium}}>{weekday(date)}</T>
              <T maxFontSizeMultiplier={1.2} tint={on ? c.onAccent : c.text} style={{fontFamily: font.bold, fontSize: 23, lineHeight: 29}}>{dayNumber(date)}</T>
            </Tap>
          );
        })}
      </ScrollView>
      {team.length > 0 && <View style={{gap: 12}}>
        <T v="head" accessibilityRole="header" style={{paddingHorizontal: edge}}>Stylist</T>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap: 16, paddingHorizontal: edge}}>
          {[{chair: 'any', name: 'Any'}, ...team.map(x => ({chair: String(x.chairNumber), name: x.barberName}))].map(x => {
            const on = value.chair === x.chair;
            return (
              <Tap key={x.chair} accessibilityLabel={x.chair === 'any' ? 'Any stylist' : x.name} accessibilityState={{selected: on}} style={{width: 74, alignItems: 'center', gap: 6}}
                onPress={() => {haptic.select(); onChange({...value, chair: x.chair, chairName: x.chair === 'any' ? undefined : x.name, time: undefined});}}>
                {x.chair === 'any' ? <View style={{width: 70, height: 70, borderRadius: 35, borderWidth: 2, borderColor: on ? c.accent : c.line, backgroundColor: c.card, alignItems: 'center', justifyContent: 'center'}}><Icon name="people" size={28} tint={on ? c.accent : c.text} /></View>
                  : <Avatar name={x.name} size={70} on={on} />}
                <T v="small" numberOfLines={1} tint={on ? c.accent : c.text} style={{fontFamily: on ? font.semi : font.body}}>{x.name.split(' ')[0]}</T>
              </Tap>
            );
          })}
        </ScrollView>
      </View>}
      <View style={{paddingHorizontal: edge, gap: 20}}>
        {slots.isPending ? <Bone height={200} /> : slots.isError ? <Failed error={slots.error} retry={slots.refetch} />
          : !free ? <View style={{alignItems: 'center', gap: 4, paddingVertical: 30}}><T v="name">No free times</T><T tint={c.muted} style={{textAlign: 'center'}}>Try another day{team.length ? ' or stylist' : ''}.</T>
            {following && <Button kind="outline" small title={`See ${day(following).replace('Tomorrow', 'tomorrow')}`} style={{marginTop: 12}} onPress={() => onChange({...value, date: following, time: undefined})} />}</View>
          : parts.map(([label, from, to, icon]) => {
            const inside = slots.data.filter(s => Number(s.time.slice(0, 2)) >= from && Number(s.time.slice(0, 2)) < to);
            if (!inside.some(s => !s.locked)) return null;
            return (
              <View key={label} style={{gap: 10}}><View style={{flexDirection: 'row', alignItems: 'center', gap: 8}}><Icon name={icon} size={20} tint={c.accent} /><T v="head" accessibilityRole="header">{label}</T></View>
                <View style={{flexDirection: 'row', flexWrap: 'wrap', margin: -4}}>
                  {inside.map(s => {
                    const on = value.time === s.time;
                    return (
                      <View key={s.time} style={{width: '25%', padding: 4}}>
                        <Tap disabled={s.locked} accessibilityLabel={`${clockFull(s.time)}${s.locked ? ', not available' : ''}`} accessibilityState={{selected: on, disabled: s.locked}} onPress={() => {haptic.select(); onChange({...value, time: s.time});}}
                          style={{height: 46, borderRadius: 12, borderCurve: 'continuous', borderWidth: 1, borderColor: on ? c.accent : c.line, backgroundColor: on ? c.accent : s.locked ? 'transparent' : c.card, alignItems: 'center', justifyContent: 'center'}}>
                          <T maxFontSizeMultiplier={1.1} numberOfLines={1} tint={on ? c.onAccent : s.locked ? c.faint : c.text} style={{fontFamily: font.medium, fontSize: 14.5, textDecorationLine: s.locked ? 'line-through' : 'none'}}>{clockFull(s.time)}</T>
                        </Tap>
                      </View>
                    );
                  })}
                </View>
              </View>
            );
          })}
      </View>
    </View>
  );
}
