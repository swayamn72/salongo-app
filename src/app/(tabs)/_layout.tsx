import {NativeTabs} from 'expo-router/native-tabs';
import {Platform} from 'react-native';
import {font, useColors} from '@/ui/theme';

export default function Tabs() {
  const c = useColors();
  // iOS draws its own glass bar. Material would otherwise pick colours from the wallpaper.
  const material = Platform.OS === 'android' && {backgroundColor: c.solid, indicatorColor: c.tint, rippleColor: c.line, labelVisibilityMode: 'labeled' as const, iconColor: {default: c.muted, selected: c.accent},
    labelStyle: {default: {fontFamily: font.medium, color: c.muted}, selected: {fontFamily: font.semi, color: c.accent}}};
  return (
    <NativeTabs tintColor={c.accent} labelStyle={{fontFamily: font.medium}} minimizeBehavior="onScrollDown" {...material}>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>Home</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{default: 'house', selected: 'house.fill'}} md="home" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="search">
        <NativeTabs.Trigger.Label>Explore</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="magnifyingglass" md="search" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="bookings">
        <NativeTabs.Trigger.Label>Bookings</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="calendar" md="calendar_month" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="saved">
        <NativeTabs.Trigger.Label>Saved</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{default: 'heart', selected: 'heart.fill'}} md="favorite" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="profile">
        <NativeTabs.Trigger.Label>Profile</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{default: 'person', selected: 'person.fill'}} md="person" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
