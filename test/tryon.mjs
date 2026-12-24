import {fileURLToPath} from 'node:url';
import {as, origin, phone, press, see, shot, step, test, token} from './kit.mjs';
const face = fileURLToPath(new URL('sample/2.jpg', import.meta.url));
await test(async () => {
  const page = await phone();
  const create = page => page.getByRole('button', {name: 'Try Low Fade'}).filter({visible: true}).last();
  const add = async () => {const chosen = page.waitForEvent('filechooser'); await press(page, 'Choose from my photos'); await (await chosen).setFiles(face); await see(page, 'Change photo');};
  await as(page, await token('9' + String(Date.now()).slice(-9)));
  await step('opens from home', async () => {await page.goto(origin); await press(page, 'Try a hairstyle on your photo'); await see(page, 'Start with your photo'); await shot(page, '60-start');});
  await step('needs a photo, a style and consent', async () => {
    await press(page, 'Men'); await press(page, /^Low Fade/, 'radio'); if (await create(page).isEnabled()) throw new Error('no photo yet');
    await add(); if (await create(page).isEnabled()) throw new Error('no consent yet');
    await press(page, 'Copper', 'radio'); await press(page, /18 or older/, 'checkbox'); await see(page, '3 of 3 looks left today'); await shot(page, '61-ready');
  });
  await step('creates and compares', async () => {
    await create(page).click(); await see(page, 'Creating your Low Fade'); await see(page, 'AI preview'); await page.waitForTimeout(500); await shot(page, '62-look');
    const box = await page.getByRole('slider').boundingBox(); await page.mouse.move(box.x + box.width / 2, box.y + 100); await page.mouse.down(); await page.mouse.move(box.x + box.width * 0.9, box.y + 100, {steps: 5}); await page.mouse.up();
    await page.getByText('AI preview', {exact: true}).waitFor({state: 'detached'}); await shot(page, '63-before');
  });
  await step('stops at the daily limit', async () => {
    for (const left of [2, 1]) {await press(page, 'Try another look'); await see(page, `${left} of 3 looks left today`); await create(page).click(); await see(page, 'Find a hair salon');}
    await press(page, 'Back to hairstyles'); await see(page, /You have used your looks for today/); await shot(page, '64-limit');
  });
});
