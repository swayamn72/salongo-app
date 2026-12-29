import {Tabs} from 'expo-router';
import {Icon, type IconName} from '@/ui/Icon';
import {font, useColors} from '@/ui/theme';

const tabs: [string, string, IconName][] = [['index', 'Home', 'scissors'], ['search', 'Explore', 'search'], ['bookings', 'Bookings', 'calendar'], ['saved', 'Saved', 'heart'], ['profile', 'Profile', 'person']];
/** Only for looking at the app in a browser. Phones use their own tab bar. */
export default function WebTabs() {
  const c = useColors();
  return (
    <Tabs screenOptions={{headerShown: false, tabBarActiveTintColor: c.accent, tabBarInactiveTintColor: c.muted, tabBarLabelStyle: {fontFamily: font.medium, fontSize: 11}, tabBarStyle: {height: 66, paddingTop: 6, paddingBottom: 8, backgroundColor: c.solid, borderTopColor: c.line}}}>
      {tabs.map(([name, title, icon]) => <Tabs.Screen key={name} name={name} options={{title, tabBarIcon: ({color}) => <Icon name={icon} tint={String(color)} />}} />)}
    </Tabs>
  );
}
