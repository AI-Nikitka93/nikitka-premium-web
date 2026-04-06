import {
  getCategoryIcon,
  getOptimizedProductImage,
  getProductSlug,
  type CatalogCategory,
  type CatalogProduct,
} from '../data/catalog';
import { catalogSeedCategories, catalogSeedProducts } from './server/catalogSeed';

export const staticCatalogCategories: CatalogCategory[] = catalogSeedCategories.map((category) => ({
  slug: category.slug,
  title: category.title,
  icon: getCategoryIcon(category.slug),
}));

export const staticCatalogProducts: CatalogProduct[] = catalogSeedProducts
  .filter((product) => product.isActive === 1)
  .map((product) => ({
    id: product.id,
    slug: getProductSlug({ title: product.title }),
    categorySlug: product.categorySlug,
    title: product.title,
    description: product.description,
    priceStars: product.priceStars,
    image: getOptimizedProductImage(product.photoUrl),
    oldPriceStars: product.oldPriceStars,
    sku: product.sku,
    badge: product.badge,
    stockQty: product.stockQty,
  }));

export function getStaticProductBySlug(slug: string): CatalogProduct | null {
  return staticCatalogProducts.find((product) => product.slug === slug) ?? null;
}

export function getStaticRelatedProducts(product: CatalogProduct, limit = 4): CatalogProduct[] {
  const sameCategory = staticCatalogProducts.filter(
    (candidate) => candidate.categorySlug === product.categorySlug && candidate.id !== product.id,
  );
  const crossSell = staticCatalogProducts.filter(
    (candidate) => candidate.categorySlug !== product.categorySlug && candidate.id !== product.id,
  );

  return [...sameCategory, ...crossSell].slice(0, limit);
}
