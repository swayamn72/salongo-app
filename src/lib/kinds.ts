import {router} from 'expo-router';
import type {IconName} from '@/ui/Icon';
import {filters, text} from './filters';

export type Kind = {name: string; icon: IconName; match: RegExp};
export const kinds: Kind[] = [
  {name: 'Hair', icon: 'scissors', match: /hair|colou?r/i}, {name: 'Skin', icon: 'skin', match: /skin|facial|face/i}, {name: 'Beard', icon: 'beard', match: /beard|groom|shav/i},
  {name: 'Nails', icon: 'nails', match: /nail|mani|pedi/i},
];
const icons: [RegExp, IconName][] = [[/make.?up|bridal/i, 'makeup'], ...kinds.map((k): [RegExp, IconName] => [k.match, k.icon]), [/spa|massage|body|reflex/i, 'spa'], [/wax|thread|brow|lip|tan|bleach/i, 'skin']];
/** Works for a category or a service, by its name. */
export const iconFor = (name = ''): IconName => icons.find(([match]) => match.test(name))?.[1] ?? 'scissors';

/** Salons name their own categories, so this uses the closest one, or searches for the word. */
export function explore(kind: Kind, categories: string[]) {
  const name = categories.find(x => x.toLowerCase() === kind.name.toLowerCase()) ?? categories.find(x => kind.match.test(x));
  filters.set(name ? {category: name} : {});
  text.set(name ? '' : kind.name.toLowerCase());
  router.navigate('/search');
}
/** Every salon with this service, the closest names first. */
export function exploreService(name: string) {
  filters.set({});
  text.set(name);
  router.navigate('/search');
}
