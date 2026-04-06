export interface CatalogCategory {
  slug: string;
  title: string;
  icon: string;
}

export interface CatalogProduct {
  id: number;
  slug: string;
  categorySlug: string;
  title: string;
  description: string;
  priceStars: number;
  image: string;
  oldPriceStars: number | null;
  sku: string;
  badge: string;
  stockQty: number;
}

const apparelSizes = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
const footwearSizes = ['39', '40', '41', '42', '43', '44', '45'];
const accessorySizes = ['ONE SIZE'];

export const belarusHeritageContextByCategory: Record<string, string> = {
  tshirts:
    'Футболки в этой линии работают как самый доступный вход в Belarus Heritage: графика, орнамент и городские коды Минска поданы без сувенирного тона, ближе к editorial streetwear.',
  hoodies:
    'Худи и свитшоты переводят Belarus Heritage в повседневный premium layer: архитектурные силуэты, лесные мотивы и флаговые акценты встроены в спокойные формы, а не в шумный мерч.',
  outerwear:
    'Верхняя одежда строится вокруг quiet luxury и северного характера региона: Полесье, ночная архитектура и лесной код читаются как зрелая outdoor-fashion история.',
  bottoms:
    'Брюки и utility-силуэты добавляют architectural logic: функциональность, ритм швов и restrained palette вместо декоративного этно-костюма.',
  footwear:
    'Обувная линейка переводит Belarus Heritage в отдельный premium drop: зубр, Минск, Полесье и орнамент становятся частью формы, emboss-деталей и palette logic.',
  headwear:
    'Головные уборы работают как быстрый вход в бренд: зимний характер, knit-текстуры и флаговые сигналы без ощущения дешевого сувенира.',
  accessories:
    'Аксессуары собирают Belarus Heritage через travel objects и quiet luxury details: паспортный холдер, leather goods и практичные предметы с культурным кодом.',
  souvenirs:
    'Сувенирная линия намеренно собрана как gallery gift layer: интерьер, объекты и travel-подарки с белорусскими мотивами, но без китча и базарной эстетики.',
};

export const categoryIconBySlug: Record<string, string> = {
  tshirts: '/miniapp/optimized/icon-tshirts.webp',
  hoodies: '/miniapp/optimized/icon-hoodies.webp',
  outerwear: '/miniapp/optimized/icon-outerwear.webp',
  bottoms: '/miniapp/optimized/icon-bottoms.webp',
  footwear: '/miniapp/optimized/icon-footwear.webp',
  headwear: '/miniapp/optimized/icon-headwear.webp',
  accessories: '/miniapp/optimized/icon-accessories.webp',
  souvenirs: '/miniapp/optimized/icon-souvenirs.webp',
};

export const categoryGlyphBySlug: Record<string, string> = {
  tshirts: 'TS',
  hoodies: 'HD',
  outerwear: 'OW',
  bottoms: 'BT',
  footwear: 'FW',
  headwear: 'HW',
  accessories: 'AC',
  souvenirs: 'SV',
};

export function getCategoryIcon(slug: string): string {
  return categoryIconBySlug[slug] ?? '/miniapp/optimized/icon-search.webp';
}

export function getCategoryGlyph(slug: string): string {
  return categoryGlyphBySlug[slug] ?? slug.slice(0, 2).toUpperCase();
}

export function getOptimizedProductImage(imagePath: string): string {
  const optimizedMatch = imagePath.match(/^\/products\/(.+)\.(png|jpe?g)$/i);

  if (!optimizedMatch) {
    return imagePath;
  }

  return `/products/optimized/${optimizedMatch[1]}.webp`;
}

export const featuredProductIds = [1, 5, 9, 13, 21, 27, 35, 38];

export function formatStarsPrice(priceStars: number): string {
  return `${priceStars} ★`;
}

export function slugifyProductTitle(title: string): string {
  return title
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-');
}

export function getProductSlug(product: Pick<CatalogProduct, 'title'>): string {
  return slugifyProductTitle(product.title);
}

export function getProductHref(product: Pick<CatalogProduct, 'title'>): string {
  return `/product/${getProductSlug(product)}`;
}

export function getProductSizeOptions(categorySlug: string): string[] {
  if (['tshirts', 'hoodies', 'outerwear', 'bottoms'].includes(categorySlug)) {
    return apparelSizes;
  }

  if (categorySlug === 'footwear') {
    return footwearSizes;
  }

  return accessorySizes;
}

export function getDefaultProductSize(categorySlug: string): string {
  return getProductSizeOptions(categorySlug)[0] ?? 'ONE SIZE';
}

export function getBelarusHeritageContext(categorySlug: string): string {
  return belarusHeritageContextByCategory[categorySlug] ?? belarusHeritageContextByCategory.souvenirs;
}
