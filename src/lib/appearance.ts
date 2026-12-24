import AsyncStorage from '@react-native-async-storage/async-storage';
import {useEffect, useState} from 'react';
import {Appearance, Platform} from 'react-native';
import {store} from './store';

export type Look = 'automatic' | 'light' | 'dark';
const KEY = 'salongo.look';
export const look = store<Look>('automatic');

const apply = (value: Look) => {
  if (Platform.OS !== 'web') Appearance.setColorScheme(value === 'automatic' ? 'unspecified' : value);
};
export function setLook(value: Look) {
  look.set(value);
  apply(value);
  AsyncStorage.setItem(KEY, value).catch(() => {});
}
/** True once the saved choice is in place, so the app never opens in the wrong colours. */
export function useAppearance() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    AsyncStorage.getItem(KEY).then(saved => {
      if (saved === 'light' || saved === 'dark') {
        look.set(saved);
        apply(saved);
      }
    }).catch(() => {}).finally(() => setReady(true));
  }, []);
  return ready;
}
