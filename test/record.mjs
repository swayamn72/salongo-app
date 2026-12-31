// Saves the sample server's answers for the phone tests on GitHub, which cannot reach this computer.
// Usage: node test/record.mjs   (start ../standin/start.sh first)
import {mkdirSync, writeFileSync} from 'node:fs';
const origin = 'http://localhost:8090';
const dir = new URL('./sample/', import.meta.url);
mkdirSync(dir, {recursive: true});
await fetch(origin + '/test/reset', {method: 'POST'});
let token;
const call = async (method, path, body) => (await fetch(origin + path, {method, headers: {'content-type': 'application/json', ...(token && {authorization: `Bearer ${token}`})}, ...(body && {body: JSON.stringify(body)})})).json();
const phone = '9876543210';
await call('POST', '/api/user/auth/phone/send-otp', {phone});
token = (await call('POST', '/api/user/auth/phone/verify-otp', {phone, otp: '123456'})).token;
if (!token) throw new Error('Could not sign in. Wait a minute and try again.');
const day = n => new Date(Date.now() + 330 * 60000 + n * 86400000).toISOString().slice(0, 10);
const items = {salonId: 'brass', serviceIds: ['mcut'], comboIds: []};
const get = {};
for (const p of ['services/top', 'salons', 'salons/trending', 'salons/category-availability', 'salons/suggest', 'salons/glow', 'salons/brass', 'salons/still', 'reviews', 'auth/me', 'bookings', 'memberships', 'memberships/plan-1', 'notifications', 'wishlist', 'try-on'])
  get[p] = await call('GET', `/api/user/${p}${p === 'reviews' ? '?salonId=brass' : p.endsWith('suggest') ? '?q=beard' : ''}`);
get.slots = await call('GET', `/api/user/salons/brass/available-slots?date=${day(1)}&serviceDurationMin=30`);
const plan = await call('POST', '/api/user/memberships/booking-preview', {...items, date: day(1)});
const price = await call('POST', '/api/user/bookings/pricing-preview', items);
const made = await call('POST', '/api/user/bookings', {...items, date: day(1), timeSlot: '11:00', professionalChoice: 'any'});
const id = made.data.bookingId;
const order = await call('POST', `/api/user/payments/${id}/create-order`);
const paid = await (await fetch(`${origin}/test/sign?order=${order.data.orderId}`)).json();
const verify = await call('POST', `/api/user/payments/${id}/verify`, {razorpayOrderId: paid.razorpay_order_id, razorpayPaymentId: paid.razorpay_payment_id, razorpaySignature: paid.razorpay_signature});
get.booking = await call('GET', `/api/user/bookings/${id}`);
get['bookings/soon'] = await call('GET', '/api/user/bookings/soon');
get['bookings/soon/otp'] = await call('GET', '/api/user/bookings/soon/otp');
get['bookings/paid'] = await call('GET', '/api/user/bookings');
writeFileSync(new URL('data.json', dir), JSON.stringify({recorded: day(0), id, get, plan, price, made, order, paid, verify}).replaceAll(origin, 'http://ORIGIN'));
for (const n of [1, 2, 3, 4, 5, 6]) writeFileSync(new URL(`${n}.jpg`, dir), Buffer.from(await (await fetch(`${origin}/photos/${n}.jpg`)).arrayBuffer()));
console.log('saved', id, plan.data, price.data, verify.success);
