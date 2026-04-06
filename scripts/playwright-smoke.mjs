import { chromium } from 'playwright';

const baseUrl = process.env.SMOKE_BASE_URL || 'http://127.0.0.1:4322';

async function assertCartScenario(page) {
  await page.goto(`${baseUrl}/product/belarus-ornament-core-tee`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'В корзину' }).click();
  await page.getByRole('heading', { name: 'Корзина' }).waitFor({ state: 'visible' });
  await page.getByLabel('Корзина').getByRole('heading', { name: 'Belarus Ornament Core Tee' }).waitFor({ state: 'visible' });
  await page.getByRole('button', { name: 'Отправить заказ' }).waitFor({ state: 'visible' });
}

async function assertAccountScenario(page) {
  await page.goto(`${baseUrl}/account/sign-in`, { waitUntil: 'networkidle' });
  const signInForm = page.locator('form').first();

  await signInForm.getByLabel('Email').fill('demo@example.com');
  await signInForm.getByLabel('Имя').fill('Никита');
  await signInForm.getByRole('button', { name: 'Получить код' }).click();
  const code = (await page.locator('text=/^\\d{6}$/').textContent())?.trim();

  if (!code) {
    throw new Error('Demo code was not shown on sign-in page.');
  }

  await page.getByLabel('Код').fill(code);
  await page.getByRole('button', { name: 'Войти' }).click();
  await page.waitForURL(new RegExp(`${baseUrl.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}/account/?$`));
  await page.getByText('Доступно бонусов').waitFor({ state: 'visible' });
  await page.locator('article').filter({ hasText: 'Доступно бонусов' }).getByText('150 ★', { exact: true }).waitFor({ state: 'visible' });
}

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();

try {
  await assertCartScenario(page);
  console.log('cart:ok');
  await assertAccountScenario(page);
  console.log('account:ok');
} finally {
  await browser.close();
}
