import {useSyncExternalStore} from 'react';

/** A value shared between screens. */
export function store<T>(value: T) {
  const listeners = new Set<() => void>();
  const get = () => value;
  const set = (next: T | ((old: T) => T)) => {
    value = typeof next === 'function' ? (next as (old: T) => T)(value) : next;
    listeners.forEach(run => run());
  };
  const subscribe = (run: () => void) => {
    listeners.add(run);
    return () => {listeners.delete(run);};
  };
  return {get, set, useValue: () => useSyncExternalStore(subscribe, get, get)};
}
