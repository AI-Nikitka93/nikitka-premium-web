# RESEARCH LOG

## [ТЕМА: frontend stack и edge-архитектура для standalone web storefront NIKITKA PREMIUM]
_Последнее обновление: 2026-03-07 | Product Strategist_

### Актуально

- Проверены Cloudflare Docs по `Pages framework guides`, `Pages Functions bindings` и `Workers framework guides`.
- Проверены Astro Docs по `Cloudflare integration`, `islands architecture`, `on-demand rendering`.
- Вывод: для условия `Cloudflare Pages + SEO-first premium storefront + shared D1/backend` лучший fit сейчас дает `Astro`.

### Подтверждено

- `Pages Functions` поддерживают `D1`, `Service bindings`, `KV`, `R2`, `Queues`, environment variables.
- `Astro` официально поддержан в Cloudflare ecosystem и подходит для SSR/SSG storefront с islands.
- `Next.js` на Cloudflare для full-stack сценария ведут через `Workers`, а не через `Pages`.
- `Remix` не рекомендуется для новых проектов.

### Устарело / требует отдельной проверки

- Не исследовались конкретные web payment providers и их пригодность под целевой рынок.
- Не проверялись точные версии npm-пакетов и migration notes для будущей имплементации.

### Источники

| URL | Дата публикации | Краткий факт |
| --- | --- | --- |
| https://developers.cloudflare.com/pages/framework-guides/deploy-an-astro-site/ | 2025-10-16 | Astro есть в официальных Pages guides |
| https://developers.cloudflare.com/pages/functions/bindings/ | 2025-09-15 | Pages Functions поддерживают D1 и Service bindings |
| https://developers.cloudflare.com/pages/framework-guides/nextjs/ | 2025-10-03 | Pages path для Next.js не является основным full-stack маршрутом |
| https://developers.cloudflare.com/workers/framework-guides/web-apps/nextjs/ | 2026-02-24 | Full-stack Next.js на Cloudflare направляется в Workers |
| https://developers.cloudflare.com/pages/framework-guides/deploy-a-remix-site/ | 2025-10-06 | Remix не рекомендован для новых проектов |
| https://developers.cloudflare.com/pages/framework-guides/deploy-a-nuxt-site/ | 2025-10-06 | Nuxt поддержан в Pages |
| https://developers.cloudflare.com/pages/framework-guides/deploy-a-svelte-kit-site/ | 2025-10-06 | SvelteKit поддержан в Pages |
| https://docs.astro.build/en/guides/integrations-guide/cloudflare/ | дата не показана в fetched view | Astro adapter поддерживает Cloudflare runtime |
| https://docs.astro.build/en/concepts/islands/ | дата не показана в fetched view | Astro islands снижают JS-нагрузку |
| https://docs.astro.build/en/guides/on-demand-rendering/ | дата не показана в fetched view | Astro поддерживает on-demand rendering |

### Handoff

- Следующий стратегический/архитектурный промт может опираться на `Astro + React islands + Pages Functions` как базовый выбор.
- Перед implementation-level шагом нужно отдельно подтвердить точные версии `Astro`, `@astrojs/cloudflare`, React и wrangler-compatible toolchain.
- Перед ecommerce/payment шагом нужно отдельно провести ресерч по web payments.

## [ТЕМА: UX-референсы, IA и visual direction для standalone storefront NIKITKA PREMIUM]
_Последнее обновление: 2026-03-07 | UI/UX Critical Analyst_

### Актуально

- Проверены live storefronts: `Nike`, `Kith`, `Aimé Leon Dore`, `Fear of God`, `New Balance`.
- Проверены adjacent premium digital references: `Apple`, `Vercel`, `Linear`.
- Проверены UX/accessibility источники: `Baymard`, `W3C WCAG 2.2`.
- Проверены visual direction sources: `Figma Config 2025`, `Figma design systems in AI era`.

### Подтверждено

- Premium storefront выигрывает от короткого routing-home, сильного PDP и quiet service screens.
- AI должен быть embedded concierge с guided scenarios, а не generic floating chat.
- Mobile ecommerce до сих пор ломается на базовых вещах: filters, navigation, cart clarity, PDP above-the-fold.
- Для `Belarus Heritage` правильный вектор: luxury-tech translation, а не этно-сувенирная подача.

### Устарело / требует отдельной проверки

- Не проведен глубокий аудит локальных fashion-конкурентов Восточной Европы.
- Не проведены пользовательские интервью и тесты на реальной аудитории.
- Не проверялась реальная конверсионная реакция на `Checkout Intent` naming/copy.

### Источники

| URL | Дата публикации | Краткий факт |
| --- | --- | --- |
| https://www.nike.com/ | live site checked 2026-03-07 | category-first retail entry и сильная hero-иерархия |
| https://kith.com/ | live site checked 2026-03-07 | editorial-commerce blend |
| https://www.aimeleondore.com/ | live site checked 2026-03-07 | quiet luxury и brand myth |
| https://fearofgod.com/ | live site checked 2026-03-07 | минимализм и restraint |
| https://www.newbalance.com/ | live site checked 2026-03-07 | стабильный массовый ecommerce baseline |
| https://www.apple.com/ | live site checked 2026-03-07 | precision storytelling |
| https://vercel.com/ | live site checked 2026-03-07 | premium digital hierarchy |
| https://linear.app/ | live site checked 2026-03-07 | micro-polish и product-premium feel |
| https://baymard.com/blog/current-state-mobile-ecommerce-ux | 2025-01-21 | mobile UX still weak in core tasks |
| https://baymard.com/blog/ecommerce-product-page-ux | 2025-09-12 | PDP UX остается критическим |
| https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/ | 2023-10-05 | WCAG 2.2 focus и target size |
| https://www.figma.com/config/2025/ | 2025-05-06 | tactile premium digital trend |
| https://www.figma.com/blog/five-shifts-redefining-design-systems-in-the-ai-era/ | 2025-06-03 | AI должен быть частью дизайн-системы |

### Handoff

- Следующий визуальный промт должен опираться на направление `Red Forest Tech`.
- Необходимо спроектировать систему так, чтобы `AI Concierge` выглядел нативной частью storefront.
- Перед high-fidelity макетами нужно решить, будут ли hero/editorial ассеты генерироваться или собираться из фото.

## [ТЕМА: техническая архитектура Astro storefront, Cloudflare bindings и guest session model]
_Последнее обновление: 2026-03-07 | Technical Architect_

### Актуально

- Проверены официальные Astro docs по `Cloudflare integration`, `middleware`, `cookies`, `endpoints`, `sessions`.
- Проверены официальные Cloudflare docs по `Pages Functions bindings`, `service bindings`, `Astro on Workers/Pages`.
- Проверены официальные docs по `Tailwind v4 for Astro` и `React 19`.

### Подтверждено

- `Pages Functions` поддерживают `D1` и `Service bindings`.
- Astro server routes и middleware дают достаточный API surface для signed cookie session model.
- Cloudflare/Astro для новых проектов рекомендуют `Workers`, но Pages path остается рабочим.
- Astro sessions на Cloudflare идут через binding-based storage path, что хуже fit для canonical cart/favorites, если source of truth должен остаться в D1.

### Устарело / требует отдельной проверки

- Не проверялись конкретные limits/rate-limits по выбранной Cloudflare account tier.
- Не проверялась production latency service binding call chain между Pages и Worker в реальном аккаунте.
- Не фиксировались точные версии wrangler и adapter package lock для будущей реализации.

### Источники

| URL | Дата публикации | Краткий факт |
| --- | --- | --- |
| https://docs.astro.build/en/guides/integrations-guide/cloudflare/ | дата не показана в fetched view | Astro Cloudflare integration и runtime details актуальны |
| https://docs.astro.build/en/guides/middleware/ | дата не показана в fetched view | Astro middleware подходит для session bootstrap |
| https://docs.astro.build/en/reference/api-reference/#cookies | дата не показана в fetched view | Astro cookies API поддерживает чтение/запись cookie |
| https://docs.astro.build/en/guides/endpoints/ | дата не показана в fetched view | Astro server endpoints пригодны для same-origin BFF |
| https://docs.astro.build/en/guides/sessions/ | дата не показана в fetched view | Astro sessions существуют, но это отдельный storage path |
| https://developers.cloudflare.com/pages/functions/bindings/ | 2025-09-15 | Pages Functions поддерживают D1 и другие bindings |
| https://developers.cloudflare.com/pages/functions/bindings/#service-bindings | 2026-02-13 | Service bindings доступны в Pages Functions |
| https://developers.cloudflare.com/pages/framework-guides/deploy-an-astro-site/ | 2025-10-16 | Astro officially supported on Pages |
| https://developers.cloudflare.com/workers/framework-guides/web-apps/astro/ | 2026-02-24 | Cloudflare рекомендует Workers для новых Astro проектов |
| https://tailwindcss.com/docs/installation/framework-guides/astro | 2025-11-06 | Tailwind official Astro setup актуален |
| https://tailwindcss.com/blog/tailwindcss-v4 | 2025-01-22 | Tailwind v4 current official baseline |
| https://react.dev/blog/2024/12/05/react-19 | 2024-12-05 | React 19 stable baseline |

### Handoff

- Следующий implementation prompt должен строить storefront вокруг `Astro SSR + same-origin BFF + service binding to Worker`.
- Guest session should use signed HTTP-only cookie and D1-backed `web_*` tables.
- Перед production rollout нужно проверить live account latency и secret management.
