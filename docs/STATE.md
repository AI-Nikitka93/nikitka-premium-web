# STATE

Дата обновления: 2026-03-08 00:57 +03:00
Роль: Implementation Engineer

## Текущий статус

- Standalone storefront теперь читает каталог не из локальных моков, а из реальной локальной `Cloudflare D1` базы при SSR.
- В `wrangler.jsonc` добавлены runtime bindings для `DB`, `SESSION` и локальный `SESSION_COOKIE_SECRET`, достаточные для локального `wrangler dev`.
- Реализован server data layer `src/lib/server/catalog.ts` с SQL-read функциями `getCategories()` и `getProducts()`.
- `src/pages/index.astro` и `src/pages/catalog/index.astro` переведены на `Astro.locals.runtime.env.DB`.
- Локальная D1 инициализирована из Telegram-проекта: применена актуальная схема и seed Belarus Heritage каталога, в базе подтверждено `38` товаров и `8` категорий.
- Добавлен live business layer для MVP: `POST /api/concierge/ask` grounded в D1 и `POST /api/checkout-intent` с записью в D1.
- Storefront переведен в `PDP-first` режим: карточки каталога очищены и ведут на отдельные product detail pages.
- Реализирован полноценный `src/pages/product/[slug].astro` с крупным фото, product info block, size selection, related products и Belarus Heritage context.
- AI вынесен из контента страниц в `FloatingAITrigger + ConciergeSidePanel`, а PDP получил только contextual entry points `Помощь с размером / Помощь в выборе`.
- `CartDrawerIsland` теперь работает с `sizeLabel`, сохраняет checkout intent и остается последним шагом маршрута покупки.
- Выполнен emergency debug/fix после storefront-first refactor: устранен hydration-risk в `nanostores` слое для cart/favorites.
- `cartStore` и `favoritesStore` больше не читают `localStorage` на уровне модуля; hydration перенесен на `ensure*Hydrated()` + `useEffect()` в islands.
- Добавлен автономный `verify_install.py`, который smoke-тестирует `/`, `/catalog`, PDP, `POST /api/concierge/ask` и `POST /api/checkout-intent`.
- Добавлен первый полноценный `личный кабинет`: passwordless вход по email-коду, страницы `/account`, `/account/orders`, `/account/bonuses`, `/account/profile`.
- Реализован D1-backed account layer: `web_customers`, `account_login_codes`, `loyalty_transactions`, привязка заказов `checkout_intents.account_id`.
- В кабинет встроены бонусные Stars: приветственный бонус, pending rewards за заказы и история начислений.
- Верификация пройдена: `astro check`, `astro build` и `verify_install.py` под `wrangler dev --local` успешны, включая account sign-in flow.

## Зафиксированные ограничения

- `BLOCKER:` полноценная web-оплата не входит в MVP.
- `BLOCKER:` Pages не является рекомендованным Cloudflare target для новых Astro проектов, но сохранен из-за явного брифа.
- `BLOCKER:` live latency и account-specific limits для связки `Pages -> Service Binding -> Worker -> D1` еще не измерены.
- `NOTE:` текущий storefront подключен к локальной D1 напрямую; production-grade same-origin BFF/service-binding слой к существующему Worker еще не добавлен.
- `NOTE:` `M:\Projects\Bot\test1\cloudflare\schema.sql` отстает от seed `0002_belarus_catalog.sql`; для локальной D1 пришлось использовать актуальную миграцию `migrations/0001_initial.sql`.
- `NOTE:` cart/favorites пока остаются client-only и не сохраняются в D1 guest-session tables.
- `NOTE:` live OpenRouter и Telegram delivery требуют runtime secrets `OPENROUTER_API_KEY`, `BOT_TOKEN`, `ADMIN_CHAT_ID`; без них concierge уходит в grounded fallback, а checkout intent сохраняется в D1 без Telegram notify.
- `NOTE:` `wrangler 4.50.0` локально отстает по compatibility date и пишет fallback warning до `2025-11-18`; для чистого local runtime желательно обновление до более новой версии.
- `NOTE:` email delivery для входа в кабинет работает через `RESEND_API_KEY + RESEND_FROM_EMAIL`; без них в localhost доступен безопасный preview-code flow для разработки.

## Следующий шаг

- Перевести cart/favorites stores на реальные D1-backed мутации и persistence через guest session.
- Подключить production secrets и включить live OpenRouter + Telegram admin notify без fallback режима.
- Добавить PDP/PLP API mutations, breadcrumbs и richer merchandising around related products.
