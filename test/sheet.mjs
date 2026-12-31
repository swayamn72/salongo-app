import {as, origin, phone, press, see, sheet, sheetIs, shot, small, step, test, token} from './kit.mjs';
const api = (t, path) => fetch(`${origin}/api/user/${path}`, {headers: {authorization: `Bearer ${t}`}}).then(r => r.json()).then(r => r.data);
await test(async () => {
  const t = await token('9876543210');
  const page = await phone();
  await as(page, t);
  await step('opens at half the screen with everything about the visit', async () => {
    await page.goto(origin); await sheetIs(page, true); await shot(page, '80-sheet');
    for (const text of ['Aroma massage', 'Advance paid', '₹180', 'Pending at salon', '₹420', 'Check-in OTP', 'Show this when you arrive']) await see(page, text);
    const top = (await sheet(page).boundingBox()).y / 852; if (top < 0.48 || top > 0.56) throw new Error('starts at ' + top);
  });
  const drag = async by => {const box = await sheet(page).boundingBox(); const x = box.x + 120, y = box.y + 30; await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x, y + by / 2, {steps: 4}); await page.mouse.move(x, y + by, {steps: 4}); await page.mouse.up();};
  await step('swiping down leaves a tenth of the screen, swiping up opens it', async () => {
    await drag(250); await sheetIs(page, false); await shot(page, '81-small');
    const {height, y} = await sheet(page).boundingBox(); if (Math.abs(height - 85) > 2) throw new Error('height ' + height); if (Math.abs(y + height - (852 - 66)) > 3) throw new Error('not above the tab bar: ' + (y + height));
    const shown = () => page.getByText('Advance paid').filter({visible: true}).last().evaluate(e => {let o = 1; for (; e; e = e.parentElement) o *= +getComputedStyle(e).opacity; return o;});
    if (await shown() > 0.01) throw new Error('the details show under the strip');
    await drag(-250); await sheetIs(page, true); await page.waitForTimeout(400); if (await shown() < 0.99) throw new Error('the details stay faded');
  });
  await step('stays small on the other tabs', async () => {
    await small(page); for (const tab of ['Explore', 'Saved', 'Profile', 'Bookings']) {await page.getByRole('tab', {name: tab}).or(page.getByRole('link', {name: tab})).last().click(); await sheetIs(page, false);} await shot(page, '82-bookings-small');
  });
  await step('coming back to the app opens it', async () => {
    const away = hidden => page.evaluate(h => {Object.defineProperty(document, 'visibilityState', {configurable: true, get: () => (h ? 'hidden' : 'visible')}); document.dispatchEvent(new Event('visibilitychange'));}, hidden);
    await away(true); await away(false); await sheetIs(page, true);
  });
  const later = await phone(); await as(later, t);
  await step('opens again after ten minutes, not before', async () => {
    await later.clock.install(); await later.goto(origin); await small(later);
    await later.clock.fastForward('09:30'); await later.waitForTimeout(500); await sheetIs(later, false);
    await later.clock.fastForward('00:31'); await sheetIs(later, true);
  });
  const early = await phone(); await as(early, t);
  await step('counts down, and the OTP opens 15 minutes before', async () => {
    const soon = await api(t, 'bookings/soon'); const slot = new Date(`${soon.date}T${soon.timeSlot}:00+05:30`).getTime();
    await early.clock.install({time: slot - 15 * 60000 - 3723000}); await early.goto(origin); await sheetIs(early, true); await see(early, 'Unlocks 15 minutes before your appointment'); await shot(early, '83-locked');
    if (await early.getByText('Show this when you arrive').count()) throw new Error('the OTP is out too early');
    const left = () => early.getByRole('timer').filter({visible: true}).last().innerText(); const one = await left(); await early.waitForTimeout(2200); if (one === await left()) throw new Error('the countdown stands still');
    await early.clock.fastForward('01:02:05'); await see(early, 'Show this when you arrive'); await shot(early, '84-open');
    await early.goto(origin + '/booking/soon'); await see(early, 'Check-in OTP'); await see(early, 'Advance paid'); await shot(early, '85-booking');
  });
  const night = await phone({colorScheme: 'dark'}); await as(night, t);
  await step('dark, and a small phone', async () => {
    await night.goto(origin); await sheetIs(night, true); await shot(night, '86-dark');
    const tiny = await phone({viewport: {width: 360, height: 640}}); await as(tiny, t); await tiny.goto(origin); await sheetIs(tiny, true); await shot(tiny, '87-tiny'); await small(tiny); await shot(tiny, '88-tiny-small');
  });
});
