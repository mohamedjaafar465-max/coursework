/**
 * Capture real UI screenshots for README.md.
 * Usage: npm run screenshots
 * Requires the API on :5000, the Vite app on :5173 and a local Chrome/Edge install.
 */
import puppeteer from 'puppeteer-core';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outputDir = path.join(root, 'docs', 'screenshots');
const baseUrl = process.env.APP_URL || 'http://localhost:5173';
const apiUrl = process.env.VITE_API_URL || 'http://localhost:5000/api';
const executablePath = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';

const browser = await puppeteer.launch({
  executablePath,
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage']
});

const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function login(email, password, expectedPath) {
  await page.goto(`${baseUrl}/login`, { waitUntil: 'networkidle0' });
  const user = await page.evaluate(async ({ url, email: userEmail, password: userPassword }) => {
    const response = await fetch(`${url}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: userEmail, password: userPassword })
    });
    const data = await response.json();
    if (!data.success) throw new Error(data.error?.message || 'Login failed');
    localStorage.setItem('campushub_token', data.token);
    localStorage.setItem('campushub_user', JSON.stringify(data.user));
    return data.user;
  }, { url: apiUrl, email, password });

  await page.goto(`${baseUrl}${expectedPath}`, { waitUntil: 'networkidle0' });
  await page.waitForFunction((path) => window.location.pathname === path, { timeout: 15000 }, expectedPath);
  await wait(1000);
  console.log(`Capturing as ${user.name} (${user.role})`);
}

async function shoot(name) {
  await wait(600);
  await page.screenshot({ path: path.join(outputDir, `${name}.png`) });
  console.log(`Saved docs/screenshots/${name}.png`);
}

try {
  await login('student@campushub.edu', 'Student@123', '/');
  await shoot('student-dashboard');

  await page.goto(`${baseUrl}/events`, { waitUntil: 'networkidle0' });
  await shoot('events-catalogue');

  await page.goto(`${baseUrl}/bookings`, { waitUntil: 'networkidle0' });
  await shoot('my-bookings');

  await page.evaluate(() => localStorage.clear());
  await login('admin@campushub.edu', 'Admin@123', '/admin');
  await shoot('admin-dashboard');

  await page.goto(`${baseUrl}/admin/events`, { waitUntil: 'networkidle0' });
  await shoot('admin-events');
} finally {
  await browser.close();
}
