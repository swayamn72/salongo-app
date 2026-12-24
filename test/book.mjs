import {origin, phone, press, see, shot, step, test} from './kit.mjs';
const mobile = `90${String(Date.now()).slice(-8)}`;
await test(async () => {
  const page = await phone();
  await step('choose services as a guest', async () => {
    await page.goto(origin + '/salon/glow'); await see(page, 'Hair spa');
    await press(page, /^Haircut and styling/, 'checkbox'); await press(page, /^Hair spa/, 'checkbox'); await see(page, '2 services'); await shot(page, '20-chosen');
    await press(page, /Choose time/);
  });
  await step('new customer signs up', async () => {
    await page.getByLabel('Phone number').fill(mobile); await shot(page, '22-sign-in'); await press(page, 'Send code');
    await page.getByLabel('First name').fill('Asha'); await page.getByLabel('Last name').fill('Rao'); await shot(page, '23-name'); await press(page, 'Send code');
    await page.getByLabel('6-digit code').fill('000000'); await page.waitForTimeout(1000); await shot(page, '24-wrong-code');
    await page.getByLabel('6-digit code').fill('123456');
  });
  const times = () => page.getByRole('button', {name: /^\d+:\d\d [AP]M$/}).filter({visible: true});
  await step('choose a day, stylist and time', async () => {
    await page.waitForTimeout(700); await shot(page, '205-today'); await page.getByRole('button', {name: /^\w{3} \d+$/}).filter({visible: true}).nth(2).click();
    await press(page, 'Priya'); await times().first().waitFor(); await page.waitForTimeout(500); await times().nth(3).click(); await shot(page, '21-time'); await press(page, /Continue/);
  });
  await step('review and coupon', async () => {
    await see(page, 'Total'); await press(page, 'Add a coupon'); await page.getByRole('textbox').filter({visible: true}).last().fill('welcome10'); await shot(page, '25-coupon');
    await press(page, /Apply/); await see(page, 'Coupon WELCOME10'); await shot(page, '26-review'); await press(page, /^Pay ₹/);
  });
  const frame = page.frameLocator('iframe[title=Payment]').last();
  await step('failed payment, then paid', async () => {
    await frame.getByText('Fail', {exact: true}).click(); await see(page, 'Not paid yet'); await shot(page, '27-not-paid');
    await press(page, 'Try again'); await frame.getByText('Pay now').click(); await see(page, 'You are booked'); await shot(page, '28-done');
  });
  await step('booking details', async () => {await press(page, 'View booking'); await see(page, 'Confirmed'); await page.waitForTimeout(700); await shot(page, '29-booking');});
  await step('move it', async () => {
    await press(page, 'Change time'); await times().first().waitFor(); await times().last().click(); await shot(page, '30-move');
    await press(page, 'Change time'); await see(page, /with Priya|Any stylist/); await page.waitForTimeout(1200); await shot(page, '31-moved');
  });
  await step('cancel it', async () => {
    await press(page, /Cancel booking/); await see(page, 'You will get back'); await shot(page, '32-cancel'); await page.waitForTimeout(500); await press(page, 'Cancel booking'); await see(page, 'Cancelled'); await shot(page, '33-cancelled');
  });
});
