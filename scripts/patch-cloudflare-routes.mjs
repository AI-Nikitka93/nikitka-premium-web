import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const routesPath = path.resolve('dist', '_routes.json');
const publicAssetExcludes = new Set([
  '/',
  '/_astro/*',
  '/favicon.ico',
  '/favicon.svg',
  '/miniapp/brand-seal.png',
  '/miniapp/empty-cart.png',
  '/miniapp/empty-favorites.png',
  '/miniapp/empty-search.png',
  '/miniapp/hero-background.jpeg',
  '/miniapp/icon-accessories.png',
  '/miniapp/icon-bottoms.png',
  '/miniapp/icon-cart.png',
  '/miniapp/icon-footwear.png',
  '/miniapp/icon-headwear.png',
  '/miniapp/icon-hoodies.png',
  '/miniapp/icon-outerwear.png',
  '/miniapp/icon-profile.png',
  '/miniapp/icon-search.png',
  '/miniapp/icon-souvenirs.png',
  '/miniapp/icon-tshirts.png',
  '/miniapp/loading-mark.png',
  '/miniapp/ornament-accent.png',
  '/miniapp/ornament-primary.png',
  '/miniapp/pattern-tile.png',
  '/miniapp/ribbon-texture.png',
  '/products/belarus-expedition-thermos.jpeg',
  '/products/belarus-forest-candle.jpeg',
  '/products/belarus-grid-mug.jpeg',
  '/products/belarus-heritage-gallery-poster-v2.jpeg',
  '/products/belarus-heritage-gallery-poster.png',
  '/products/belarus-heritage-gift-box.jpeg',
  '/products/belarus-ornament-core-tee.png',
  '/products/belarus-pattern-coasters.jpeg',
  '/products/belarus-winter-snow-globe.jpeg',
  '/products/bison-winter-puffer-vest.png',
  '/products/bison-winter-ushanka.png',
  '/products/border-rhythm-cargo-pants.png',
  '/products/castle-shadow-loafer.png',
  '/products/castle-shadows-hoodie.png',
  '/products/cornflower-code-beanie.png',
  '/products/cornflower-code-crewneck.png',
  '/products/cornflower-tech-slip-on.png',
  '/products/flag-motion-tee.png',
  '/products/forest-signal-balaclava.png',
  '/products/forest-signal-mule.png',
  '/products/heritage-knit-beanie.png',
  '/products/minimal-core-tee.png',
  '/products/minsk-grid-hoodie.png',
  '/products/mir-nesvizh-art-poster.jpeg',
  '/products/nesvizh-night-coach-jacket.png',
  '/products/ornament-derby.png',
  '/products/polesie-mist-hiker.png',
  '/products/polesie-mist-notebook.jpeg',
  '/products/polesie-mist-windbreaker.png',
  '/products/red-forest-signal-zip-hoodie.png',
  '/products/red-line-metro-high-top.png',
  '/products/state-code-chelsea-boot.png',
  '/products/state-code-passport-holder.jpeg',
  '/products/state-line-trucker-luxe.png',
  '/products/zubr-form-desk-sculpture.jpeg',
  '/products/zubr-line-oversize-tee.png',
  '/products/zubr-metal-magnet.jpeg',
  '/products/zubr-trail-low.png',
  '/products/zubr-wool-beanie.png',
  '/catalog',
  '/product/*',
]);

const raw = await readFile(routesPath, 'utf8');
const config = JSON.parse(raw);
const previousExcludeCount = Array.isArray(config.exclude) ? config.exclude.length : 0;

config.exclude = Array.isArray(config.exclude)
  ? config.exclude.filter((entry) => !publicAssetExcludes.has(entry))
  : [];

await writeFile(routesPath, `${JSON.stringify(config, null, 2)}\n`, 'utf8');

console.log(
  `Patched dist/_routes.json: ${previousExcludeCount} excludes -> ${config.exclude.length} excludes.`,
);
