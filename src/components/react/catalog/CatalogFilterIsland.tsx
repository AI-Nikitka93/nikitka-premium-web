import { useEffect, useMemo, useState } from 'react';

type CatalogCategoryOption = {
  slug: string;
  title: string;
};

type Props = {
  categories: CatalogCategoryOption[];
  totalProducts: number;
};

function buildUrlParams(search: string, category: string, inStockOnly: boolean): string {
  const params = new URLSearchParams();

  if (search.trim()) {
    params.set('q', search.trim());
  }

  if (category !== 'all') {
    params.set('category', category);
  }

  if (inStockOnly) {
    params.set('stock', '1');
  }

  const query = params.toString();
  return query ? `?${query}` : '';
}

export default function CatalogFilterIsland({ categories, totalProducts }: Props) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [visibleProducts, setVisibleProducts] = useState(totalProducts);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setSearch(params.get('q') ?? '');
    setCategory(params.get('category') ?? 'all');
    setInStockOnly(params.get('stock') === '1');
  }, []);

  useEffect(() => {
    const normalizedSearch = search.trim().toLowerCase();
    const productNodes = Array.from(document.querySelectorAll<HTMLElement>('[data-catalog-product]'));
    const sectionNodes = Array.from(document.querySelectorAll<HTMLElement>('[data-category-section]'));

    let matchesCount = 0;

    for (const node of productNodes) {
      const haystack = node.dataset.search ?? '';
      const nodeCategory = node.dataset.category ?? '';
      const stockQty = Number(node.dataset.stockQty ?? '0');
      const matchesSearch = normalizedSearch.length === 0 || haystack.includes(normalizedSearch);
      const matchesCategory = category === 'all' || nodeCategory === category;
      const matchesStock = !inStockOnly || stockQty > 0;
      const visible = matchesSearch && matchesCategory && matchesStock;

      node.classList.toggle('hidden', !visible);

      if (visible) {
        matchesCount += 1;
      }
    }

    for (const section of sectionNodes) {
      const hasVisibleCards = section.querySelector('[data-catalog-product]:not(.hidden)');
      section.classList.toggle('hidden', !hasVisibleCards);
    }

    window.history.replaceState({}, '', `${window.location.pathname}${buildUrlParams(search, category, inStockOnly)}`);
    setVisibleProducts(matchesCount);
  }, [category, inStockOnly, search]);

  const activeLabel = useMemo(() => {
    if (category === 'all') {
      return 'Все разделы';
    }

    return categories.find((item) => item.slug === category)?.title ?? 'Раздел';
  }, [categories, category]);

  return (
    <section className="mt-6 rounded-[28px] border border-border-soft bg-surface-1 p-5 shadow-soft sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-caption uppercase tracking-[0.22em] text-brand-metal">Фильтры</p>
          <h2 className="mt-2 font-display text-h2 font-semibold text-text-primary">Найти нужный товар без перезагрузки каталога</h2>
        </div>
        <div className="flex flex-wrap gap-3 text-caption text-text-secondary">
          <span className="inline-flex h-control-md items-center rounded-pill border border-border-soft bg-surface-2 px-4">
            Показано: {visibleProducts} из {totalProducts}
          </span>
          <span className="inline-flex h-control-md items-center rounded-pill border border-border-soft bg-surface-2 px-4">
            Раздел: {activeLabel}
          </span>
        </div>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(220px,0.7fr)_auto]">
        <label className="flex flex-col gap-2">
          <span className="text-caption uppercase tracking-[0.18em] text-text-muted">Поиск</span>
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            type="search"
            placeholder="Название, SKU, описание, badge"
            className="h-control-md rounded-xl border border-border-soft bg-surface-2 px-4 text-ui text-text-primary outline-none transition duration-base ease-standard placeholder:text-text-muted focus:border-border-accent"
          />
        </label>

        <label className="flex flex-col gap-2">
          <span className="text-caption uppercase tracking-[0.18em] text-text-muted">Категория</span>
          <select
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            className="h-control-md rounded-xl border border-border-soft bg-surface-2 px-4 text-ui text-text-primary outline-none transition duration-base ease-standard focus:border-border-accent"
          >
            <option value="all">Все разделы</option>
            {categories.map((item) => (
              <option key={item.slug} value={item.slug}>
                {item.title}
              </option>
            ))}
          </select>
        </label>

        <div className="flex flex-col gap-2">
          <span className="text-caption uppercase tracking-[0.18em] text-text-muted">Наличие</span>
          <label className="inline-flex h-control-md items-center gap-3 rounded-xl border border-border-soft bg-surface-2 px-4 text-ui text-text-primary">
            <input
              checked={inStockOnly}
              onChange={(event) => setInStockOnly(event.target.checked)}
              type="checkbox"
              className="h-4 w-4 accent-[var(--color-secondary)]"
            />
            <span>Только в наличии</span>
          </label>
        </div>
      </div>
    </section>
  );
}
