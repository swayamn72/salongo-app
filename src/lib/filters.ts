import type {Filters} from './queries';
import {store} from './store';

export const filters = store<Filters>({});
export const text = store('');
export const count = (f: Filters) => Object.values(f).filter(Boolean).length;
