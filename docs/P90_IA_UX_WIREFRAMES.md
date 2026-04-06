# P-90 — IA, User Flows и Wireframe Priorities для NIKITKA PREMIUM Web

Сегодня: 2026-03-07  
Режим: strict  
Роль: UI/UX Critical Analyst

Использую данные из `RESEARCH_LOG` от 2026-03-07 по стеку и edge-архитектуре; повторный поиск по платформе не нужен.  
Дополнительно выполнен отдельный UX-benchmark по live storefronts, premium digital products и accessibility sources.

## Search Report

- Изучено 13 источников.
- Критичное наблюдение: лучшие premium storefronts выигрывают не количеством блоков, а жесткой иерархией, крупной визуальной подачей, быстрым входом в каталог и спокойным checkout path без визуального шума.
- Второе критичное наблюдение: если AI встроен как generic чат-виджет, он выглядит дешево; если он встроен как guided commerce-assistant с быстрыми сценариями, он усиливает конверсию и не ломает премиальность.

## 1. Passport

| Поле | Значение |
| --- | --- |
| Тип проекта | `website / e-commerce storefront` |
| Ниша | Premium fashion + footwear + souvenirs в направлении `Belarus Heritage` |
| Целевая аудитория | mobile-first пользователи 20-40, которым важны эстетика, культурный код, gift-shopping, size confidence и premium-feeling без тяжеловесного checkout |
| Основные сценарии | discovery из поиска, browsing catalog, gift selection, size help, add to cart, checkout intent, Telegram escalation |
| Модель конверсии MVP | `SEO/social entry -> PDP/AI -> cart -> checkout intent -> human/Telegram follow-through` |
| Текущий UI-подход | отсутствует standalone web; есть Telegram bot + Mini App |
| Ограничения | `BLOCKER:` нет полноценной web-оплаты; `BLOCKER:` нет готовой web session model; mobile-first обязателен |
| UX-цель | сайт должен ощущаться как premium fashion product, а не как Mini App, лендинг или админка |

## 2. Research Evidence

| Источник | Тип | Дата | Что берем | Что не берем |
| --- | --- | --- | --- | --- |
| https://www.nike.com/ | direct competitor | live site checked 2026-03-07 | крупный hero, быстрый вход в категории, сильная продуктовая фотография, спортивно-редакционная подача | агрессивную промо-перегрузку и частые sale-сигналы |
| https://kith.com/ | direct competitor | live site checked 2026-03-07 | ощущение editorial retail, высокая плотность визуального контента, clean luxury streetwear tone | перегруженные длинные домашние страницы без явного funnel priority |
| https://www.aimeleondore.com/ | direct competitor | live site checked 2026-03-07 | спокойную luxury-подачу, выдержанный темп, акцент на бренд-мифологию | избыточную медленность входа в shopping flow |
| https://fearofgod.com/ | direct competitor | live site checked 2026-03-07 | минимализм, высокий ценовой сигнал через воздух и типографику | слишком стерильный опыт без guided discovery |
| https://www.newbalance.com/ | direct competitor | live site checked 2026-03-07 | хорошую навигацию по категориям, понятный shopping entry, работающий массовый commerce baseline | массовый retail-tone вместо luxury-tech характера |
| https://www.apple.com/ | adjacent | live site checked 2026-03-07 | precision-layout, narrative blocks, controlled motion, confidence through restraint | tech-product grammar как единственную метафору для fashion |
| https://vercel.com/ | adjacent | live site checked 2026-03-07 | чистую типографику, dark surfaces, premium software feel, crisp hierarchy | developer-centric density и слишком abstract messaging |
| https://linear.app/ | adjacent | live site checked 2026-03-07 | ощущение продукта "дорогого по умолчанию", аккуратные границы, motion discipline | product UI grammar как основу витрины товаров |
| https://baymard.com/blog/current-state-mobile-ecommerce-ux | UX/accessibility | 2025-01-21 | mobile ecommerce still fails at navigation, filters, cart clarity; mobile-first rigor обязателен | любые desktop-first допущения |
| https://baymard.com/blog/ecommerce-product-page-ux | UX/accessibility | 2025-09-12 | PDP должен быстро закрывать: фото, вариативность, размер, доставка/возврат, CTA | раздутые PDP с декоративными блоками выше ключевых решений |
| https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/ | accessibility | 2023-10-05 | WCAG 2.2 focus appearance, target size, predictable interaction | игнорирование keyboard/focus в custom AI panel и filters |
| https://www.figma.com/config/2025/ | visual trend | 2025-05-06 | текущий premium digital язык: tactile surfaces, motion craft, precise gradients, system thinking | трендовость ради трендовости |
| https://www.figma.com/blog/five-shifts-redefining-design-systems-in-the-ai-era/ | visual trend | 2025-06-03 | AI layer должен выглядеть как часть системы, а не как отдельный инородный виджет | визуальную сегрегацию AI как "доп. инструмент" |

## 3. UX Findings

1. Home не должен быть длинным fashion-журналом. Его задача: быстро объяснить бренд, показать лучшие категории и открыть shopping path.
2. PDP является главным экраном конверсии. Именно там нужно закрыть вопрос материала, размера, культурного кода и следующего действия.
3. AI нужен не как глобальный floating chat bubble. Нужен как `guided concierge` с понятными use cases.
4. Category PLP должен быть быстрее hero и брендинга: фильтры, сортировка, карточки, сохранение, быстрый вход в PDP.
5. Favorites и Cart не должны выглядеть как "утилитарные списки". Это всё еще часть premium brand experience.
6. Checkout Intent должен быть очень коротким. Любая длинная форма разрушит ощущение premium fast path.
7. Telegram escalation должна выглядеть как premium service continuation, а не как fallback из-за поломки сайта.

## 4. Visual Findings

1. Лучшие референсы держат 1 доминирующий визуальный жест на экран, а не 5 конкурирующих.
2. Premium ощущение дают крупная типографика, controlled whitespace, ясные поверхностные слои и мягкая depth-система.
3. Открытые каталоги и PDP у сильных брендов почти всегда опираются на крупные product images и quiet UI вокруг них.
4. Сильный digital-premium язык в 2026 не равен скучному минимализму. Он сочетает restraint с характером.
5. Для `Belarus Heritage` нельзя уходить в сувенирную этнику. Нужен luxury-tech translation: архитектурный ритм, графический код, темные зелёные и винные акценты, точечный ornament.

## 5. Information Architecture (Sitemap)

## IA tree

1. `/`
   Home
2. `/catalog`
   Catalog hub
3. `/catalog/:category`
   Category PLP
4. `/product/:slug`
   PDP
5. `/favorites`
   Favorites
6. `/cart`
   Cart
7. `/checkout-intent`
   Checkout Intent
8. `/concierge`
   AI Concierge
9. `/about/belarus-heritage`
   About Belarus Heritage
10. `/search`
   Search results
11. `/contact`
   Contact / Telegram escalation

## IA roles by page

| Page | Primary role | Secondary role | Must index | Must hydrate |
| --- | --- | --- | --- | --- |
| Home | brand entry + high-intent routing | SEO landing | yes | minimal |
| Catalog | category discovery | campaign/featured curation | yes | low |
| Category PLP | browse and narrow | save / quick compare | yes | medium |
| PDP | conversion decision | AI help, cross-sell | yes | medium |
| Favorites | shortlist recovery | re-entry to PDP/cart | no | medium |
| Cart | commitment review | quantity/size correction | no | high |
| Checkout Intent | lead capture / intent capture | Telegram follow-through | no | medium |
| AI Concierge | guided decision assistant | support escalation | limited / noindex | high |
| About Belarus Heritage | trust and brand myth | organic long-tail | yes | low |
| Search | search intent capture | direct PDP routing | yes | medium |
| Contact | human trust fallback | service continuity | no | low |

## IA rules

- Не смешивать `Home` и `Catalog`.
- Не прятать `About Belarus Heritage` в footer-only: это trust page и SEO asset.
- `AI Concierge` должен быть отдельным маршрутом и встроенным entry point с PDP/Home/Cart.
- `Checkout Intent` не должен называться просто `Checkout`, чтобы не создавать ложное обещание web payment.

## 6. Detailed User Flows

## Flow A — Organic visitor → PDP → AI question → add to cart

| Step | Экран | Действие пользователя | Системный ответ | Риск |
| --- | --- | --- | --- | --- |
| 1 | Search / SERP | Пользователь заходит на category или PDP из поиска | SSR page сразу показывает товар/категорию | Слабый meta/title/snippet |
| 2 | PDP | Скроллит hero, цену, визуал, badge, cultural note | Above-the-fold дает фото, title, price, size, CTA | Если above-the-fold перегружен, будет bounce |
| 3 | PDP | Сомневается в размере или сочетании | Видит inline AI trigger `Помочь с размером` / `С чем носить` | Если trigger выглядит как баннер, его игнорируют |
| 4 | AI Concierge panel | Задает вопрос | AI отвечает grounded reply + 1-3 action buttons | Если AI отвечает абстрактно, доверие падает |
| 5 | PDP | Выбирает размер/вариант | UI подтверждает выбор и доступность | Неясная size selection ломает путь |
| 6 | PDP | Нажимает `Добавить в корзину` | Cart confirmation sheet с 2 путями: cart или continue browsing | Modal overload |
| 7 | Cart | Проверяет товары | Может идти в checkout intent | Слишком много лишних блоков |

## Flow B — Gift seeker → AI concierge → curated picks → checkout intent

| Step | Экран | Действие пользователя | Системный ответ | Риск |
| --- | --- | --- | --- | --- |
| 1 | Home | Пользователь видит быстрый сценарий `Подобрать подарок` | One-tap entry в AI concierge | Сценарий спрятан слишком низко |
| 2 | AI Concierge | Указывает кому подарок, бюджет, стиль | Guided prompts вместо пустого поля | Пустой чат без направляющих выглядит дешево |
| 3 | AI Concierge results | Получает curated picks | 3-5 карточек с reason-why, ценой и CTA | Слишком много выдачи = decision fatigue |
| 4 | PDP / Quick view | Открывает один из picks | Смотрит детали и связанные товары | Потеря контекста, если пропадает AI-thread |
| 5 | Cart | Добавляет 1-2 товара | Cart подчеркивает gift-ready набор | Если cart утилитарный, premium-эффект пропадает |
| 6 | Checkout Intent | Заполняет короткую форму | Видит human follow-up / Telegram path | Длинная форма обрывает конверсию |

## Flow C — Unsure-size visitor → AI size help → PDP → cart

| Step | Экран | Действие пользователя | Системный ответ | Риск |
| --- | --- | --- | --- | --- |
| 1 | PDP | Видит вещь, не уверен в размере | Inline size guidance trigger рядом с size selector | Trigger далеко от selector |
| 2 | AI size flow | Вводит обычный размер, рост или размер обуви | AI дает size recommendation с уровнем уверенности | Если AI не объясняет "почему", trust слабый |
| 3 | PDP | Возвращается в товар | Recommended size pre-highlighted или pinned hint | Разрыв между AI и selector |
| 4 | PDP | Добавляет товар в cart | Confirmation не закрывает контекст | Навязчивая upsell-механика раздражает |
| 5 | Cart | Проверяет size label | Может быстро редактировать size | Если size edit уводит обратно слишком далеко |

## Flow D — Telegram user → deep link → web browse → Telegram escalation

| Step | Экран | Действие пользователя | Системный ответ | Риск |
| --- | --- | --- | --- | --- |
| 1 | Deep link to Home/PDP | Пользователь приходит из Telegram | Page remembers service continuity: subtle `Продолжение NIKITKA PREMIUM` | Если Telegram branding слишком громкий, сайт выглядит зависимым |
| 2 | Browse | Смотрит категорию/товар | Shopping UX не требует Telegram | Сайт ощущается как embedded webview clone |
| 3 | AI / Cart | Натыкается на вопрос, который AI не закрывает | `Связаться в Telegram` доступно как premium service option | Fallback выглядит как ошибка |
| 4 | Contact / Telegram handoff | Уходит в Telegram | Deep link with context handoff | Потеря контекста запроса |
| 5 | Telegram | Продолжает диалог | User feels one brand, two channels | Канальный разрыв тона |

## 7. Page Goals и Conversion Triggers

| Page | Page Goal | Primary CTA | Secondary CTA | Conversion Trigger |
| --- | --- | --- | --- | --- |
| Home | быстро направить в shopping или AI flow | `Смотреть каталог` | `Подобрать с AI` | clear category entry + strong hero confidence |
| Catalog | дать overview коллекции | `Открыть категорию` | `Открыть поиск` | curated category blocks |
| Category PLP | довести до PDP | `Открыть товар` | `В избранное` | visible filters + fast product scan |
| PDP | закрыть сомнение и стимулировать add-to-cart | `Добавить в корзину` | `Спросить AI` | clarity of size/material/story |
| Favorites | вернуть интерес в cart | `Добавить в корзину` | `Открыть товар` | scarcity/emotional recall without fake urgency |
| Cart | перевести к commit stage | `Оформить запрос` | `Продолжить покупки` | clean summary + no friction |
| Checkout Intent | собрать короткое намерение на покупку | `Отправить запрос` | `Уйти в Telegram` | minimal fields + trust note |
| AI Concierge | ускорить решение | `Открыть товар` / `Добавить в корзину` | `Связаться в Telegram` | guided intent chips |
| About Belarus Heritage | усилить trust и meaning | `Смотреть коллекцию` | `Открыть сувениры` | cultural story connected to products |

## 8. Wireframe Priorities

## 8.1 Home

### Goal

Сразу дать ощущение premium brand и быстро открыть один из трех путей: `catalog`, `gift AI`, `hero product/capsule`.

### Mobile-first block order

1. Sticky top bar
   brand mark, search, favorites, cart
2. Hero statement
   short luxury-tech headline + one dominant product/visual
3. Dual primary actions
   `Смотреть каталог` / `Подобрать с AI`
4. Featured categories strip
   apparel, footwear, souvenirs, gifts
5. Editorial capsule block
   Belarus Heritage interpreted through fashion
6. Bestseller / new drop carousel
7. AI concierge quick scenarios
   gift, size, outfit
8. Heritage narrative teaser
9. Telegram service continuity block
10. Footer

### Priority

- P1: hero, CTAs, categories
- P2: bestseller strip
- P3: heritage teaser, Telegram continuity

## 8.2 Catalog Hub

### Goal

Показать архитектуру ассортимента и дать быстрый вход в нужную категорию.

### Mobile-first block order

1. Compact page intro
2. Category tiles
3. Featured edit / capsule
4. Search entry
5. Gift-oriented shortcut
6. Footer

### Priority

- P1: categories
- P2: search
- P3: editorial curation

## 8.3 Category PLP

### Goal

Минимум трения между category browsing и PDP entry.

### Mobile-first block order

1. Sticky utility header
2. Category title + result count
3. Filter/sort bar
4. Active filter chips
5. Product grid
6. Inline merchandising card every 8-12 items
7. Load more / pagination
8. Concierge assist strip

### Priority

- P1: filters, sorting, grid
- P2: save/favorite actions
- P3: merch cards and concierge strip

## 8.4 PDP

### Goal

Закрыть вопрос "хочу ли я это" и "подойдет ли мне это" за первый экран и один скролл.

### Mobile-first block order

1. Back + utility header
2. Product media
3. Title, price, badge
4. Short value line
5. Size selector / variant selector
6. Primary CTA `Добавить в корзину`
7. Secondary CTA `Спросить AI`
8. Delivery / checkout-intent clarity note
9. Product description
10. Material / fit / cultural note accordion
11. Related products
12. Heritage context strip

### Priority

- P1: media, title/price, size, CTA
- P2: AI help and clarity notes
- P3: related items, heritage content

## 8.5 Favorites

### Goal

Сделать shortlist живой и легко переводимой в cart.

### Mobile-first block order

1. Page intro with count
2. Saved product list/cards
3. Quick add-to-cart
4. `Need help choosing?` concierge strip
5. Empty state with strong illustration and category links

### Priority

- P1: saved list + quick actions
- P2: empty state recovery
- P3: concierge strip

## 8.6 Cart

### Goal

Свести cart к ясному review layer без декоративного мусора.

### Mobile-first block order

1. Cart header with item count
2. Item list with image, title, size, qty controls
3. Cart summary
4. Primary CTA `Оформить запрос`
5. Secondary CTA `Продолжить покупки`
6. Short trust/service note
7. Recommended add-on block

### Priority

- P1: item controls, summary, CTA
- P2: trust note
- P3: add-on recommendation

## 8.7 Checkout Intent

### Goal

Собрать короткий коммерческий сигнал без ощущения анкеты.

### Mobile-first block order

1. Short page intro
2. Order summary
3. Minimal form
   имя, способ связи, комментарий
4. Preferred follow-up choice
   Telegram / phone / email
5. Primary CTA
6. What happens next block

### Priority

- P1: summary + minimal form + CTA
- P2: follow-up preference
- P3: service explanation

## 8.8 AI Concierge

### Goal

Решить конкретную shopping-problem, а не имитировать open-ended chatbot.

### Mobile-first block order

1. Concierge intro
2. Scenario chips
   `Подарок`, `Размер`, `Собрать образ`
3. Chat thread / guided answers
4. Recommended products rail
5. Actions
   `Открыть товар`, `Добавить в корзину`, `Связаться в Telegram`
6. Safety/trust note

### Priority

- P1: scenario chips and guided interaction
- P2: recommended products
- P3: service fallback

## 8.9 About Belarus Heritage

### Goal

Объяснить культурный код бренда без сувенирной фольклорности.

### Mobile-first block order

1. Hero statement
2. Belarus Heritage pillars
   ornament, Minsk, bison, architecture, landscape
3. How it translates into products
4. Editorial imagery / quotes
5. CTA to catalog

### Priority

- P1: concise story + pillars
- P2: translation to products
- P3: editorial support

## 9. UX Risks и Anti-patterns

## UX Risks

| Риск | Почему опасно | Как избежать |
| --- | --- | --- |
| Слишком длинный Home | Убивает вход в shopping intent | Держать home как routing layer, не как endless magazine |
| AI как floating bubble | Выглядит как дешевый SaaS-плагин | Делать AI как встроенный concierge mode |
| Cart/Checkout в стиле utilitarian admin | Ломает premium feel перед конверсией | Сохранять чистую визуальную иерархию даже в service screens |
| Скрытые filters на PLP | Mobile browsing рушится | Sticky filter/sort bar, видимые active chips |
| Size help далеко от size selector | Пользователь не связывает помощь с действием | Держать AI-size trigger вплотную к selector |
| Telegram fallback как аварийный выход | Создает недоверие | Позиционировать как premium service continuation |
| About page как декоративная статья | Не влияет на trust/conversion | Связывать heritage story с категориями и товарами |

## Anti-patterns

1. Не делать homepage в духе шаблонного fashion Shopify с 12 баннерами подряд.
2. Не строить интерфейс на белом фоне с красно-зелеными кнопками как единственном жесте.
3. Не копировать Telegram Mini App паттерны в браузер.
4. Не прятать каталог за storytelling.
5. Не использовать generic AI-avatar, градиентную блямбу или "магический" chat bubble.
6. Не называть форму `Checkout`, если оплаты на сайте нет.
7. Не превращать PLP в dense grid без воздуха и без нормальных изображений.
8. Не делать PDP с текстом выше фото и CTA.
9. Не перегружать Cart upsell-блоками.
10. Не уходить в этно-сувенирный визуальный язык.

## 10. Two Design Directions

## Direction A — Red Forest Tech

### Идея

Смелый premium-tech язык: темная лесная база, глубокий винный акцент, графические линии орнамента как data-grid motif.

### Palette

- `#0D1612`
- `#13231D`
- `#8E1F2F`
- `#C6A66B`
- `#E8E2D8`

### Typography

- Headline: `Manrope` / `Geist`
- Body: `Inter`

### UI tokens

- spacing: `4 / 8 / 12 / 16 / 24 / 32 / 48`
- radius: `14 / 18 / 24`
- elevation: soft layered shadows + translucent borders
- motion: `180-240ms`, cubic-bezier emphasis, subtle lift/fade

### Риски внедрения

- Легко скатиться в "люкс-алкоголь" или "премиум ресторан".
- Нужна очень точная работа с красным, иначе будет политический/сувенирный оттенок.

## Direction B — Stone Heritage Minimal

### Идея

Более сдержанный luxury-fashion язык: светлый каменно-молочный фон, темно-зеленые акценты, орнамент почти архитектурный.

### Palette

- `#F3EFE8`
- `#DDD5C8`
- `#24352D`
- `#6A1E28`
- `#121212`

### Typography

- Headline: `Sora` / `Manrope`
- Body: `Inter`

### UI tokens

- spacing: `4 / 8 / 12 / 16 / 24 / 40 / 64`
- radius: `12 / 16 / 20`
- elevation: very light shadows, strong surface separation
- motion: `160-200ms`, low-amplitude transitions

### Риски внедрения

- Можно потерять luxury-tech tension и уйти в просто "хороший fashion e-commerce".
- Требует очень сильной фотоподачи и типографики, иначе станет безликим.

## Выбор для текущего продукта

Для `NIKITKA PREMIUM` лучше стартовать с `Direction A` как основной веткой для P-DESIGN и держать `Direction B` как fallback, если A начнет давать лишнюю театральность.

## 11. Priority Backlog

| Priority | Улучшение | Impact | Effort |
| --- | --- | --- | --- |
| P1 | Зафиксировать mobile-first IA и route map | high | low |
| P1 | Спроектировать PDP above-the-fold с AI-size trigger | high | medium |
| P1 | Спроектировать guided AI concierge вместо generic chat | high | medium |
| P1 | Сделать cart/checkout-intent короткими и quiet | high | medium |
| P1 | Ввести guest session continuity для favorites/cart в UX-модели | high | medium |
| P1 | Связать heritage storytelling с commerce entry points | high | medium |
| P2 | Определить визуальную иерархию home hero vs category strips | medium | medium |
| P2 | Определить sticky utility nav для mobile | medium | low |
| P2 | Спроектировать empty states для favorites/cart/search | medium | low |
| P2 | Зафиксировать Telegram escalation copy/tone | medium | low |
| P2 | Сформировать PLP filters/sort interaction model | medium | medium |
| P3 | Продумать related products and add-on logic | medium | medium |
| P3 | Определить about-page editorial module system | medium | medium |
| P3 | Зафиксировать motion rules для premium but fast feel | medium | low |

## 12. Risks

- `BLOCKER:` если в MVP оставить термин `Checkout` без оговорки `intent/request`, пользователь будет ожидать web payment.
- `BLOCKER:` если AI panel не будет grounded на catalog context и use-case сценариях, он станет gimmick.
- `BLOCKER:` если фотографии/ассеты будут слабее премиального уровня, никакая IA не спасет ощущение продукта.
- `TODO:` на implementation этапе проверить, как хранить возвратный контекст между PDP и AI thread без тяжелого SPA-state.

## 13. Handoff для P-DESIGN

Следующий промт должен взять как базу:

- Основное направление: `Red Forest Tech`.
- Mood: `luxury-tech fashion`, не `ethno souvenir`, не `admin panel`.
- Ключевые экраны для first-pass design:
  - Home
  - Category PLP
  - PDP
  - AI Concierge panel/page
  - Cart
  - Checkout Intent
- Дизайн должен решить:
  - как интегрировать орнамент без фольклорного китча,
  - как объединить dark premium surfaces и product photography,
  - как визуально встроить AI в бренд-систему,
  - как сделать Cart/Favorites service-like, но still premium.

P-DESIGN должен вернуть:

1. Visual direction board.
2. Color tokens, type scale, spacing, radius, borders, shadows, motion tokens.
3. Компонентную систему для:
   - header,
   - hero,
   - category tiles,
   - product cards,
   - PDP media/info block,
   - AI scenario chips,
   - cart rows,
   - checkout intent form.
4. Правила ornament usage:
   - where yes,
   - where no,
   - density limits.
5. Mobile/desktop adaptation rules for widths `320`, `768`, `1280`.

## 14. Asset Prompt Pack

### Asset 1

- Что нужно: hero background artwork for Home
- Куда встраивать: Home hero
- Fallback: neutral textured gradient with no figurative imagery
- Prompt:
  `Luxury-tech fashion background inspired by Belarus Heritage, deep forest green and dark garnet palette, subtle geometric ornament derived from Eastern European textile logic, modern architectural rhythm, premium editorial lighting, no folk kitsch, no flags, no text, no logo, high detail, cinematic softness, vertical composition`

### Asset 2

- Что нужно: editorial image for About Belarus Heritage
- Куда встраивать: About page narrative block
- Fallback: monochrome architectural crop with grid overlay
- Prompt:
  `Contemporary fashion editorial scene inspired by Minsk modernism and Belarus landscape, premium clothing mood, restrained luxury, architectural lines, soft mist, deep green and bone tones, art direction similar to high-end brand campaigns, no literal folklore costumes, no text`

### Asset 3

- Что нужно: empty state illustration for Favorites/Cart
- Куда встраивать: empty states
- Fallback: simple line icon with accent glow
- Prompt:
  `Minimal premium empty state illustration for fashion e-commerce, elegant garment silhouette and accessory outline, subtle ornamental geometry, quiet luxury, deep green and warm metallic accents, soft shadow, no cartoon style, no text, transparent background`

## Verdict

UX-ядро standalone витрины должно строиться вокруг трех вещей:

1. Быстрый путь в shopping intent.
2. PDP как главный экран снятия сомнений.
3. AI concierge как встроенный сервис принятия решения.

Если Home станет слишком редакционным, AI слишком чатовым, а Cart слишком утилитарным, продукт сразу потеряет premium-характер.

Confidence Score: 90/100

## RESEARCH SNAPSHOT — 2026-03-07 | P-90

### Запрос
UX-референсы, ecommerce patterns, accessibility guidance и visual direction для premium standalone storefront `NIKITKA PREMIUM`.

### Проверенные источники
| URL | Дата публикации | Ключевой факт |
|-----|----------------|---------------|
| https://www.nike.com/ | live site checked 2026-03-07 | сильный category-first и campaign-driven retail entry |
| https://kith.com/ | live site checked 2026-03-07 | editorial-commerce blend для premium streetwear |
| https://www.aimeleondore.com/ | live site checked 2026-03-07 | luxury restraint и brand myth layering |
| https://fearofgod.com/ | live site checked 2026-03-07 | quiet luxury минимализм и controlled hierarchy |
| https://www.newbalance.com/ | live site checked 2026-03-07 | устойчивый retail baseline для category discovery |
| https://www.apple.com/ | live site checked 2026-03-07 | precision storytelling и large-scale product emphasis |
| https://vercel.com/ | live site checked 2026-03-07 | premium digital hierarchy и controlled dark surfaces |
| https://linear.app/ | live site checked 2026-03-07 | ощущение дорогого продукта через micro-polish и restraint |
| https://baymard.com/blog/current-state-mobile-ecommerce-ux | 2025-01-21 | mobile ecommerce still fails on core UX basics |
| https://baymard.com/blog/ecommerce-product-page-ux | 2025-09-12 | PDP UX остается критическим местом решения пользователя |
| https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/ | 2023-10-05 | WCAG 2.2 усиливает требования к focus и target size |
| https://www.figma.com/config/2025/ | 2025-05-06 | premium digital visual language смещается к tactile, crafted systems |
| https://www.figma.com/blog/five-shifts-redefining-design-systems-in-the-ai-era/ | 2025-06-03 | AI должен быть встроен в дизайн-систему, а не существовать отдельно |

### Актуально на
Дата проверки: 2026-03-07 16:43 +03:00
Версии/релизы подтверждены: не применимо; проверялись live UX patterns и опубликованные guideline materials
Устарело / не проверено: не проводился глубокий конкурентный ресерч по локальным fashion-брендам Восточной Европы

### Вердикт
Для `NIKITKA PREMIUM` нужен не generic fashion template, а premium storefront с коротким routing-home, сильным PDP и guided AI concierge. Лучший визуальный вектор на текущем этапе: dark luxury-tech с controlled Belarus Heritage code.

### Handoff для следующего промта
Следующий промт должен знать:
- основная UX-направленность: `Home -> PLP/PDP -> AI help -> Cart -> Checkout Intent`
- предпочтительная visual branch: `Red Forest Tech`
- Что НЕ проверялось: локальные fashion competitors уровня Восточной Европы и реальные пользовательские интервью
- Переспросить/уточнить: если нужен более коммерческий tone вместо более арт-директорского, это нужно зафиксировать до финальной дизайн-системы
