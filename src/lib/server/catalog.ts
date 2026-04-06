import type { D1Database } from '@cloudflare/workers-types';

import {
  getCategoryIcon,
  getOptimizedProductImage,
  getProductSlug,
  type CatalogCategory,
  type CatalogProduct,
} from '../../data/catalog';
import { catalogSeedCategories, catalogSeedProducts } from './catalogSeed';

export interface CatalogSnapshot {
  categories: CatalogCategory[];
  products: CatalogProduct[];
}

type CategoryRow = {
  slug: string;
  title: string;
};

type ProductRow = {
  id: number;
  category_slug: string;
  title: string;
  description: string;
  price_stars: number;
  photo_url: string;
  old_price_stars: number | null;
  sku: string | null;
  badge: string | null;
  stock_qty: number;
};

let catalogBootstrapPromise: Promise<void> | null = null;

function normalizeProductImage(photoUrl: string): string {
  const fileName = photoUrl.split('/').pop();

  return fileName ? getOptimizedProductImage(`/products/${fileName}`) : getOptimizedProductImage(photoUrl);
}

async function ensureCatalogTablesOnce(db: D1Database): Promise<void> {
  await db.batch([
    db.prepare(`
      CREATE TABLE IF NOT EXISTS categories (
        slug TEXT PRIMARY KEY,
        title TEXT NOT NULL
      )
    `),
    db.prepare(`
      CREATE TABLE IF NOT EXISTS products (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        category_slug TEXT NOT NULL REFERENCES categories(slug) ON DELETE CASCADE,
        title TEXT NOT NULL,
        description TEXT NOT NULL,
        price_stars INTEGER NOT NULL CHECK(price_stars > 0),
        photo_url TEXT NOT NULL,
        old_price_stars INTEGER,
        sku TEXT,
        badge TEXT,
        stock_qty INTEGER NOT NULL DEFAULT 0,
        is_active INTEGER NOT NULL DEFAULT 1,
        search_text TEXT NOT NULL DEFAULT ''
      )
    `),
  ]);

  const seeded = await db
    .prepare(`
      SELECT COUNT(*) AS count
      FROM products
    `)
    .first<{ count: number }>();

  if ((seeded?.count ?? 0) > 0) {
    return;
  }

  const statements = [
    ...catalogSeedCategories.map((category) =>
      db.prepare(`
        INSERT OR IGNORE INTO categories (slug, title)
        VALUES (?, ?)
      `).bind(category.slug, category.title),
    ),
    ...catalogSeedProducts.map((product) =>
      db.prepare(`
        INSERT OR IGNORE INTO products (
          id,
          category_slug,
          title,
          description,
          price_stars,
          photo_url,
          old_price_stars,
          sku,
          badge,
          stock_qty,
          is_active,
          search_text
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).bind(
        product.id,
        product.categorySlug,
        product.title,
        product.description,
        product.priceStars,
        product.photoUrl,
        product.oldPriceStars,
        product.sku,
        product.badge,
        product.stockQty,
        product.isActive,
        product.searchText,
      ),
    ),
  ];

  await db.batch(statements);
}

async function ensureCatalogTables(db: D1Database): Promise<void> {
  if (!catalogBootstrapPromise) {
    catalogBootstrapPromise = ensureCatalogTablesOnce(db).catch((error) => {
      catalogBootstrapPromise = null;
      throw error;
    });
  }

  await catalogBootstrapPromise;
}

export async function getCategories(db: D1Database): Promise<CatalogCategory[]> {
  await ensureCatalogTables(db);

  const { results } = await db
    .prepare(
      `
        SELECT slug, title
        FROM categories
        ORDER BY CASE slug
          WHEN 'tshirts' THEN 1
          WHEN 'hoodies' THEN 2
          WHEN 'outerwear' THEN 3
          WHEN 'bottoms' THEN 4
          WHEN 'footwear' THEN 5
          WHEN 'headwear' THEN 6
          WHEN 'accessories' THEN 7
          WHEN 'souvenirs' THEN 8
          ELSE 99
        END
      `,
    )
    .all<CategoryRow>();

  return results.map((row) => ({
    slug: row.slug,
    title: row.title,
    icon: getCategoryIcon(row.slug),
  }));
}

export async function getProducts(db: D1Database): Promise<CatalogProduct[]> {
  await ensureCatalogTables(db);

  const { results } = await db
    .prepare(
      `
        SELECT
          id,
          category_slug,
          title,
          description,
          price_stars,
          photo_url,
          old_price_stars,
          sku,
          badge,
          stock_qty
        FROM products
        WHERE is_active = 1
        ORDER BY category_slug ASC, id ASC
      `,
    )
    .all<ProductRow>();

  return results.map((row) => ({
    id: row.id,
    slug: getProductSlug({ title: row.title }),
    categorySlug: row.category_slug,
    title: row.title,
    description: row.description,
    priceStars: row.price_stars,
    image: normalizeProductImage(row.photo_url),
    oldPriceStars: row.old_price_stars,
    sku: row.sku ?? '',
    badge: row.badge ?? 'Collection',
    stockQty: row.stock_qty,
  }));
}

export async function getCatalog(db: D1Database): Promise<CatalogSnapshot> {
  const [categories, products] = await Promise.all([getCategories(db), getProducts(db)]);

  return {
    categories,
    products,
  };
}

export async function getProductBySlug(db: D1Database, slug: string): Promise<CatalogProduct | null> {
  const products = await getProducts(db);
  const product = products.find((candidate) => candidate.slug === slug) ?? null;

  return product;
}

export async function getRelatedProducts(
  db: D1Database,
  product: CatalogProduct,
  limit = 4,
): Promise<CatalogProduct[]> {
  const products = await getProducts(db);

  const sameCategory = products.filter((candidate) => candidate.categorySlug === product.categorySlug && candidate.id !== product.id);
  const crossSell = products.filter((candidate) => candidate.categorySlug !== product.categorySlug && candidate.id !== product.id);
  return [...sameCategory, ...crossSell].slice(0, limit);
}

export function buildCatalogContext(snapshot: CatalogSnapshot): string {
  const categoryMap = new Map(snapshot.categories.map((category) => [category.slug, category.title]));

  return snapshot.products
    .map((product) => {
      const categoryTitle = categoryMap.get(product.categorySlug) ?? product.categorySlug;
      const oldPriceText = product.oldPriceStars ? `, старая цена ${product.oldPriceStars} Stars` : '';
      const stockText = product.stockQty > 0 ? `, остаток ${product.stockQty}` : ', нет в наличии';

      return `${product.id}. ${product.title} [${categoryTitle}] — ${product.priceStars} Stars${oldPriceText}, SKU ${product.sku}, badge ${product.badge}${stockText}. ${product.description}`;
    })
    .join('\n');
}
