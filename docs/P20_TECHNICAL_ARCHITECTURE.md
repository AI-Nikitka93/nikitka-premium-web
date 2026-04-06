# P-20 — Техническая архитектура standalone-витрины NIKITKA PREMIUM

Сегодня: 2026-03-07  
Роль: Технический архитектор реализации  
Режим: strict

Использую данные из `RESEARCH_LOG` от 2026-03-07 по Cloudflare/Astro и UX. Выполнен delta-поиск по официальным документам Astro/Cloudflare/Tailwind/React для SSR, cookies, bindings и session-паттернов.

## Search Report

- Изучено 12 первичных источников.
- Критичное изменение: в актуальных Astro Cloudflare docs для новых проектов Cloudflare рекомендует `Workers`, а не `Pages`.
- Решение: из-за явного брифа оставляем `Cloudflare Pages + Functions`, но проектируем архитектуру так, чтобы migration path в `Workers` был дешевым.

## Версионный baseline

| Технология | Выбранный baseline | Почему |
| --- | --- | --- |
| Astro | `6.x` | актуальный Cloudflare guide уже отражает Astro 6 runtime changes |
| `@astrojs/cloudflare` | `12.6.0+` | в docs явно зафиксирован `workerEntryPoint` начиная с `12.6.0` |
| React | `19.x` | стабильный current baseline для client islands |
| Tailwind CSS | `4.x` | актуальный official setup for Astro |
| Cloudflare runtime | Pages Functions + Service Bindings + D1 | совпадает с текущим backend и брифом |

## Архитектурное противоречие

- Противоречие: Cloudflare/Astro сейчас толкают новые Astro-проекты в `Workers`, а не в `Pages`.
- Разрешение: на этапе MVP оставляем `Pages` по брифу, но:
  - не завязываем проект на Pages-only hacks,
  - выносим бизнес-логику за пределы фронтенда,
  - строим `service binding`-first интеграцию с core Worker.

## 1. Целевая topology

```text
Browser
  -> Cloudflare Pages (Astro SSR + server routes)
    -> Service Binding -> Existing Commerce Worker
      -> D1
      -> OpenRouter
      -> Queues / Notifications
```

## Слои

1. `Presentation Layer`
   Astro pages, layouts, SEO, static sections.
2. `Interactive Layer`
   React islands only for high-value interactive zones.
3. `BFF Layer`
   Astro server endpoints `/api/*`, same-origin, session-aware.
4. `Commerce Core`
   Existing Worker with catalog/cart/favorites/AI/order logic.
5. `Persistence`
   D1 with separate guest-session tables for web.

## 2. Структура директорий Astro-проекта

```text
src/
  pages/
    index.astro
    catalog/
      index.astro
      [category].astro
    product/
      [slug].astro
    favorites.astro
    cart.astro
    checkout-intent.astro
    concierge.astro
    search.astro
    about/
      belarus-heritage.astro
    contact.astro
    api/
      cart/
        index.ts
        items.ts
      favorites/
        toggle.ts
      concierge/
        ask.ts
      session/
        bootstrap.ts
      checkout-intent.ts
      search.ts
      feed/
        catalog.json.ts
  layouts/
    BaseLayout.astro
    StoreLayout.astro
  components/
    astro/
      header/
        SiteHeader.astro
        MobileNav.astro
      hero/
        HomeHero.astro
      catalog/
        CategoryStrip.astro
        ProductGrid.astro
        ProductCardShell.astro
      product/
        ProductGallery.astro
        ProductMeta.astro
        ProductStory.astro
      cart/
        CartSummaryShell.astro
      concierge/
        ConciergeEntryStrip.astro
      common/
        SectionHeading.astro
        OrnamentDivider.astro
        EmptyState.astro
        SeoMeta.astro
    react/
      filters/
        CatalogFiltersIsland.tsx
      favorites/
        FavoriteButtonIsland.tsx
      cart/
        AddToCartIsland.tsx
        CartItemsIsland.tsx
        CartDrawerIsland.tsx
      product/
        SizeSelectorIsland.tsx
      concierge/
        ConciergePanelIsland.tsx
        ConciergeScenarioChipsIsland.tsx
      search/
        SearchInputIsland.tsx
  lib/
    core/
      contracts.ts
      client.ts
      errors.ts
    session/
      cookie.ts
      server.ts
      subject.ts
    server/
      catalog.ts
      product.ts
      cart.ts
      favorites.ts
      concierge.ts
      checkout-intent.ts
      cache.ts
      feeds.ts
    seo/
      metadata.ts
      schema.ts
    utils/
      url.ts
      pagination.ts
      env.ts
  styles/
    tokens.css
    globals.css
    utilities.css
  middleware.ts
  env.d.ts
public/
  assets/
  icons/
  sw.js
```

## Структурные правила

- `pages/` только маршруты и route-level composition.
- `components/astro/` только SSR/static/presentation components.
- `components/react/` только client islands.
- `lib/core/` единый клиент для service binding / Worker API.
- `lib/session/` единственная точка работы с guest session.
- `styles/tokens.css` — single source of truth для design tokens.

## 3. Islands Architecture

## SSR / Static in Astro

| Компонент/зона | Почему Astro |
| --- | --- |
| `HomeHero`, editorial sections, heritage story | SEO, zero-JS, быстрый TTFB/LCP |
| `CategoryStrip`, `ProductGrid` shell | основной контент индексируемый, не требует hydration |
| `ProductGallery` SSR shell | media-first load должен быть серверным |
| `ProductMeta`, descriptions, badges, structured data | SEO и стабильность |
| `CartSummaryShell` | page shell и initial state server-rendered |
| `SeoMeta`, schema blocks | строго серверно |
| `About Belarus Heritage` page | статичный trust/SEO content |

## React Islands

| Island | Где | Почему client |
| --- | --- | --- |
| `CatalogFiltersIsland` | PLP | работа с query params, быстрые изменения filter UI |
| `FavoriteButtonIsland` | cards, PDP | instant optimistic toggle |
| `AddToCartIsland` | PDP, cards | quantity/size UX и optimistic add |
| `SizeSelectorIsland` | PDP | stateful selection + AI hint sync |
| `CartItemsIsland` | Cart | quantity changes, remove item, optimistic totals |
| `CartDrawerIsland` | global/cart feedback | dynamic overlay state |
| `ConciergePanelIsland` | Home, PDP, dedicated page | threaded AI interaction |
| `ConciergeScenarioChipsIsland` | Home/PDP | starts AI flows without full page reload |
| `SearchInputIsland` | header/search | instant client typing UX with debounced navigation |

## Запрещено

- Не гидрировать весь `ProductGrid` как один большой React root.
- Не превращать PDP в SPA page.
- Не тащить global client state для всего сайта.

## Правило гидратации

- default: `server only`
- islands: `client:idle` или `client:visible`
- `ConciergePanelIsland` и `CartDrawerIsland`: `client:load` только на страницах, где они реально нужны

## 4. Guest Session Model

## Рекомендованное решение

`HTTP-only signed cookie + D1-backed guest session tables`

### Cookie

- name: `__Host-nik_sid`
- format: `base64url(session_id).base64url(signature)`
- `session_id`: UUIDv7 or UUIDv4
- signature: HMAC-SHA256(session_id, `SESSION_COOKIE_SECRET`)
- flags:
  - `HttpOnly`
  - `Secure`
  - `SameSite=Lax`
  - `Path=/`
  - `Max-Age=2592000` (30 days)

### Middleware flow

1. `src/middleware.ts` reads cookie.
2. Verifies HMAC signature.
3. If invalid/missing:
   - generate new session id,
   - sign it,
   - set cookie,
   - create guest session record.
4. Exposes normalized `locals.session`.

### Почему не `localStorage`

- недоступно на SSR;
- легко теряется;
- небезопасно для доверия к cart/favorites;
- не помогает unified server-side personalization.

### Почему не Astro Sessions как primary store

- Astro sessions on Cloudflare use KV-oriented storage path;
- это добавит второй storage layer beside D1;
- cart/favorites already должны жить рядом с commerce data.

## D1 schema changes

### Новые таблицы

```text
web_guest_sessions
  session_id TEXT PRIMARY KEY
  created_at TEXT
  updated_at TEXT
  expires_at TEXT
  last_seen_at TEXT
  ua_hash TEXT NULL
  ip_hash TEXT NULL
  status TEXT CHECK(status IN ('active','revoked','expired'))

web_cart_items
  session_id TEXT REFERENCES web_guest_sessions(session_id)
  product_id INTEGER REFERENCES products(id)
  size_label TEXT NOT NULL DEFAULT ''
  quantity INTEGER NOT NULL
  created_at TEXT
  updated_at TEXT
  PRIMARY KEY(session_id, product_id, size_label)

web_favorites
  session_id TEXT REFERENCES web_guest_sessions(session_id)
  product_id INTEGER REFERENCES products(id)
  created_at TEXT
  PRIMARY KEY(session_id, product_id)

checkout_intents
  intent_id TEXT PRIMARY KEY
  session_id TEXT NULL REFERENCES web_guest_sessions(session_id)
  telegram_user_id INTEGER NULL
  channel TEXT NOT NULL
  contact_value TEXT NOT NULL
  payload_json TEXT NOT NULL
  status TEXT NOT NULL
  created_at TEXT
  updated_at TEXT
```

## Почему отдельные `web_*` таблицы

- текущие bot tables завязаны на `users.user_id INTEGER` и Telegram semantics;
- изменение `cart_items` / `favorites` под polymorphic owner сейчас рискованно;
- отдельные web tables дают самый дешевый и безопасный MVP path.

## Долгосрочный путь

- после стабилизации web можно свести bot/web ownership к общему `subject` abstraction в core Worker.

## Security notes

- cookie only identifies session, but cart/favorites state always validated server-side
- never trust client-side totals
- rotate `SESSION_COOKIE_SECRET` via secret versioning if needed
- store only hashed UA/IP if tracking is really needed

## 5. Data Flow

## SSR Read Flow

```text
Request -> Astro middleware -> resolve guest session
  -> Astro page server code
    -> lib/server/* facade
      -> lib/core/client.ts
        -> Service Binding call to existing Worker
          -> D1 read
          -> response back to Astro
            -> server-rendered page with initial props
```

### Read principles

- Home / Catalog / PLP / PDP fetch through Worker read APIs, not direct SQL in pages.
- Astro pages receive already-normalized DTOs, not raw D1 rows.
- Personalized counts (`cartQuantity`, `favoritesCount`) resolved server-side from `session_id`.

## Client Mutation Flow

```text
React island
  -> same-origin Astro endpoint /api/*
    -> validate session from cookie
    -> call Worker via service binding
      -> D1 mutation
      -> normalized JSON response
    -> island updates local optimistic state
```

### Why same-origin `/api/*` BFF

- prevents exposing internal Worker contract directly to browser
- centralizes session and CSRF-style protections
- allows response normalization and error mapping
- keeps future migration from Pages to Workers cheap

## AI Flow

```text
ConciergePanelIsland
  -> POST /api/concierge/ask
    -> session-aware Astro endpoint
      -> Worker assistant method
        -> catalog grounding + OpenRouter
      -> response with text + recommendations
```

### AI constraints

- recommendations always grounded through Worker catalog logic
- browser never talks to OpenRouter directly
- AI endpoint rate-limited by session id + IP in Worker layer

## Checkout Intent Flow

```text
CheckoutIntent form
  -> POST /api/checkout-intent
    -> Astro validates payload
      -> Worker persists intent in D1
      -> Worker emits notification event / queue message
      -> response with success + Telegram handoff data
```

## 6. Service responsibilities

## Astro app

- route composition
- SSR rendering
- tokenized UI
- cookie/session bootstrap
- same-origin BFF endpoints
- SEO/meta/schema/feed routes
- offline shell/service worker

## Existing Worker

- catalog read model
- search/filter/pagination logic
- product detail normalization
- cart/favorites mutations for both Telegram and web subjects
- AI grounding and OpenRouter orchestration
- checkout intent persistence and notifications

## D1

- canonical product data
- web guest session data
- cart/favorites persistence
- checkout intent storage

## 7. Search, pagination, cache, notifications, offline, export

## Search / Filtering / Pagination

- PLP and search pages use URL query params as source of truth
- Worker read API accepts:
  - `category`
  - `q`
  - `sort`
  - `size`
  - `page`
  - `limit`
- Astro SSR renders results from query params; filters island only manipulates URL

## Cache strategy

| Surface | Cache policy |
| --- | --- |
| Home / About | `public, s-maxage=120, stale-while-revalidate=600` |
| Catalog / PLP / PDP | `public, s-maxage=60, stale-while-revalidate=300` |
| Favorites / Cart / Checkout Intent / Concierge | `private, no-store` |
| `/api/cart/*`, `/api/favorites/*`, `/api/concierge/*` | `no-store` |

## Notifications

- web checkout intent uses same Worker notification path as existing bot/admin events
- if queue binding already exists in Worker, reuse it; do not introduce a second notifier path

## Offline

- `public/sw.js` caches:
  - shell assets
  - last visited category pages
  - last visited PDPs
- writes are online-only
- on network failure during mutation:
  - keep local optimistic UI only temporarily,
  - show retry banner,
  - do not persist unsynced cart mutations offline in MVP

## Export

- architecture reserves read-only export/feed routes:
  - `/api/feed/catalog.json`
  - `/sitemap.xml`
  - optional product feed for ops/SEO
- export is read-side only; no admin export UI in MVP

## 8. Dev/runtime constraints

- `BLOCKER:` do not persist runtime state inside repo watch zones
- local Cloudflare dev state should live outside project, e.g.:
  - `%LOCALAPPDATA%\NIKITKA_PREMIUM\wrangler\`
- no SQLite/db/cache/log files inside repo root for storefront dev

## 9. Key decisions

1. `Pages + Service Binding` instead of direct public Worker HTTP from browser.
2. `SSR-first Astro pages` with narrow React islands.
3. `Signed guest cookie + D1 web tables` instead of `localStorage` or bot-table mutation.
4. `Worker as commerce core` instead of duplicating business logic in Astro.

## 10. Implementation Plan

1. Create storefront scaffold with Astro server output, Cloudflare adapter, Tailwind, tokens, middleware, and route skeleton.
2. Build `lib/core` service-binding client and define normalized DTO contracts for catalog, product, cart, favorites, concierge, checkout intent.
3. Add guest-session D1 schema and Worker subject abstraction for `guest` vs `telegram` ownership.
4. Implement same-origin Astro `/api/*` BFF endpoints for cart, favorites, concierge, checkout intent, and search helpers.
5. Implement SSR pages and Astro-first shells for `Home`, `PLP`, `PDP`, `Cart`, `Checkout Intent`, wiring initial data from Worker reads.
6. Add React islands for `Filters`, `FavoriteButton`, `AddToCart`, `CartItems`, `SizeSelector`, and `ConciergePanel`, with optimistic UI and retry paths.
7. Add caching headers, offline shell service worker, feed/export routes, and queue-backed checkout intent notifications.

## Handoff для P-00

P-00 должен реализовать в таком порядке:

1. project scaffold + adapter + Tailwind/tokens hookup
2. middleware + signed guest cookie
3. Worker contract client + BFF endpoints
4. D1 migrations for `web_guest_sessions`, `web_cart_items`, `web_favorites`, `checkout_intents`
5. SSR route implementation
6. React islands
7. cache/offline/feed polish

Confidence Score: 91/100

## Sources

- https://docs.astro.build/en/guides/integrations-guide/cloudflare/
- https://docs.astro.build/en/guides/middleware/
- https://docs.astro.build/en/reference/api-reference/#cookies
- https://docs.astro.build/en/guides/endpoints/
- https://docs.astro.build/en/guides/sessions/
- https://developers.cloudflare.com/pages/functions/bindings/
- https://developers.cloudflare.com/pages/functions/bindings/#service-bindings
- https://developers.cloudflare.com/pages/framework-guides/deploy-an-astro-site/
- https://developers.cloudflare.com/workers/framework-guides/web-apps/astro/
- https://tailwindcss.com/docs/installation/framework-guides/astro
- https://tailwindcss.com/blog/tailwindcss-v4
- https://react.dev/blog/2024/12/05/react-19
