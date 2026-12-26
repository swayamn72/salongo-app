import {router} from 'expo-router';
import type {IconName} from '@/ui/Icon';
import {filters, text} from './filters';

export type Kind = {name: string; icon: IconName; match: RegExp};
export const kinds: Kind[] = [
  {name: 'Hair', icon: 'scissors', match: /hair|colou?r/i}, {name: 'Skin', icon: 'skin', match: /skin|facial|face/i}, {name: 'Beard', icon: 'beard', match: /beard|groom|shav/i},
  {name: 'Nails', icon: 'nails', match: /nail|mani|pedi/i}, {name: 'Spa', icon: 'spa', match: /spa|massage|body/i},
];
export const iconFor = (category?: string): IconName => (/make.?up|bridal/i.test(category ?? '') ? 'makeup' : kinds.find(k => k.match.test(category ?? ''))?.icon ?? 'scissors');

/** Salons name their own categories, so this uses the closest one, or searches for the word. */
export function explore(kind: Kind, categories: string[]) {
  const name = categories.find(x => x.toLowerCase() === kind.name.toLowerCase()) ?? categories.find(x => kind.match.test(x));
  filters.set(name ? {category: name} : {});
  text.set(name ? '' : kind.name.toLowerCase());
  router.navigate('/search');
}
