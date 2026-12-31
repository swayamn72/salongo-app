import {origin, phone, press, see, shot, step, test} from './kit.mjs';
await test(async () => {
  const page = await phone();
  await step('home', async () => {await page.goto(origin); await see(page, 'Glow Studio'); await shot(page, '01-home');});
  await step('search', async () => {
    await page.goto(origin + '/search'); await see(page, 'Terra Hair');
    await page.getByRole('textbox').filter({visible: true}).last().fill('beard'); await see(page, 'Brass & Blade'); await shot(page, '02-search');
  });
  await step('filters', async () => {await page.goto(origin + '/filters'); await page.waitForTimeout(800); await shot(page, '03-filters');});
  await step('place', async () => {await page.goto(origin + '/place'); await see(page, 'Pune'); await shot(page, '04-place');});
  await step('salon', async () => {
    await page.goto(origin + '/salon/glow'); await see(page, /^Hair$/); await page.waitForTimeout(400); await shot(page, '05-salon');
    if (await page.getByRole('checkbox', {name: /^Hair spa/}).count()) throw new Error('services show before their category is opened');
    await press(page, /^Hair, 3 services, from ₹479/); await see(page, 'Root touch-up'); await shot(page, '05-salon-open');
    const names = await page.getByRole('checkbox').filter({visible: true}).evaluateAll(all => all.map(x => x.getAttribute('aria-label').split(',')[0]));
    if (names.slice(0, 3).join() !== 'Haircut and styling,Hair spa,Root touch-up') throw new Error('not cheapest first: ' + names);
    await press(page, /^Hair, 3 services/); await page.getByRole('checkbox', {name: /^Hair spa/}).waitFor({state: 'detached'});
    await press(page, 'Reviews', 'tab'); await see(page, 'Ananya R.'); await shot(page, '06-reviews');
    await press(page, 'About', 'tab'); await see(page, /sample salon/); await shot(page, '07-about');
  });
  await step('no photo, no reviews', async () => {await page.goto(origin + '/salon/pune'); await press(page, /^Hair, /); await see(page, 'Kids haircut'); await shot(page, '08-plain-salon');});
  await step('guest tabs', async () => {
    await page.goto(origin + '/bookings'); await see(page, 'Your bookings live here'); await page.goto(origin + '/profile'); await see(page, 'Hello'); await shot(page, '09-guest');
  });
  await step('category tile', async () => {await page.goto(origin); if (await page.getByRole('button', {name: 'Spa salons'}).count()) throw new Error('Spa is still on the home screen'); await press(page, 'Beard salons'); await see(page, '2 salons'); await see(page, 'Brass & Blade');});
  await step('top services', async () => {
    await page.goto(origin); await see(page, 'Top services'); const box = await page.getByText('Top services').boundingBox(); if (box.y > 420) throw new Error('Top services is too low: ' + box.y);
    await press(page, 'Hot towel shave, find salons'); await see(page, 'Brass & Blade'); await shot(page, '11-top-service');
    if (await page.getByRole('textbox').filter({visible: true}).last().inputValue() !== 'Hot towel shave') throw new Error('the service was not searched');
  });
  await step('map', async () => {
    await page.goto(origin); await press(page, /^Map/); await press(page, 'Offers only'); await page.getByRole('button', {name: 'Stillwater Spa', exact: true}).waitFor(); await shot(page, '12-map');
    if (await page.getByRole('button', {name: 'Brass & Blade', exact: true}).count()) throw new Error('a salon without an offer is still shown');
  });
  const night = await phone({colorScheme: 'dark'});
  await step('dark', async () => {
    await night.goto(origin); await see(night, 'Glow Studio'); await shot(night, '10-home-dark');
    await night.goto(origin + '/salon/glow'); await press(night, /^Hair, /); await see(night, 'Hair spa'); await shot(night, '11-salon-dark');
  });
});
