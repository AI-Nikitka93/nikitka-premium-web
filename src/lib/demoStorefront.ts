export type DemoPreferredContact = 'email' | 'telegram' | 'phone';
export type DemoOrderStatusCode =
  | 'new'
  | 'awaiting_payment'
  | 'pending'
  | 'confirmed'
  | 'shipped'
  | 'completed'
  | 'cancelled';

export interface DemoCheckoutItemInput {
  id: number;
  title: string;
  quantity: number;
  priceStars: number;
  sku: string;
  sizeLabel?: string;
}

export interface DemoAccountSummary {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  telegramHandle: string;
  preferredContact: DemoPreferredContact;
  loyaltyBalance: number;
  loyaltyPending: number;
  loyaltyTier: string;
  createdAt: string;
  lastLoginAt: string | null;
}

export interface DemoAccountOrder {
  intentId: string;
  totalStars: number;
  status: string;
  statusCode: DemoOrderStatusCode;
  statusDescription: string;
  customerName: string;
  customerContact: string;
  customerNote: string;
  createdAt: string;
  updatedAt: string;
  itemCount: number;
  items: DemoCheckoutItemInput[];
  accountId: string | null;
}

export interface DemoLoyaltyTransaction {
  transactionId: string;
  direction: 'credit' | 'debit';
  amount: number;
  reason: string;
  status: 'available' | 'pending' | 'used' | 'expired';
  note: string;
  orderRef: string;
  createdAt: string;
  expiresAt: string | null;
}

export interface DemoAccountDashboard {
  account: DemoAccountSummary;
  recentOrders: DemoAccountOrder[];
  recentTransactions: DemoLoyaltyTransaction[];
  totalOrders: number;
}

export interface DemoOrderStatusMeta {
  code: DemoOrderStatusCode;
  label: string;
  description: string;
  step: number;
  totalSteps: number;
  tone: 'brand' | 'success' | 'danger';
}

export interface DemoOrderTimelineStep {
  label: string;
  description: string;
  state: 'complete' | 'current' | 'upcoming' | 'cancelled';
}

interface DemoPendingLoginCode {
  email: string;
  fullName: string;
  code: string;
  expiresAt: string;
}

const DEMO_ACCOUNT_KEY = 'nikitka-premium-demo-account:v1';
const DEMO_SESSION_KEY = 'nikitka-premium-demo-session:v1';
const DEMO_LOGIN_CODE_KEY = 'nikitka-premium-demo-login-code:v1';
const DEMO_ORDERS_KEY = 'nikitka-premium-demo-orders:v1';
const DEMO_TRANSACTIONS_KEY = 'nikitka-premium-demo-transactions:v1';
const LOGIN_CODE_TTL_MS = 15 * 60 * 1000;
const WELCOME_BONUS_STARS = 150;

function isBrowser(): boolean {
  return typeof window !== 'undefined';
}

function readStorage<T>(key: string, fallback: T): T {
  if (!isBrowser()) {
    return fallback;
  }

  try {
    const rawValue = window.localStorage.getItem(key);
    return rawValue ? (JSON.parse(rawValue) as T) : fallback;
  } catch (error) {
    console.error(`Failed to read demo storage: ${key}`, error);
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T): void {
  if (!isBrowser()) {
    return;
  }

  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error(`Failed to write demo storage: ${key}`, error);
  }
}

function removeStorage(key: string): void {
  if (!isBrowser()) {
    return;
  }

  try {
    window.localStorage.removeItem(key);
  } catch (error) {
    console.error(`Failed to remove demo storage: ${key}`, error);
  }
}

function generateId(prefix: string): string {
  const randomPart = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `${prefix}-${randomPart}`;
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function safeText(value: string | null | undefined): string {
  return (value ?? '').replace(/\s+/g, ' ').trim();
}

function formatIsoDate(iso: string): string {
  return new Intl.DateTimeFormat('ru-RU', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso));
}

function computeTier(balance: number): string {
  if (balance >= 600) {
    return 'Heritage Circle';
  }

  if (balance >= 150) {
    return 'Forest Member';
  }

  return 'Member';
}

function getStoredAccount(): DemoAccountSummary | null {
  return readStorage<DemoAccountSummary | null>(DEMO_ACCOUNT_KEY, null);
}

function setStoredAccount(account: DemoAccountSummary): void {
  writeStorage(DEMO_ACCOUNT_KEY, account);
}

function getStoredOrders(): DemoAccountOrder[] {
  return readStorage<DemoAccountOrder[]>(DEMO_ORDERS_KEY, []);
}

function setStoredOrders(orders: DemoAccountOrder[]): void {
  writeStorage(DEMO_ORDERS_KEY, orders);
}

function getStoredTransactions(): DemoLoyaltyTransaction[] {
  return readStorage<DemoLoyaltyTransaction[]>(DEMO_TRANSACTIONS_KEY, []);
}

function setStoredTransactions(transactions: DemoLoyaltyTransaction[]): void {
  writeStorage(DEMO_TRANSACTIONS_KEY, transactions);
}

function addTransaction(transaction: DemoLoyaltyTransaction): void {
  const transactions = getStoredTransactions();
  setStoredTransactions([transaction, ...transactions]);
}

function createAccount(email: string, fullName: string): DemoAccountSummary {
  const now = new Date().toISOString();

  return {
    id: generateId('acct'),
    email,
    fullName: safeText(fullName) || 'Гость NIKITKA',
    phone: '',
    telegramHandle: '',
    preferredContact: 'email',
    loyaltyBalance: WELCOME_BONUS_STARS,
    loyaltyPending: 0,
    loyaltyTier: computeTier(WELCOME_BONUS_STARS),
    createdAt: formatIsoDate(now),
    lastLoginAt: formatIsoDate(now),
  };
}

export function getDemoAccount(): DemoAccountSummary | null {
  const sessionAccountId = readStorage<string | null>(DEMO_SESSION_KEY, null);
  const storedAccount = getStoredAccount();

  if (!sessionAccountId || !storedAccount || storedAccount.id !== sessionAccountId) {
    return null;
  }

  return storedAccount;
}

export function getDemoPreferredContactValue(account: DemoAccountSummary | null): string {
  if (!account) {
    return '';
  }

  if (account.preferredContact === 'telegram' && account.telegramHandle) {
    return account.telegramHandle;
  }

  if (account.preferredContact === 'phone' && account.phone) {
    return account.phone;
  }

  return account.email;
}

export function requestDemoLoginCode(email: string, fullName: string): {
  delivery: 'preview';
  previewCode: string;
  expiresAt: string;
} {
  const previewCode = `${Math.floor(100000 + Math.random() * 900000)}`;
  const expiresAt = new Date(Date.now() + LOGIN_CODE_TTL_MS).toISOString();

  writeStorage<DemoPendingLoginCode>(DEMO_LOGIN_CODE_KEY, {
    email: normalizeEmail(email),
    fullName: safeText(fullName),
    code: previewCode,
    expiresAt,
  });

  return {
    delivery: 'preview',
    previewCode,
    expiresAt,
  };
}

export function verifyDemoLoginCode(email: string, code: string, fullName: string): DemoAccountSummary {
  const pendingCode = readStorage<DemoPendingLoginCode | null>(DEMO_LOGIN_CODE_KEY, null);
  const normalizedEmail = normalizeEmail(email);

  if (!pendingCode || pendingCode.email !== normalizedEmail) {
    throw new Error('Сначала запросите demo-код.');
  }

  if (new Date(pendingCode.expiresAt).getTime() < Date.now()) {
    removeStorage(DEMO_LOGIN_CODE_KEY);
    throw new Error('Demo-код истек. Запросите новый.');
  }

  if (pendingCode.code !== code.trim()) {
    throw new Error('Неверный demo-код.');
  }

  let account = getStoredAccount();

  if (!account || account.email !== normalizedEmail) {
    account = createAccount(normalizedEmail, fullName || pendingCode.fullName);
    addTransaction({
      transactionId: generateId('txn'),
      direction: 'credit',
      amount: WELCOME_BONUS_STARS,
      reason: 'welcome_bonus',
      status: 'available',
      note: 'Приветственный бонус demo-кабинета.',
      orderRef: '',
      createdAt: formatIsoDate(new Date().toISOString()),
      expiresAt: null,
    });
  } else {
    account = {
      ...account,
      fullName: safeText(fullName) || account.fullName,
      lastLoginAt: formatIsoDate(new Date().toISOString()),
    };
  }

  account.loyaltyTier = computeTier(account.loyaltyBalance);
  setStoredAccount(account);
  writeStorage(DEMO_SESSION_KEY, account.id);
  removeStorage(DEMO_LOGIN_CODE_KEY);

  return account;
}

export function updateDemoAccountProfile(payload: {
  fullName: string;
  phone: string;
  telegramHandle: string;
  preferredContact: DemoPreferredContact;
}): DemoAccountSummary {
  const account = getDemoAccount();

  if (!account) {
    throw new Error('Требуется вход в demo-кабинет.');
  }

  const nextAccount: DemoAccountSummary = {
    ...account,
    fullName: safeText(payload.fullName) || account.fullName,
    phone: safeText(payload.phone),
    telegramHandle: safeText(payload.telegramHandle),
    preferredContact: payload.preferredContact,
    loyaltyTier: computeTier(account.loyaltyBalance),
  };

  setStoredAccount(nextAccount);
  return nextAccount;
}

export function logoutDemoAccount(): void {
  removeStorage(DEMO_SESSION_KEY);
}

export function describeDemoOrderStatus(statusCode: DemoOrderStatusCode): DemoOrderStatusMeta {
  const statusMap: Record<DemoOrderStatusCode, DemoOrderStatusMeta> = {
    new: {
      code: 'new',
      label: 'Новая заявка',
      description: 'Заявка сохранена в demo-кабинете и ждет подтверждения.',
      step: 1,
      totalSteps: 5,
      tone: 'brand',
    },
    awaiting_payment: {
      code: 'awaiting_payment',
      label: 'Ожидает оплаты',
      description: 'Менеджер подготовил заказ и ожидает подтверждения оплаты.',
      step: 2,
      totalSteps: 5,
      tone: 'brand',
    },
    pending: {
      code: 'pending',
      label: 'В работе',
      description: 'Заказ в обработке.',
      step: 3,
      totalSteps: 5,
      tone: 'brand',
    },
    confirmed: {
      code: 'confirmed',
      label: 'Подтвержден',
      description: 'Заказ подтвержден менеджером.',
      step: 3,
      totalSteps: 5,
      tone: 'brand',
    },
    shipped: {
      code: 'shipped',
      label: 'Отправлен',
      description: 'Заказ уже передан в доставку.',
      step: 4,
      totalSteps: 5,
      tone: 'success',
    },
    completed: {
      code: 'completed',
      label: 'Завершен',
      description: 'Заказ успешно завершен.',
      step: 5,
      totalSteps: 5,
      tone: 'success',
    },
    cancelled: {
      code: 'cancelled',
      label: 'Отменен',
      description: 'Маршрут заказа остановлен.',
      step: 1,
      totalSteps: 5,
      tone: 'danger',
    },
  };

  return statusMap[statusCode];
}

export function buildDemoOrderTimeline(statusCode: DemoOrderStatusCode): DemoOrderTimelineStep[] {
  const steps: DemoOrderTimelineStep[] = [
    {
      label: 'Заявка принята',
      description: 'Товары зафиксированы в заказе.',
      state: 'upcoming',
    },
    {
      label: 'Подтверждение',
      description: 'Менеджер сверяет детали и контакт.',
      state: 'upcoming',
    },
    {
      label: 'Сборка',
      description: 'Заказ собирается и готовится к выдаче.',
      state: 'upcoming',
    },
    {
      label: 'Отправка',
      description: 'Заказ передается в доставку.',
      state: 'upcoming',
    },
    {
      label: 'Завершение',
      description: 'Маршрут закрыт и заказ завершен.',
      state: 'upcoming',
    },
  ];

  if (statusCode === 'cancelled') {
    steps[0] = {
      ...steps[0],
      state: 'cancelled',
      description: 'Заявка была остановлена до завершения маршрута.',
    };
    return steps;
  }

  const completedStepsByStatus: Record<DemoOrderStatusCode, number> = {
    new: 1,
    awaiting_payment: 2,
    pending: 3,
    confirmed: 3,
    shipped: 4,
    completed: 5,
    cancelled: 0,
  };

  const activeStepIndex = Math.max(0, completedStepsByStatus[statusCode] - 1);

  return steps.map((step, index) => ({
    ...step,
    state: index < activeStepIndex ? 'complete' : index === activeStepIndex ? 'current' : 'upcoming',
  }));
}

export function submitDemoCheckoutIntent(payload: {
  customerName: string;
  customerContact: string;
  customerNote: string;
  items: DemoCheckoutItemInput[];
}): {
  intentId: string;
  totalStars: number;
} {
  const account = getDemoAccount();
  const now = new Date().toISOString();
  const totalStars = payload.items.reduce((total, item) => total + item.priceStars * item.quantity, 0);
  const statusMeta = describeDemoOrderStatus('new');
  const intentId = generateId('NIK');
  const nextOrder: DemoAccountOrder = {
    intentId,
    totalStars,
    status: statusMeta.label,
    statusCode: statusMeta.code,
    statusDescription: statusMeta.description,
    customerName: safeText(payload.customerName),
    customerContact: safeText(payload.customerContact),
    customerNote: safeText(payload.customerNote),
    createdAt: formatIsoDate(now),
    updatedAt: formatIsoDate(now),
    itemCount: payload.items.reduce((count, item) => count + item.quantity, 0),
    items: payload.items.map((item) => ({
      ...item,
      sizeLabel: item.sizeLabel?.trim() || 'ONE SIZE',
    })),
    accountId: account?.id ?? null,
  };

  const nextOrders = [nextOrder, ...getStoredOrders()];
  setStoredOrders(nextOrders);

  if (account) {
    const pendingReward = Math.max(25, Math.round(totalStars * 0.08));
    const nextAccount: DemoAccountSummary = {
      ...account,
      loyaltyPending: account.loyaltyPending + pendingReward,
      loyaltyTier: computeTier(account.loyaltyBalance),
    };

    setStoredAccount(nextAccount);
    addTransaction({
      transactionId: generateId('txn'),
      direction: 'credit',
      amount: pendingReward,
      reason: 'order_pending_reward',
      status: 'pending',
      note: `Ожидаемое начисление за заказ ${intentId}.`,
      orderRef: intentId,
      createdAt: formatIsoDate(now),
      expiresAt: null,
    });
  }

  return {
    intentId,
    totalStars,
  };
}

export function getDemoOrders(): DemoAccountOrder[] {
  const account = getDemoAccount();

  if (!account) {
    return [];
  }

  return getStoredOrders().filter((order) => order.accountId === account.id);
}

export function getDemoDashboard(): DemoAccountDashboard | null {
  const account = getDemoAccount();

  if (!account) {
    return null;
  }

  const recentOrders = getDemoOrders();
  const recentTransactions = getStoredTransactions().filter((transaction) =>
    !transaction.orderRef || recentOrders.some((order) => order.intentId === transaction.orderRef),
  );

  return {
    account,
    recentOrders: recentOrders.slice(0, 3),
    recentTransactions: recentTransactions.slice(0, 4),
    totalOrders: recentOrders.length,
  };
}

export function getDemoBonuses(): {
  account: DemoAccountSummary;
  transactions: DemoLoyaltyTransaction[];
} | null {
  const account = getDemoAccount();

  if (!account) {
    return null;
  }

  const accountOrders = getDemoOrders();
  const orderRefs = new Set(accountOrders.map((order) => order.intentId));
  const transactions = getStoredTransactions().filter((transaction) =>
    !transaction.orderRef || orderRefs.has(transaction.orderRef),
  );

  return {
    account,
    transactions,
  };
}

export function getDemoOrderByIntentId(intentId: string): DemoAccountOrder | null {
  const normalizedIntentId = safeText(intentId);

  if (!normalizedIntentId) {
    return null;
  }

  return getStoredOrders().find((order) => order.intentId === normalizedIntentId) ?? null;
}
