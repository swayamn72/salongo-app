// Plays back test/sample for the phone tests on GitHub, or test/demo for the screenshot tour. Usage: node test/sample-server.mjs [port] [sample|demo|live]
// test/live is unpacked from a GitHub secret and is never committed.
import {readFileSync} from 'node:fs';
import {createServer} from 'node:http';
const read = name => readFileSync(new URL(name, import.meta.url));
const set = process.argv[3] || 'sample';
const s = JSON.parse(read(`./${set}/data.json`));
// Recorded dates are moved on, so "tomorrow" is still tomorrow.
const shift = Math.round((Date.now() + 330 * 60000 - Date.parse(s.recorded)) / 86400000 - 0.5) * 86400000;
const fresh = text => text.replace(/\d{4}-\d\d-\d\d(?=["T])/g, d => new Date(Date.parse(d) + shift).toISOString().slice(0, 10));
// One visit is always less than 15 minutes away, so its check-in OTP is open.
const quarter = () => (Math.floor(Date.now() / 900000) + 1) * 900000;
const near = (key, value) => (value?.id === 'soon' && value.timeSlot ? {...value, date: new Date(quarter() + 330 * 60000).toISOString().slice(0, 10), timeSlot: new Date(quarter() + 330 * 60000).toISOString().slice(11, 16), otpUnlockAt: new Date(quarter() - 900000).toISOString(), ...(!s.live && {originalTotal: 1799, finalTotal: 1799, advanceAmount: 540, remainingAmount: 1259})} : value);
/** The demo list answers to the city and search box, like the real one. */
const find = (all, q) => {
  const salons = all.data.salons.filter(x => (!q.get('city') || x.city === q.get('city')) && (!q.get('search') || JSON.stringify(x).toLowerCase().includes(q.get('search').toLowerCase())));
  return {...all, data: {...all.data, salons, total: salons.length}};
};
let paid = false;
createServer((req, res) => {
  const {pathname: p, searchParams: q} = new URL(req.url, 'http://x');
  const origin = `http://${req.headers.host}`;
  const send = (type, body) => {res.writeHead(200, {'content-type': type, 'access-control-allow-origin': '*'}); res.end(body);};
  const json = (value, status = 200) => {res.statusCode = status; res.setHeader('content-type', 'application/json'); const text = fresh(JSON.stringify(value)).replaceAll('http://ORIGIN', origin); res.end(JSON.stringify(JSON.parse(text), near));};
  console.log(req.method, req.url);
  const photo = p.match(/^\/photos\/(1[0-4]|[1-9])\.jpg$/);
  if (photo) return send('image/jpeg', read(`./${set}/${photo[1]}.jpg`));
  if (p === '/test/checkout.js') return send('text/javascript', `var BASE=${JSON.stringify(origin)};${read('./checkout.js')}`);
  if (p === '/test/sign') return json(s.paid);
  const path = p.replace('/api/user/', '');
  if (req.method === 'GET') {
    if (s.demo && path === 'salons') return json(find(s.get.salons, q));
    if (s.demo && path === 'reviews') return json(s.get[`reviews/${q.get('salonId')}`]);
    if (/available-slots$/.test(path)) return json(s.demo ? s.get[`slots/${path.split('/')[1]}`] : s.get.slots);
    if (path === 'bookings') return json(s.get[paid ? 'bookings/paid' : 'bookings']);
    if (!s.demo && path === `bookings/${s.id}`) return json(s.get.booking);
    return s.get[path] ? json(s.get[path]) : json({success: false, message: 'Not found.'}, 404);
  }
  if (path.endsWith('/check')) return json({success: true, exists: true, isNewUser: false});
  if (path.endsWith('-otp') && !path.endsWith('verify-otp')) return json({success: true});
  if (path.endsWith('/verify-otp')) return json({success: true, token: 'sample', user: s.get['auth/me'].user});
  if (path === 'try-on/looks') {
    const parts = [];
    return req.on('data', d => parts.push(d)).on('end', () => {
      const body = Buffer.concat(parts);
      // The photo must really arrive, as a JPEG with a file name.
      if (!/name="photo"; filename=/.test(body.toString('latin1')) || !body.includes(Buffer.from([0xff, 0xd8, 0xff]))) return json({success: false, message: 'No photo arrived.'}, 400);
      console.log('photo', body.length);
      json({success: true, data: {limitReached: false, image: `data:image/jpeg;base64,${read('./sample/2.jpg').toString('base64')}`, usage: {...s.get['try-on'].data.usage, userRemaining: 2}}});
    });
  }
  if (path === 'memberships/booking-preview') return json(s.plan);
  if (path === 'bookings/pricing-preview') return json(s.price);
  if (path === 'coupons/validate') return json(s.coupon);
  if (path === 'bookings') return json(s.made, 201);
  // A live order opens Razorpay's own page, which cannot be paid here, so the booking counts as paid from then on.
  if (path.endsWith('/create-order')) {paid ||= !!s.live; return json(s.order);}
  if (path.endsWith('/verify')) {paid = true; return json(s.verify);}
  return json({success: true});
}).listen(Number(process.argv[2] || 8090), '0.0.0.0', () => console.log('ready'));
