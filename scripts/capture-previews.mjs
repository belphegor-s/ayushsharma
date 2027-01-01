#!/usr/bin/env node
/**
 * Project preview capture.
 *
 * Opens each project's live site in headless Chrome, once with a light and once
 * with a dark colour scheme, and saves the first screen as WebP under
 * public/projects/. A manifest with sizes and blur placeholders goes to
 * lib/previews.json, which the cards and the detail dialog read. File names carry a
 * content hash, so optimized images can be cached for long and a new capture still
 * shows up at once.
 *
 * Usage:
 *   npm run previews               # every project
 *   npm run previews -- pluck huddle  # only these slugs
 *
 * Needs a local Chrome (or Edge via PREVIEW_CHANNEL=msedge). playwright-core
 * never downloads a browser of its own.
 */
import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, unlink, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import sharp from 'sharp';
import { chromium } from 'playwright-core';
import { projects } from '../lib/projects.js';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const OUT_DIR = path.join(ROOT, 'public', 'projects');
const MANIFEST = path.join(ROOT, 'lib', 'previews.json');

// `captureWidth` on a project overrides the width, for a first section that ends above the fold.
const WIDTH = 1440;
const RATIO = 1.6;
// Twice the widest slot (the dialog, 622px). next/image derives the smaller sizes.
const OUTPUT_WIDTH = 1280;
// Sites captured at once, each in two colour schemes.
const CONCURRENCY = 3;
// Below this share of differing pixels the dark capture is treated as the light one.
const SAME_THRESHOLD = 0.01;

const only = process.argv.slice(2);
const targets = only.length ? projects.filter((p) => only.includes(p.slug)) : projects;
if (targets.length === 0) {
  console.error(`No projects match: ${only.join(', ')}`);
  process.exit(1);
}

async function loadManifest() {
  try {
    return JSON.parse(await readFile(MANIFEST, 'utf8'));
  } catch {
    return {};
  }
}

async function capture(browser, { url, captureWidth: width = WIDTH }, colorScheme) {
  const context = await browser.newContext({ viewport: { width, height: width / RATIO }, deviceScaleFactor: 2, colorScheme, reducedMotion: 'reduce' });
  const page = await context.newPage();
  try {
    await page.goto(url, { waitUntil: 'networkidle', timeout: 45000 }).catch(() => page.waitForLoadState('load'));
    await page.evaluate(() => document.fonts?.ready);
    // Turn down a consent notice, so it is not in the picture.
    await page.getByRole('button', { name: 'No thanks' }).click({ timeout: 1000 }).catch(() => {});
    // Let entrance animations and late images settle.
    await page.waitForTimeout(1500);
    return await page.screenshot({ type: 'png' });
  } finally {
    await context.close();
  }
}

async function share(a, b) {
  const size = { width: 160, height: 100, fit: 'fill' };
  const [x, y] = await Promise.all([sharp(a).resize(size).raw().toBuffer(), sharp(b).resize(size).raw().toBuffer()]);
  let diff = 0;
  for (let i = 0; i < x.length; i += 3) {
    if (Math.abs(x[i] - y[i]) + Math.abs(x[i + 1] - y[i + 1]) + Math.abs(x[i + 2] - y[i + 2]) > 48) diff++;
  }
  return diff / (x.length / 3);
}

async function save(png, name) {
  const { data, info } = await sharp(png).resize({ width: OUTPUT_WIDTH }).webp({ quality: 86, effort: 6 }).toBuffer({ resolveWithObject: true });
  const file = `${name}.${createHash('sha256').update(data).digest('hex').slice(0, 8)}.webp`;
  await writeFile(path.join(OUT_DIR, file), data);
  const blur = await sharp(png).resize(16).webp({ quality: 40 }).toBuffer();
  return { src: `/projects/${file}`, width: info.width, height: info.height, blur: `data:image/webp;base64,${blur.toString('base64')}` };
}

const manifest = await loadManifest();
await mkdir(OUT_DIR, { recursive: true });
const browser = await chromium.launch({ channel: process.env.PREVIEW_CHANNEL || 'chrome' });

try {
  const queue = [...targets];
  const worker = async () => {
    for (let project = queue.shift(); project; project = queue.shift()) await run(project);
  };
  const run = async (project) => {
    const line = `${project.slug.padEnd(10)} ${project.url} …`;
    try {
      const [light, dark] = await Promise.all([capture(browser, project, 'light'), capture(browser, project, 'dark')]);
      const entry = { light: await save(light, `${project.slug}-light`), captured: new Date().toISOString().slice(0, 10) };
      if ((await share(light, dark)) > SAME_THRESHOLD) entry.dark = await save(dark, `${project.slug}-dark`);
      manifest[project.slug] = entry;
      console.log(`${line} ${entry.dark ? 'light + dark' : 'light only'}`);
    } catch (err) {
      console.log(`${line} failed (${err.message.split('\n')[0]}), keeping previous capture`);
    }
  };
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
} finally {
  await browser.close();
}

const sorted = Object.fromEntries(projects.filter((p) => manifest[p.slug]).map((p) => [p.slug, manifest[p.slug]]));
await writeFile(MANIFEST, `${JSON.stringify(sorted, null, 2)}\n`);

// Drop captures the manifest no longer points at.
const used = new Set(Object.values(sorted).flatMap(({ light, dark }) => [light, dark].filter(Boolean).map((image) => path.basename(image.src))));
for (const file of await readdir(OUT_DIR)) {
  if (file.endsWith('.webp') && !used.has(file)) await unlink(path.join(OUT_DIR, file));
}
console.log(`Wrote ${path.relative(ROOT, MANIFEST)}`);
