import {QueryClient, useInfiniteQuery, useMutation, useQueries, useQuery} from '@tanstack/react-query';
import {router} from 'expo-router';
import {ApiError, call, get, post, query, session, setToken} from './api';
import {cover} from './format';
import {haptic} from './haptics';
import {store} from './store';
import type {Booking, Looks, Me, Membership, Note, Review, Salon} from './types';

export const client = new QueryClient({
  defaultOptions: {queries: {staleTime: 30000, retry: (n, e) => n < 2 && !(e instanceof ApiError && e.status >= 400 && e.status < 500)}},
});

export const useSignedIn = () => !!session.useValue();
// Everything else belongs to one person and must not outlive their sign-in.
const PUBLIC = ['salons', 'salon', 'top', 'trending', 'categories', 'cities', 'reviews', 'cover'];
/** Resets instead of clearing: screens under this one stay mounted and must load again. */
const forget = () => client.resetQueries({predicate: q => !PUBLIC.includes(String(q.queryKey[0]))});
export async function signedIn(token: string) {
  await setToken(token);
  void forget();
}
export async function signOut() {
  await setToken(null);
  void forget();
}

export type Place = {label: string; city?: string; lat?: number; lng?: number};
export const place = store<Place>({label: 'All areas'});

export type Filters = {gender?: string; category?: string; rating?: number; maxPrice?: number; maxDistance?: number; sort?: string};
type List = {salons: Salon[]; total: number};
const PAGE = 20;
export function useSalons(filters: Filters & {search?: string}, enabled = true) {
  const at = place.useValue();
  const params = {...filters, city: at.city, lat: at.lat, lng: at.lng, maxDistance: at.lat ? filters.maxDistance : undefined, limit: PAGE};
  return useInfiniteQuery({
    queryKey: ['salons', params], enabled, initialPageParam: 1,
    queryFn: ({pageParam}) => get<List>(`/api/user/salons${query({...params, page: pageParam})}`),
    getNextPageParam: (last, all) => (all.length * PAGE < last.total ? all.length + 1 : undefined),
    placeholderData: old => old,
  });
}
export const useTrending = () => useQuery({queryKey: ['trending'], staleTime: 300000, queryFn: () => get<{salons: Salon[]}>('/api/user/salons/trending?limit=8').then(d => d.salons)});
/** What people book most, by name. Salons spell the same service differently, so "Hair Cut" and "Haircut" count once. */
export const useTopServices = () => useQuery({queryKey: ['top'], staleTime: 300000, queryFn: async () => {
  const {services} = await get<{services: {name: string}[]}>('/api/user/services/top?limit=30');
  const plain = (name: string) => name.toLowerCase().replace(/[^a-z0-9]/g, '');
  return services.map(s => s.name.trim()).filter((name, i, all) => name && all.findIndex(x => plain(x) === plain(name)) === i).slice(0, 16);
}});
export const useCategories = () => useQuery({queryKey: ['categories'], staleTime: 300000, queryFn: () => get<{categories: string[]}>('/api/user/salons/category-availability').then(d => d.categories.sort())});
export const useCities = () => useQuery({queryKey: ['cities'], staleTime: 300000, queryFn: async () => {
  const {salons} = await get<List>('/api/user/salons?limit=50');
  return [...new Set(salons.map(s => s.city?.trim()).filter((c): c is string => !!c))].sort();
}});
export const useSalon = (id: string) => useQuery({queryKey: ['salon', id, useSignedIn()], queryFn: () => get<Salon>(`/api/user/salons/${id}`), enabled: !!id});
export type ReviewPage = {data: Review[]; pagination: {total: number; pages: number}};
export const useReviews = (salonId: string, enabled: boolean) => useInfiniteQuery({
  queryKey: ['reviews', salonId], enabled, initialPageParam: 1,
  queryFn: ({pageParam}) => call<ReviewPage>('GET', `/api/user/reviews${query({salonId, page: pageParam, limit: 20})}`),
  getNextPageParam: (last, all) => (all.length < last.pagination.pages ? all.length + 1 : undefined),
});

export const useMe = () => {
  const token = session.useValue();
  return useQuery({queryKey: ['me', token], enabled: !!token, staleTime: 300000, queryFn: () => call<{user: Me}>('GET', '/api/user/auth/me').then(d => d.user)});
};
export const useBookings = () => useQuery({queryKey: ['bookings'], enabled: useSignedIn(), queryFn: () => get<Booking[]>('/api/user/bookings?limit=100')});
export const useBooking = (id: string) => useQuery({queryKey: ['booking', id], enabled: useSignedIn() && !!id, staleTime: 5000, queryFn: () => get<Booking>(`/api/user/bookings/${id}`)});
export const useMemberships = () => useQuery({queryKey: ['memberships'], enabled: useSignedIn(), queryFn: () => get<Membership[]>('/api/user/memberships')});
export const useNotes = () => useQuery({queryKey: ['notes'], enabled: useSignedIn(), queryFn: () => get<Note[]>('/api/user/notifications')});
export const useLooks = () => useQuery({queryKey: ['looks', useSignedIn()], queryFn: () => get<Looks>('/api/user/try-on')});
export const useSaved = () => useQuery({queryKey: ['saved'], enabled: useSignedIn(), queryFn: () => get<Salon[]>('/api/user/wishlist')});

/** Bookings carry no photo, so it comes from the salon. */
export function useCovers(ids: string[]) {
  const all = useQueries({queries: ids.map(id => ({queryKey: ['cover', id], staleTime: 3600000, retry: false, queryFn: () => get<Salon>(`/api/user/salons/${id}`).then(s => cover(s) ?? '')}))});
  return new Map(ids.map((id, i) => [id, all[i]?.data]));
}

export const refreshBookings = () => Promise.all([
  client.invalidateQueries({queryKey: ['bookings']}), client.invalidateQueries({queryKey: ['booking']}),
  client.invalidateQueries({queryKey: ['notes']}), client.invalidateQueries({queryKey: ['slots']}),
]);

/** The heart changes at once and is put back if the server disagrees. */
export function useSave(salon: Salon | undefined) {
  const signed = useSignedIn();
  const saved = useSaved().data?.some(s => s.id === salon?.id) ?? false;
  const toggle = useMutation({
    mutationFn: () => post<{saved: boolean}>('/api/user/wishlist/toggle', {salonId: salon!.id}),
    onMutate: async () => {
      await client.cancelQueries({queryKey: ['saved']});
      const before = client.getQueryData<Salon[]>(['saved']);
      client.setQueryData<Salon[]>(['saved'], (old = []) => (saved ? old.filter(s => s.id !== salon!.id) : [salon!, ...old]));
      return {before};
    },
    onError: (_e, _v, ctx) => client.setQueryData(['saved'], ctx?.before),
    onSettled: () => client.invalidateQueries({queryKey: ['saved']}),
  });
  const press = () => {
    if (!signed) return router.push('/sign-in');
    if (!salon || toggle.isPending) return;
    haptic.tap();
    toggle.mutate();
  };
  return {saved, press};
}
