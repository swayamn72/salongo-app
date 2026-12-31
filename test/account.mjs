import {fileURLToPath} from 'node:url';
import {origin, phone, press, see, sheet, shot, signIn, small, step, test} from './kit.mjs';
await test(async () => {
  const page = await phone();
  await step('returning customer', async () => {await signIn(page); await page.getByLabel('6-digit code').fill('123456'); await page.waitForURL(u => !u.pathname.includes('sign-in')); await sheet(page).waitFor(); await shot(page, '40-home');});
  const open = async (path, text, name) => {await page.goto(origin + path); await see(page, text); await shot(page, name);};
  await step('bookings', async () => {await open('/bookings', 'Stillwater Spa', '41-bookings'); await small(page); await press(page, 'Past', 'tab'); await see(page, 'Completed'); await shot(page, '42-past');
    await page.getByText('Completed').filter({visible: true}).first().click(); await see(page, 'Paid at salon'); await shot(page, '43-completed');});
  await step('check-in code', () => open('/booking/soon', /\d ?\d ?\d ?\d ?\d/, '43-code'));
  await step('rate a visit', async () => {
    await open('/booking/past', 'Rate your visit', '44-past'); await press(page, 'Rate your visit'); await see(page, 'How was Glow Studio?'); await press(page, '4 stars');
    await page.getByRole('textbox').filter({visible: true}).last().fill('Neat work'); await shot(page, '44-rate'); await press(page, 'Send review');
    await page.waitForURL(/booking\/past/); await page.goto(origin + '/salon/glow'); await press(page, 'Reviews', 'tab'); await see(page, 'Neat work');
  });
  await step('profile', () => open('/profile', 'Riya Sen', '45-profile'));
  await step('saved', () => open('/saved', 'Stillwater Spa', '46-saved'));
  await step('notifications', () => open('/account/notes', 'Refund sent', '47-notes'));
  await step('edit', () => open('/account/edit', 'First name', '48-edit'));
  await step('profile photo', async () => {
    const chosen = page.waitForEvent('filechooser'); await press(page, 'Change photo');
    const saved = page.waitForResponse(r => r.url().endsWith('/profile/picture'));
    await (await chosen).setFiles(fileURLToPath(new URL('sample/2.jpg', import.meta.url)));
    if (!(await saved).ok()) throw new Error('photo refused: ' + await (await saved).text());
  });
  await step('help', () => open('/account/help', /refund/i, '49-help'));
  await step('memberships', async () => {await open('/membership', 'Glow Gold', '50-plans'); await open('/membership/plan-1', /Hair spa/, '51-plan');});
  await step('book with a plan', async () => {
    await page.goto(origin + '/salon/glow'); await press(page, /^Hair, /); await press(page, /^Hair spa/, 'checkbox'); await press(page, 'Choose time'); await page.waitForTimeout(700);
    await page.getByRole('button', {name: /^\w{3} \d+$/}).filter({visible: true}).nth(1).click();
    await page.getByRole('button', {name: /^\d+:\d\d [AP]M$/}).filter({visible: true}).nth(4).click(); await press(page, 'Continue'); await see(page, 'Glow Gold'); await shot(page, '516-plan-review');
    await press(page, 'Confirm booking'); await see(page, 'You are booked'); await shot(page, '517-plan-done');
  });
  await step('dark appearance', async () => {
    await page.goto(origin + '/profile'); await small(page); await press(page, /Appearance/); await shot(page, '52-appearance'); await press(page, /Dark/, 'radio').catch(() => press(page, /Dark/)); await page.waitForTimeout(500);
    await page.goto(origin + '/bookings'); await see(page, 'Stillwater Spa'); await shot(page, '53-bookings-dark'); await page.goto(origin + '/booking/soon'); await page.waitForTimeout(1200); await shot(page, '54-code-dark');
  });
});
