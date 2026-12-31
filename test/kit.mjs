// Browser helpers. Start ../standin/start.sh first, then: node test/<name>.mjs [screenshot folder]
import {mkdirSync} from 'node:fs';
import {createRequire} from 'node:module';
const {chromium} = createRequire(process.env.PLAYWRIGHT_FROM || new URL('../../../EsportsMarketplace/Aegis/package.json', import.meta.url))('playwright');

export const origin = process.env.APP_URL || 'http://localhost:8090';
const shots = process.argv[2];
if (shots) mkdirSync(shots, {recursive: true});
const errors = [];
let browser, last;
export async function phone({fresh, ...options} = {}) {
  const context = await browser.newContext({viewport: {width: 393, height: 852}, deviceScaleFactor: 1.5, hasTouch: true, isMobile: true, timezoneId: 'Asia/Kolkata', ...options});
  if (!fresh) await context.addInitScript(() => localStorage.setItem('salongo.welcomed', 'true'));
  const page = last = await context.newPage();
  page.setDefaultTimeout(10000);
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => {if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text().slice(0, 400));});
  page.on('response', r => {if (r.status() >= 500) errors.push(`${r.status()} ${r.url()}`);});
  return page;
}
export const shot = async (page, name) => {if (shots) {await page.waitForTimeout(600); await page.screenshot({path: `${shots}/${name}.png`});}};
// Screens underneath stay mounted, so the last visible match is the one on top.
export const press = (page, name, role = 'button') => page.getByRole(role, {name}).filter({visible: true}).last().click();
export const see = (page, text) => page.getByText(text).filter({visible: true}).last().waitFor();
/** The current appointment's sheet. Its top row opens it and makes it small. */
export const sheet = page => page.getByRole('button', {name: /^Your booking, /}).filter({visible: true}).last();
export const sheetIs = async (page, open) => {await page.locator(`[aria-label^="Your booking, "][aria-expanded="${open}"]`).filter({visible: true}).last().waitFor(); await page.waitForTimeout(450);};
export const small = async page => {await sheetIs(page, true); await sheet(page).click(); await sheetIs(page, false);};
export async function signIn(page, phone = '9876543210') {
  await page.goto(origin + '/sign-in');
  await page.getByLabel('Phone number').fill(phone);
  await press(page, 'Send code');
}
export const token = async phone => {
  const send = (path, body) => fetch(`${origin}/api/user/auth/phone/${path}`, {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify(body)}).then(r => r.json());
  const names = {firstName: 'Test', lastName: 'Person'};
  await send('send-otp', {phone, ...names});
  const r = await send('verify-otp', {phone, otp: '123456', ...names});
  if (!r.token) throw new Error(JSON.stringify(r));
  return r.token;
};
/** Opens the app already signed in. */
export const as = (page, t) => page.addInitScript(v => sessionStorage.setItem('salongo.token', v), t);
export const step = async (name, run) => {await run(); console.log('ok', name);};
export async function test(run) {
  browser = await chromium.launch({channel: 'msedge'});
  try {
    await run();
    if (errors.length) throw new Error('browser errors:\n' + [...new Set(errors)].join('\n'));
    console.log('PASSED');
  } catch (e) {
    console.log('FAILED', e.message.slice(0, 1500), last?.url(), [...new Set(errors)].join('\n').slice(0, 1500));
    if (shots && last) await last.screenshot({path: `${shots}/failed.png`}).catch(() => {});
    process.exitCode = 1;
  } finally {await browser.close();}
}
