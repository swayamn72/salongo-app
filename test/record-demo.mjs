// Saves the full demo set for the screenshot tour on GitHub. The small set that the tests use is saved by record.mjs.
// Usage: node test/record-demo.mjs   (start ../standin/start.sh first)
import {mkdirSync, writeFileSync} from 'node:fs';
const origin = 'http://localhost:8090';
const dir = new URL('./demo/', import.meta.url);
mkdirSync(dir, {recursive: true});
await fetch(origin + '/test/demo', {method: 'POST'});
let token;
const call = async (method, path, body) => {
  const r = await fetch(`${origin}/api/user/${path}`, {method, headers: {'content-type': 'application/json', ...(token && {authorization: `Bearer ${token}`})}, ...(body && {body: JSON.stringify(body)})});
  const data = await r.json();
  if (!r.ok) throw new Error(`${method} ${path}: ${r.status} ${JSON.stringify(data)}`);
  return data;
};
const phone = '9876543210';
await call('POST', 'auth/phone/send-otp', {phone});
token = (await call('POST', 'auth/phone/verify-otp', {phone, otp: '123456'})).token;
const day = n => new Date(Date.now() + 330 * 60000 + n * 86400000).toISOString().slice(0, 10);
const get = {};
const keep = async (key, path = key) => {get[key] = await call('GET', path);};
await keep('salons', 'salons?limit=50');
for (const p of ['services/top', 'salons/trending', 'salons/category-availability', 'auth/me', 'bookings', 'memberships', 'memberships/plan-1', 'notifications', 'wishlist', 'try-on']) await keep(p);
await keep('salons/suggest', 'salons/suggest?q=beard');
for (const {id} of get.salons.data.salons) {
  await keep(`salons/${id}`);
  await keep(`reviews/${id}`, `reviews?salonId=${id}&limit=20`);
  await keep(`slots/${id}`, `salons/${id}/available-slots?date=${day(1)}&serviceDurationMin=60`);
}
for (const {id} of get.bookings.data) await keep(`bookings/${id}`);
await keep('bookings/soon/otp');
await keep('bookings/demo-2/cancel-preview');
const items = {salonId: 'glow', serviceIds: ['cut', 'facial'], comboIds: []};
const plan = await call('POST', 'memberships/booking-preview', {...items, date: day(1)});
const price = await call('POST', 'bookings/pricing-preview', items);
const coupon = await call('POST', 'coupons/validate', {code: 'WELCOME10', salonId: 'glow', bookingTotal: price.data.finalTotal});
const made = await call('POST', 'bookings', {...items, date: day(1), timeSlot: '11:00', professionalChoice: 'any', couponCode: 'WELCOME10'});
const id = made.data.bookingId;
const order = await call('POST', `payments/${id}/create-order`);
const paid = await (await fetch(`${origin}/test/sign?order=${order.data.orderId}`)).json();
const verify = await call('POST', `payments/${id}/verify`, {razorpayOrderId: paid.razorpay_order_id, razorpayPaymentId: paid.razorpay_payment_id, razorpaySignature: paid.razorpay_signature});
await keep(`bookings/${id}`);
await keep('bookings/paid', 'bookings');
writeFileSync(new URL('data.json', dir), JSON.stringify({demo: true, recorded: day(0), id, get, plan, price, coupon, made, order, paid, verify}).replaceAll(origin, 'http://ORIGIN'));
for (let n = 1; n <= 14; n++) writeFileSync(new URL(`${n}.jpg`, dir), Buffer.from(await (await fetch(`${origin}/photos/${n}.jpg`)).arrayBuffer()));
console.log('saved', id, Object.keys(get).length, 'answers', plan.data, price.data, coupon.data, verify.success);
