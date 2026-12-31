import {origin, phone, press, see, shot, small, step, test} from './kit.mjs';
const saved = (page, key) => page.evaluate(k => JSON.parse(localStorage.getItem(k)), key);
await test(async () => {
  const page = await phone({fresh: true, geolocation: {latitude: 17.4483, longitude: 78.3915}, permissions: ['geolocation']});
  await step('first open shows the welcome', async () => {await page.goto(origin); await see(page, 'Get started'); await page.getByRole('img', {name: 'SalonGo'}).first().waitFor(); await shot(page, '70-welcome');});
  await step('choose services', async () => {await press(page, 'Get started'); await press(page, 'Nails', 'checkbox'); await press(page, 'Hair', 'checkbox'); if (await page.getByRole('checkbox', {name: 'Spa'}).count()) throw new Error('Spa is still offered'); await shot(page, '71-likes'); await press(page, 'Continue');});
  await step('use my location', async () => {
    await see(page, /Find salons/); await shot(page, '72-place'); await press(page, 'Use my location'); await see(page, 'Nearby salons'); await see(page, /[\d.]+ km/); await shot(page, '73-home');
    if ((await saved(page, 'salongo.picks')).join() !== 'Nails,Hair') throw new Error('choices were not kept');
    const first = await page.getByRole('button', {name: / salons$/}).filter({visible: true}).first().getAttribute('aria-label');
    if (!['Hair salons', 'Nails salons'].includes(first)) throw new Error('liked services should come first, not ' + first);
  });
  await step('shown once, and the area is kept', async () => {await page.reload(); await see(page, 'Nearby salons'); if (await page.getByText('Get started').count()) throw new Error('welcome shown twice');});
  await step('map around me', async () => {await press(page, /^Map/); await page.getByRole('button', {name: 'Glow Studio', exact: true}).click(); await shot(page, '74-map');});
  const other = await phone({fresh: true});
  await step('choose a city instead', async () => {
    await other.goto(origin); await press(other, 'Get started'); await press(other, 'Skip'); await press(other, 'Choose a city'); await press(other, 'Pune'); await see(other, 'Salons in Pune'); await see(other, 'Fresh Cut');
  });
  const third = await phone({fresh: true});
  await step('sign in from the welcome', async () => {
    await third.goto(origin); await press(third, 'I have an account'); await third.getByLabel('Phone number').fill('9876543210'); await press(third, 'Send code'); await third.getByLabel('6-digit code').fill('123456');
    await see(third, /What do you/); await press(third, 'Skip'); await press(third, 'Skip'); await see(third, 'Hi Riya');
  });
  await step('book again keeps the services', async () => {await small(third); await press(third, /^Book again, Glow Studio/); await see(third, '1 service'); await third.getByRole('checkbox', {name: /^Haircut and styling/, checked: true}).filter({visible: true}).waitFor(); await shot(third, '75-again');});
});
