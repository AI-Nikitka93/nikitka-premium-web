## 🧭 КОНТЕКСТ ВЫПОЛНЕНИЯ
- Задача: Проектирую премиальную дизайн-систему и code-ready UI-токены для standalone-витрины `NIKITKA PREMIUM`.
- Критичное правило P-DESIGN: `TOKENS-ALWAYS + CODE-READY`.
- Тип проекта: E-commerce Web Store
- Основное допущение: Использую свежий research из `RESEARCH_LOG` и `P-90`; повторный интернет-поиск не нужен.
- Режим: system (авто)

# P-DESIGN — Red Forest Tech Design System

Сегодня: 2026-03-07  
Роль: World-Class Design System Architect

=== COMPETITIVE DESIGN AUDIT ===
Домен: premium ecommerce storefront with AI concierge
Конкуренты (топ-3): Nike, Kith, Aimé Leon Dore
Что работает: крупные product visuals, quiet UI around commerce, быстрый category entry, premium pacing, сильный PDP above-the-fold
Что проваливается: слишком длинные homepage-ленты, generic chat widgets, утилитарные cart/checkouts, sale-noise over brand
Окно возможностей: собрать hybrid языка `luxury fashion + premium digital product`, где AI ощущается как concierge, а не plugin
===============================

## Moodboard

| Категория | 3+ примера | Что берём |
| --- | --- | --- |
| Цветовые схемы | `Nike`, `Fear of God`, `Vercel` | near-black depth, restrained accent, premium contrast |
| Типографика | `Aimé Leon Dore`, `Apple`, `Linear` | крупные заголовки, чистый sans, четкая hierarchy |
| Компоновка | `Kith`, `Apple`, `New Balance` | editorial hero + fast commerce routing |
| Микро-взаимодействия | `Linear`, `Vercel`, `Apple` | soft fade, crisp hover, low-noise motion |
| Иллюстрации/Иконки | `Apple`, `Figma Config 2025`, `Vercel` | restrained graphics, crafted geometry, no cartooning |

=== STYLE DNA ===
Personality: Премиальный / Технологичный / Архитектурный
Metaphor: «Ночной бутик в стеклянном павильоне среди темного леса, где культурный код Беларуси переведен в язык luxury-tech fashion».
Anti-Reference: не быть похожим на сувенирную этно-лавку, generic Shopify fashion theme или SaaS admin dashboard
Emotional Target: Уверенность / Сила
================

## Creative Constraints

- `One Color Challenge`
  Обоснование: один доминирующий акцент удерживает premium-control и не дает палитре уйти в сувенирную пестроту.
- `Dark Mode Only`
  Обоснование: `Red Forest Tech` держится на глубине темных поверхностей и controlled contrast.
- `Motion Signature`
  Обоснование: без собственного движения сайт рискует стать просто “хорошим dark e-commerce”.

Как ограничения влияют на систему:

- палитра держит один сильный акцент `garnet`;
- вся иерархия строится поверх темных лесных поверхностей;
- motion использует один signature easing и один lift-pattern.

## Psychology Layer

- Закон Хика: Home и AI Concierge дают только 3 основных сценария, не 7-10.
- Закон Фиттса: primary CTA на PDP и Cart делаются крупными, нижними и визуально доминирующими.
- Peak-End Rule: wow-момент на hero/PDP media и clean satisfying финал на checkout intent confirmation.
- Когнитивная нагрузка: описание товара, cultural note и AI help идут слоями, а не одновременно.

## Signature Elements

1. `Ornament Scanline`
   тонкий геометрический орнамент-паттерн, работающий как сверхлегкий grid-overlay на hero, section dividers и AI surfaces.
2. `Garnet Edge Glow`
   мягкое винное свечение по нижнему краю primary surfaces и CTA, создающее ощущение дорогого технического объекта.

## Direction A — Red Forest Tech

- personality: premium, sharp, nocturnal
- color strategy: dark forest base + restrained garnet + warm metal support
- typography pair: `Manrope` for display, `Inter` for UI/body
- motion: subtle lift, slow-breath surfaces, quick crisp controls
- где подходит: storefront, PDP, AI concierge, cart, checkout intent
- где не подходит: light editorial blog with high-density text

## Direction B — Stone Heritage Minimal

- personality: quiet, architectural, refined
- color strategy: pale stone base + dark green structure + muted wine accent
- typography pair: `Geist` for display, `Inter` for UI/body
- motion: almost invisible, soft fades and horizontal reveals
- где подходит: brand/editorial pages, heritage story
- где не подходит: если нужно more dramatic premium-tech tension

## Design Brief

- Позиционирование: luxury-tech Belarus Heritage storefront
- Аудитория: visual-first mobile shoppers, gift buyers, hesitant size buyers
- Сценарии: discover, compare, ask AI, add to cart, intent checkout, Telegram escalation
- Цель системы: сделать интерфейс дороже и тише, чем типичный fashion шаблон, но живее и характернее, чем sterile minimalism

## Design Tokens

### CSS Variables

```css
:root {
  /* Display + body fonts */
  --font-display: "Manrope", "Geist", "Segoe UI", sans-serif;
  --font-body: "Inter", "Segoe UI", sans-serif;
  --font-mono: "JetBrains Mono", "Cascadia Code", monospace;

  /* Backgrounds */
  --color-bg-canvas: #09110e;
  --color-bg-elevated: #0d1612;
  --color-bg-stage: #12201b;
  --color-bg-inverse: #e9e1d6;

  /* Surfaces */
  --color-surface-1: rgba(16, 28, 23, 0.92);
  --color-surface-2: rgba(21, 35, 29, 0.96);
  --color-surface-3: rgba(28, 46, 38, 0.98);
  --color-surface-glass: rgba(17, 28, 24, 0.72);
  --color-surface-ai: rgba(31, 22, 24, 0.94);

  /* Accents */
  --color-primary: #8f2333;
  --color-primary-hover: #a92b3d;
  --color-primary-active: #731b29;
  --color-secondary: #c7a56a;
  --color-secondary-hover: #d5b57d;
  --color-ai: #6f8f83;
  --color-ai-hover: #82a499;

  /* Text */
  --color-text-primary: #f3efe8;
  --color-text-secondary: #c9c0b4;
  --color-text-muted: #958c82;
  --color-text-inverse: #101312;
  --color-text-accent: #f7d6db;

  /* Feedback */
  --color-success: #3fa06f;
  --color-warning: #d39a42;
  --color-danger: #d35b6b;
  --color-info: #6f8f83;

  /* Borders */
  --color-border-soft: rgba(244, 237, 228, 0.08);
  --color-border-strong: rgba(244, 237, 228, 0.14);
  --color-border-accent: rgba(143, 35, 51, 0.38);
  --color-border-ai: rgba(111, 143, 131, 0.32);

  /* Overlay */
  --color-overlay-1: rgba(6, 10, 8, 0.56);
  --color-overlay-2: rgba(6, 10, 8, 0.78);

  /* Typography scale */
  --font-size-hero: clamp(3.5rem, 7vw, 6rem);
  --font-size-display: clamp(2.5rem, 4vw, 4rem);
  --font-size-h1: clamp(2rem, 3vw, 3rem);
  --font-size-h2: clamp(1.5rem, 2vw, 2.25rem);
  --font-size-h3: 1.25rem;
  --font-size-body-lg: 1.125rem;
  --font-size-body: 1rem;
  --font-size-ui: 0.9375rem;
  --font-size-caption: 0.8125rem;

  --line-height-tight: 1.05;
  --line-height-heading: 1.12;
  --line-height-body: 1.55;
  --line-height-ui: 1.35;

  --font-weight-regular: 400;
  --font-weight-medium: 500;
  --font-weight-semibold: 600;
  --font-weight-bold: 700;

  /* Spacing */
  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-5: 20px;
  --space-6: 24px;
  --space-8: 32px;
  --space-10: 40px;
  --space-12: 48px;
  --space-16: 64px;
  --space-20: 80px;
  --space-24: 96px;

  /* Sizing */
  --size-control-sm: 36px;
  --size-control-md: 44px;
  --size-control-lg: 52px;
  --size-icon-sm: 16px;
  --size-icon-md: 20px;
  --size-icon-lg: 24px;
  --size-max-content: 1280px;

  /* Radius */
  --radius-xs: 10px;
  --radius-sm: 14px;
  --radius-md: 18px;
  --radius-lg: 24px;
  --radius-xl: 32px;
  --radius-pill: 999px;

  /* Shadows */
  --shadow-1: 0 8px 24px rgba(0, 0, 0, 0.18);
  --shadow-2: 0 18px 44px rgba(0, 0, 0, 0.24);
  --shadow-3: 0 28px 80px rgba(0, 0, 0, 0.34);
  --shadow-accent: 0 12px 32px rgba(143, 35, 51, 0.24);
  --shadow-ai: 0 12px 28px rgba(111, 143, 131, 0.18);
  --shadow-focus: 0 0 0 3px rgba(199, 165, 106, 0.22);

  /* Motion */
  --duration-fast: 140ms;
  --duration-base: 220ms;
  --duration-slow: 360ms;
  --ease-standard: cubic-bezier(0.4, 0, 0.2, 1);
  --ease-signature: cubic-bezier(0.22, 1, 0.36, 1);
  --ease-exit: cubic-bezier(0.4, 0, 1, 1);

  /* Z-index */
  --z-base: 1;
  --z-header: 40;
  --z-drawer: 60;
  --z-modal: 80;
  --z-toast: 100;
}
```

### Color Psychology

| Token | Value | Psychology | Use | Avoid |
| --- | --- | --- | --- | --- |
| `--color-bg-canvas` | `#09110e` | near-black green создает depth и luxury focus | page background | small text |
| `--color-primary` | `#8f2333` | garnet = уверенность, дорогой акцент, controlled intensity | main CTA, active states | large page backgrounds |
| `--color-secondary` | `#c7a56a` | теплый металл = премиальность и craft | highlights, focus rings, price accents | body text blocks |
| `--color-ai` | `#6f8f83` | calm intelligence without sci-fi cliché | AI chips, concierge actions | primary commerce CTA |
| `--color-text-primary` | `#f3efe8` | soft ivory keeps contrast high without cold white harshness | headings, primary text | over bright accent fills |

### Tailwind Theme Extension

```ts
export default {
  theme: {
    extend: {
      colors: {
        canvas: "var(--color-bg-canvas)",
        elevated: "var(--color-bg-elevated)",
        stage: "var(--color-bg-stage)",
        surface: {
          1: "var(--color-surface-1)",
          2: "var(--color-surface-2)",
          3: "var(--color-surface-3)",
          glass: "var(--color-surface-glass)",
          ai: "var(--color-surface-ai)"
        },
        brand: {
          DEFAULT: "var(--color-primary)",
          hover: "var(--color-primary-hover)",
          active: "var(--color-primary-active)",
          metal: "var(--color-secondary)",
          ai: "var(--color-ai)",
          "ai-hover": "var(--color-ai-hover)"
        },
        text: {
          primary: "var(--color-text-primary)",
          secondary: "var(--color-text-secondary)",
          muted: "var(--color-text-muted)",
          inverse: "var(--color-text-inverse)",
          accent: "var(--color-text-accent)"
        },
        border: {
          soft: "var(--color-border-soft)",
          strong: "var(--color-border-strong)",
          accent: "var(--color-border-accent)",
          ai: "var(--color-border-ai)"
        }
      },
      fontFamily: {
        display: ["var(--font-display)"],
        body: ["var(--font-body)"],
        mono: ["var(--font-mono)"]
      },
      borderRadius: {
        xs: "var(--radius-xs)",
        sm: "var(--radius-sm)",
        md: "var(--radius-md)",
        lg: "var(--radius-lg)",
        xl: "var(--radius-xl)"
      },
      boxShadow: {
        soft: "var(--shadow-1)",
        medium: "var(--shadow-2)",
        deep: "var(--shadow-3)",
        accent: "var(--shadow-accent)",
        ai: "var(--shadow-ai)",
        focus: "var(--shadow-focus)"
      },
      transitionDuration: {
        fast: "140ms",
        base: "220ms",
        slow: "360ms"
      },
      transitionTimingFunction: {
        standard: "var(--ease-standard)",
        signature: "var(--ease-signature)",
        exit: "var(--ease-exit)"
      }
    }
  }
};
```

## Component Specs

## Atoms

### Button / Primary

- role: main commerce action
- anatomy: label, optional leading icon, glow edge, focus ring
- height: `52px`
- padding: `0 24px`
- radius: `var(--radius-pill)`
- bg: `var(--color-primary)`
- text: `var(--color-text-primary)`
- border: `1px solid rgba(255,255,255,0.06)`
- shadow: `var(--shadow-accent)`

#### States

| State | Visual |
| --- | --- |
| default | garnet fill, soft glow, crisp text |
| hover | bg `--color-primary-hover`, translateY(-1px), shadow deepen |
| focus-visible | metal focus ring + visible outline separation |
| active | bg `--color-primary-active`, translateY(0), shadow reduce |
| disabled | opacity `0.42`, shadow none, cursor default |

### Button / Secondary

- role: secondary navigation or service action
- bg: `var(--color-surface-2)`
- text: `var(--color-text-primary)`
- border: `1px solid var(--color-border-strong)`
- shadow: `var(--shadow-1)`

#### States

| State | Visual |
| --- | --- |
| default | dark surface with subtle border |
| hover | border strengthens, bg shifts to `--color-surface-3` |
| focus-visible | metal outline + shadow focus |
| active | bg darkens, border accent muted |
| disabled | opacity `0.45` |

### Button / AI Action

- role: concierge-specific action
- bg: transparent
- text: `var(--color-text-primary)`
- border: `1px solid var(--color-border-ai)`
- shadow: `var(--shadow-ai)`
- accent bar: optional left glow in `--color-ai`

#### States

| State | Visual |
| --- | --- |
| default | muted green-tinted outline |
| hover | bg rgba(111,143,131,0.12), border brightens, lift |
| focus-visible | focus ring + AI edge glow |
| active | inset tint, reduced lift |
| disabled | opacity `0.4` |

### Product Card

- role: category browse and recommendation
- anatomy:
  - media frame
  - badge row
  - title
  - price row
  - short descriptor
  - quick actions
- width: fluid
- padding: `16px`
- gap: `12px`
- bg: `var(--color-surface-1)`
- border: `1px solid var(--color-border-soft)`
- radius: `var(--radius-lg)`
- shadow: `var(--shadow-1)`

#### States

| State | Visual |
| --- | --- |
| default | quiet dark surface, low border, image dominant |
| hover | border accent faintly appears, card lifts `translateY(-2px)` |
| focus-within | strong border + focus shadow |
| active | lift removed, bg slightly denser |
| selected/favorite | accent edge + heart action filled |
| disabled/out-of-stock | opacity `0.55`, CTA muted, text secondary |

#### Accessibility

- image needs meaningful `alt`
- entire card not clickable if nested buttons exist; use clear CTA zones
- quick actions minimum hit size `44px`

### AI Concierge / Scenario Chip

- role: fast entry into guided AI scenario
- height: `40px`
- padding: `0 16px`
- radius: `var(--radius-pill)`
- bg: rgba(111,143,131,0.08)
- border: `1px solid var(--color-border-ai)`
- text: `var(--color-text-primary)`

#### States

| State | Visual |
| --- | --- |
| default | soft AI tint |
| hover | stronger green tint, slight glow |
| focus-visible | metal outer ring + AI inner edge |
| active | filled AI tint with inverse-ish emphasis |
| selected | bg `rgba(111,143,131,0.18)`, border strengthened |
| disabled | opacity `0.45` |

### AI Concierge / Message Bubble

- user bubble:
  - bg: `rgba(143,35,51,0.16)`
  - border: `1px solid rgba(143,35,51,0.24)`
  - text: `var(--color-text-primary)`
  - radius: `22px 22px 8px 22px`
- assistant bubble:
  - bg: `var(--color-surface-ai)`
  - border: `1px solid var(--color-border-ai)`
  - text: `var(--color-text-primary)`
  - radius: `22px 22px 22px 8px`

#### Bubble States

| State | Visual |
| --- | --- |
| default | clear separation between user and assistant |
| streaming/loading | shimmer line + opacity pulse, no layout shift |
| focus-within | subtle border strengthen for links/buttons inside |
| error | warning border + compact retry action |

## Molecules

- `Product Card Actions`: favorite button + quick view/add action cluster
- `Price Stack`: current price, compare-at price, badge
- `AI Recommendation Tile`: product thumb + reason-why + CTA
- `Checkout Intent Field`: label, input, helper, error text

## Organisms

- `Hero Stage`: large heading, one visual anchor, dual CTA, ornament scanline
- `PLP Grid Section`: filter bar, active chips, card matrix
- `PDP Buy Box`: title, price, size selector, CTA cluster, AI trigger
- `AI Concierge Panel`: scenario chips, thread, recommendations rail, handoff CTA
- `Cart Summary Rail`: item stack + total + CTA + service note
- `Checkout Intent Shell`: summary + minimal form + next-step explanation

## Motion Layer

- animation approach: CSS transitions + selective Framer Motion only for panel entrance and route transitions
- performance budget:
  - no animation on large image decode
  - no scroll-trigger animation above the fold that can delay LCP
  - no transform stacks causing CLS > 0.1

### Motion Tokens

| Token | Value | Use |
| --- | --- | --- |
| `--duration-fast` | `140ms` | hover, press, chip states |
| `--duration-base` | `220ms` | cards, buttons, focus changes |
| `--duration-slow` | `360ms` | panel entrance, hero reveal |
| `--ease-standard` | `cubic-bezier(0.4,0,0.2,1)` | normal UI motion |
| `--ease-signature` | `cubic-bezier(0.22,1,0.36,1)` | signature reveal motion |
| `--ease-exit` | `cubic-bezier(0.4,0,1,1)` | dismissals |

### Motion Patterns

- `Lift Fade`: translateY(-2px) + shadow deepen for interactive surfaces
- `Scan Reveal`: ornament line opacity from `0` to `1` over `360ms`
- `Concierge Slide`: panel enters from right on desktop / bottom on mobile with `--ease-signature`
- `Hero Breathing Glow`: one slow ambient accent glow cycle every `6s`, paused on reduced motion

## Ornament Rules

### Allowed

- hero backgrounds
- section dividers
- AI concierge header or footer trims
- empty states as ultra-light geometry
- PDP cultural note frames

### Forbidden

- behind body copy paragraphs
- inside form fields
- beneath price text or CTA labels
- as repeating background on PLP product grid
- in cart and checkout form body except one subtle divider

### Density Rules

- opacity max on dark backgrounds: `8%`
- opacity max on tinted accent backgrounds: `5%`
- line weight: `1px`
- pattern scale: minimum `96px` tile; never micro-textile texture
- only one ornament-bearing surface per viewport above the fold

### Logic

- ornament is architectural rhythm, not decorative wallpaper
- if ornament competes with product photo or text hierarchy, remove it

## Emotional Journey Map

| Stage | Emotion | Design move |
| --- | --- | --- |
| Первый контакт | WOW | hero stage with large type, controlled garnet glow, one dominant visual |
| Исследование | INTEREST | crisp product cards, tactile hover, visible category paths |
| Действие | FLOW | big CTA, low-friction selectors, clear AI scenario chips |
| Результат | SATISFACTION | quiet cart confirmation, stable feedback, no noisy modal stack |
| Возврат | DELIGHT | memorable AI concierge tone + ornament scanline + calm premium empty states |

## Hierarchy Score

| Экран | Visual Hierarchy | Cognitive Load | CTA Clarity | Trust Signals | Mobile Usability |
| --- | ---: | ---: | ---: | ---: | ---: |
| Home | 9 | 7 | 9 | 8 | 9 |
| Category PLP | 8 | 7 | 8 | 7 | 9 |
| PDP | 10 | 6 | 10 | 8 | 9 |
| AI Concierge | 8 | 6 | 8 | 8 | 8 |
| Cart | 8 | 5 | 9 | 8 | 9 |
| Checkout Intent | 8 | 4 | 9 | 9 | 9 |

## Accessibility Requirements

- minimum text contrast: `4.5:1`
- minimum component contrast: `3:1`
- all buttons, chips, quick actions and icon-only controls need visible `aria-label`
- focus-visible style cannot rely on color alone; combine outline + shadow
- all interactive controls must keep min target size `44x44`
- support `prefers-reduced-motion`

## Mobile-First Rules

- `320px`: one-column layout only, sticky CTA zones, no split buy-box
- `768px`: PDP may split media/info; cart summary can become sticky
- `1280px`: hero can go two-column; ornament remains limited to one main surface

## Recommendations For Implementation

- set fonts through `@font-face` or next-best CDN strategy with swap behavior
- map tokens once in global CSS, then consume through Tailwind aliases
- keep ornaments as SVG/CSS masks, not raster textures
- AI surfaces should be separate component tokens, not ad-hoc overrides

## Handoff для P-20

P-20 должен зафиксировать:

1. где токены живут:
   - `src/styles/tokens.css`
   - `tailwind.config.ts`
   - optional `src/lib/design-tokens.ts`
2. как theme layers разделяются:
   - global semantic tokens
   - component tokens
   - AI-specific tokens
3. как орнамент реализуется технически:
   - SVG mask / background pattern / CSS paint strategy
4. как fonts грузятся:
   - `Manrope` display
   - `Inter` body
5. как motion подключается:
   - CSS-first
   - Framer Motion only for high-value interactive shells
6. как контролируется a11y:
   - focus ring utility
   - contrast linting
   - reduced-motion handling
7. как экраны собираются из system parts:
   - Hero Stage
   - Product Card
   - PDP Buy Box
   - Concierge Panel
   - Cart Summary
   - Checkout Intent Form

[UNIFIED-CHECK: 🔴5/5 ✅ | 🟡6/6 ✅ | 🟢6/6 ✅]
[P-DESIGN COMPLETE: 2026-03-07 16:54 | UNIFIED-CHECK: 🔴5/5 ✅ | 🟡6/6 ✅ | 🟢6/6 ✅ | Type: system]
