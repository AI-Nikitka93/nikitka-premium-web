import { mkdir, readdir, stat } from 'node:fs/promises';
import path from 'node:path';

import sharp from 'sharp';

const projectRoot = process.cwd();
const productsInputDir = path.join(projectRoot, 'public', 'products');
const productsOutputDir = path.join(productsInputDir, 'optimized');
const miniappInputDir = path.join(projectRoot, 'public', 'miniapp');
const miniappOutputDir = path.join(miniappInputDir, 'optimized');
const heroInputPath = path.join(projectRoot, 'public', 'miniapp', 'hero-background.jpeg');
const heroOutputPath = path.join(projectRoot, 'public', 'miniapp', 'hero-background.webp');

async function optimizeProductImages() {
  await mkdir(productsOutputDir, { recursive: true });
  const files = await readdir(productsInputDir);

  for (const file of files) {
    const inputPath = path.join(productsInputDir, file);
    const fileStat = await stat(inputPath);

    if (!fileStat.isFile()) {
      continue;
    }

    if (!/\.(png|jpe?g)$/i.test(file)) {
      continue;
    }

    const outputName = file.replace(/\.(png|jpe?g)$/i, '.webp');
    const outputPath = path.join(productsOutputDir, outputName);

    await sharp(inputPath)
      .resize({ width: 960, height: 1200, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 78, effort: 5 })
      .toFile(outputPath);
  }
}

async function optimizeHeroImage() {
  await sharp(heroInputPath)
    .resize({ width: 1600, height: 1000, fit: 'cover', withoutEnlargement: true })
    .webp({ quality: 76, effort: 5 })
    .toFile(heroOutputPath);
}

async function optimizeMiniappImages() {
  await mkdir(miniappOutputDir, { recursive: true });
  const files = await readdir(miniappInputDir);

  for (const file of files) {
    const inputPath = path.join(miniappInputDir, file);
    const fileStat = await stat(inputPath);

    if (!fileStat.isFile()) {
      continue;
    }

    if (!/\.(png|jpe?g)$/i.test(file)) {
      continue;
    }

    if (file === 'hero-background.jpeg') {
      continue;
    }

    const outputName = file.replace(/\.(png|jpe?g)$/i, '.webp');
    const outputPath = path.join(miniappOutputDir, outputName);

    await sharp(inputPath)
      .resize({ width: 512, height: 512, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 74, effort: 5 })
      .toFile(outputPath);
  }
}

await optimizeProductImages();
await optimizeHeroImage();
await optimizeMiniappImages();

console.log('Optimized product, hero, and miniapp images.');
