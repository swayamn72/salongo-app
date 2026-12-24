import {store} from './store';

export type Coupon = {code: string; amount: number; salonId: string; total: number};
export const coupon = store<Coupon | null>(null);
