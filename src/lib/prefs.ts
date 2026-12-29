import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import {useEffect, useState} from 'react';
import {client, place, type Place} from './queries';
import {store} from './store';

/** What this phone remembers: the area, the services someone likes, and that the welcome was shown. */
const KEYS = {place: 'salongo.place', picks: 'salongo.picks', welcomed: 'salongo.welcomed', hidden: 'salongo.hidden'};
export const picks = store<string[]>([]);
export const welcomed = store(false);
/** Bookings crossed off the home screen. */
export const hidden = store<string[]>([]);
const save = (key: string, value: unknown) => {AsyncStorage.setItem(key, JSON.stringify(value)).catch(() => {});};

export function setPlace(next: Place) {
  place.set(next);
  save(KEYS.place, next);
  client.invalidateQueries({queryKey: ['salons']});
}
export const setPicks = (next: string[]) => {picks.set(next); save(KEYS.picks, next);};
export const hide = (key: string) => {hidden.set([...hidden.get(), key].slice(-20)); save(KEYS.hidden, hidden.get());};
export const setWelcomed = () => {welcomed.set(true); save(KEYS.welcomed, true);};

const find = async (): Promise<Place> => {
  const {coords} = await Location.getCurrentPositionAsync({accuracy: Location.Accuracy.Balanced});
  const [found] = await Location.reverseGeocodeAsync(coords).catch(() => []);
  const label = [found?.district || found?.subregion, found?.city].filter((x, i, all) => x && all.indexOf(x) === i).join(', ') || 'Near you';
  return {label, lat: Number(coords.latitude.toFixed(3)), lng: Number(coords.longitude.toFixed(3))};
};
/** Asks for the location when tapped. Returns what went wrong, if anything. */
export async function locate(): Promise<{problem?: string; blocked?: boolean}> {
  try {
    const {granted, canAskAgain} = await Location.requestForegroundPermissionsAsync();
    if (!granted) return {problem: 'Location is off for SalonGo. You can still pick a city.', blocked: !canAskAgain};
    setPlace(await find());
    return {};
  } catch {
    return {problem: 'Your location could not be found. Please pick a city.'};
  }
}

const read = async <V,>(key: string): Promise<V | null> => {
  try {return JSON.parse((await AsyncStorage.getItem(key)) ?? 'null');} catch {return null;}
};
/** True once everything saved is in place, so the first screen is the right one. */
export function usePrefs() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    (async () => {
      const [at, liked, seen, off] = await Promise.all([read<Place>(KEYS.place), read<string[]>(KEYS.picks), read<boolean>(KEYS.welcomed), read<string[]>(KEYS.hidden)]);
      if (at?.label) place.set(at);
      if (Array.isArray(liked)) picks.set(liked);
      if (seen) welcomed.set(true);
      if (Array.isArray(off)) hidden.set(off);
      setReady(true);
      // Someone who uses their location may have moved since last time. Never asks here.
      if (at?.lat && (await Location.getForegroundPermissionsAsync()).granted) {
        const now = await find();
        if (place.get() === at && (now.lat !== at.lat || now.lng !== at.lng)) setPlace(now);
      }
    })().catch(() => setReady(true));
  }, []);
  return ready;
}
