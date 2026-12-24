import {comboMinutes, cover, discountFor, serviceMinutes} from './format';
import {store} from './store';
import type {Combo, Salon, Service} from './types';

export type Item = {id: string; name: string; price: number; was: number; minutes: number; combo: boolean};
/** The booking being put together, from the salon page to payment. */
export type Draft = {salonId: string; salonName: string; image?: string; items: Item[]; date?: string; time?: string; chair: string; chairName?: string};
export const draft = store<Draft | null>(null);

export const serviceItem = (s: Service, salon: Salon): Item => {
  const pct = discountFor(salon.activeDiscounts, s.id);
  return {id: s.id, name: s.name, was: s.price, price: s.price * (1 - pct / 100), minutes: serviceMinutes(s), combo: false};
};
export const comboItem = (c: Combo, salon: Salon): Item => {
  const price = c.comboPrice || c.price || 0;
  return {id: c.id, name: c.name, was: Math.max(c.originalTotal ?? 0, price), price: price * (1 - discountFor(salon.activeDiscounts) / 100), minutes: comboMinutes(c), combo: true};
};
export function toggleItem(salon: Salon, item: Item) {
  draft.set(old => {
    const base: Draft = old?.salonId === salon.id ? old : {salonId: salon.id, salonName: salon.name, image: cover(salon), items: [], chair: 'any'};
    const on = base.items.some(i => i.id === item.id);
    // A different length of visit can make the chosen time impossible, so it is chosen again.
    return {...base, items: on ? base.items.filter(i => i.id !== item.id) : [...base.items, item], time: undefined};
  });
}
export const total = (items: Item[]) => Math.round(items.reduce((sum, i) => sum + i.price, 0));
export const duration = (items: Item[]) => items.reduce((sum, i) => sum + i.minutes, 0);
export const ids = (d: Draft) => ({serviceIds: d.items.filter(i => !i.combo).map(i => i.id), comboIds: d.items.filter(i => i.combo).map(i => i.id)});
