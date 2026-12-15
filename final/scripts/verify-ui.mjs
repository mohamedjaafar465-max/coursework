/**
 * Browser-level smoke test for the main CampusHub interactions.
 * Usage: npm run test:ui (API on :5000, Vite app on :5173)
 */
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';

const baseUrl = process.env.APP_URL || 'http://localhost:5173';
const executablePath = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const browser = await puppeteer.launch({ executablePath, headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 900 });

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function clickText(text, selector = 'button') {
  await page.waitForFunction(
    ({ selector: sel, text: label }) => [...document.querySelectorAll(sel)].some((element) => element.textContent.includes(label)),
    { timeout: 10000 },
    { selector, text }
  );
  await page.evaluate(({ selector: sel, text: label }) => {
    const element = [...document.querySelectorAll(sel)].find((item) => item.textContent.includes(label));
    element.click();
  }, { selector, text });
}

async function fill(selector, value) {
  await page.waitForSelector(selector);
  await page.$eval(selector, (element, nextValue) => {
    const prototype = element.tagName === 'SELECT'
      ? HTMLSelectElement.prototype
      : element.tagName === 'TEXTAREA'
        ? HTMLTextAreaElement.prototype
        : HTMLInputElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(prototype, 'value').set;
    setter.call(element, nextValue);
    element.dispatchEvent(new Event('input', { bubbles: true }));
    element.dispatchEvent(new Event('change', { bubbles: true }));
  }, value);
}

async function waitForText(text) {
  await page.waitForFunction((label) => document.body.innerText.includes(label), { timeout: 12000 }, text);
}

async function loginViaForm(email, password, expectedPath) {
  await page.goto(`${baseUrl}/login`, { waitUntil: 'networkidle0' });
  await fill('#email', email);
  await fill('#password', password);
  await page.click('button[type="submit"]');
  await page.waitForFunction((path) => window.location.pathname === path, { timeout: 15000 }, expectedPath);
}

try {
  // --- Student: login, search, register, cancel ---
  await loginViaForm('student@campushub.edu', 'Student@123', '/');
  await waitForText('Welcome back, John!');
  console.log('PASS student login form');

  await page.goto(`${baseUrl}/events`, { waitUntil: 'networkidle0' });
  await fill('.toolbar .search-box input', 'innovation');
  await wait(700);
  const searchTitles = await page.$$eval('.event-card h3', (items) => items.map((item) => item.textContent));
  assert.ok(searchTitles.some((title) => title.includes('Tech Innovation Summit')));
  console.log('PASS event search');

  await fill('.toolbar .search-box input', '');
  await wait(700);
  await page.evaluate(() => {
    const card = [...document.querySelectorAll('.event-card')].find((item) => item.querySelector('h3')?.textContent.includes('Basketball'));
    const button = [...card.querySelectorAll('button')].find((item) => item.textContent.trim() === 'Register');
    button.click();
  });
  await waitForText('You are registered');
  console.log('PASS student registration from event card');

  await page.goto(`${baseUrl}/bookings`, { waitUntil: 'networkidle0' });
  await page.evaluate(() => {
    const row = [...document.querySelectorAll('tbody tr')].find((item) => item.textContent.includes('Basketball'));
    [...row.querySelectorAll('button')].find((item) => item.textContent.includes('Cancel')).click();
  });
  await clickText('Cancel booking');
  await waitForText('Booking cancelled');
  console.log('PASS booking cancellation with confirmation dialog');

  // --- Admin: login, create, edit, delete ---
  await page.evaluate(() => localStorage.clear());
  await loginViaForm('admin@campushub.edu', 'Admin@123', '/admin');
  await waitForText('University activity overview');
  console.log('PASS admin login and dashboard');

  await page.goto(`${baseUrl}/admin/events`, { waitUntil: 'networkidle0' });
  await clickText('Create event');
  await fill('#event-title', 'UI Verification Event');
  await fill('#event-description', 'This event is created and removed by the automated browser smoke test.');
  await fill('#event-location', 'Test Room 1');
  await page.click('.modal-footer button[type="submit"]');
  await waitForText('New event created successfully.');
  console.log('PASS admin create event');

  await fill('.toolbar .search-box input', 'UI Verification Event');
  await wait(700);
  await page.evaluate(() => {
    const row = [...document.querySelectorAll('tbody tr')].find((item) => item.textContent.includes('UI Verification Event'));
    [...row.querySelectorAll('button')].find((item) => item.textContent.includes('Edit')).click();
  });
  await fill('#event-title', 'UI Verification Event Edited');
  await page.click('.modal-footer button[type="submit"]');
  await waitForText('Event updated successfully.');
  console.log('PASS admin edit event');

  await fill('.toolbar .search-box input', 'UI Verification Event Edited');
  await wait(700);
  await page.evaluate(() => {
    const row = [...document.querySelectorAll('tbody tr')].find((item) => item.textContent.includes('UI Verification Event Edited'));
    [...row.querySelectorAll('button')].find((item) => item.querySelector('svg') && item.className.includes('danger')).click();
  });
  await clickText('Delete event');
  await waitForText('Event deleted successfully.');
  console.log('PASS admin delete event with confirmation dialog');
} finally {
  await browser.close();
}

console.log('All browser-level checks passed.');
