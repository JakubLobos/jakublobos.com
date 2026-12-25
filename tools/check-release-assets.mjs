// Lists every release asset that is missing or wrong in the built site, then exits 1 if any are.
// Run after `astro build`; add --release for the production build (checks the public URLs).
//
// Usage: node tools/check-release-assets.mjs [--dist apps/web/dist] [--release]
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

const { values } = parseArgs({
  options: {
    dist: { type: 'string', default: 'apps/web/dist' },
    release: { type: 'boolean', default: false },
  },
});
const dist = resolve(values.dist);

const SITE_URL = 'https://jakublobos.com';
const API_URL = 'https://api.jakublobos.com';
const problems = [];

function read(name) {
  try {
    return readFileSync(join(dist, name));
  } catch {
    return undefined;
  }
}

function gifSize(file) {
  if (!/^GIF8[79]a$/.test(file.subarray(0, 6).toString('latin1'))) return undefined;
  return [file.readUInt16LE(6), file.readUInt16LE(8)];
}

// Walks the segments to the frame header (SOFn; C4, C8 and CC share the range but aren't frames).
function jpegSize(file) {
  if (file.length < 4 || file.readUInt16BE(0) !== 0xffd8) return undefined;
  let offset = 2;
  while (offset + 9 <= file.length && file[offset] === 0xff) {
    const marker = file[offset + 1];
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      return [file.readUInt16BE(offset + 7), file.readUInt16BE(offset + 5)];
    }
    offset += 2 + file.readUInt16BE(offset + 2);
  }
  return undefined;
}

// Share images, in the pages' order: the animated GIF for apps that can use it, then the still card.
// LinkedIn and Telegram take at most 5 MB. WhatsApp documents 600 KB (reports say 300 KB) and shows
// no image above it, so the still stays under 300 KB.
const SHARE_IMAGES = [
  { name: 'og/og-animation-v3.gif', format: 'GIF', size: gifSize, maxBytes: 5_000_000 },
  { name: 'og/og-static-v3.jpg', format: 'JPEG', size: jpegSize, maxBytes: 300 * 1024 },
];
for (const { name, format, size, maxBytes } of SHARE_IMAGES) {
  const file = read(name);
  if (file === undefined) {
    problems.push(`missing ${name}`);
    continue;
  }
  const dimensions = size(file)?.join('x');
  if (dimensions === undefined) problems.push(`${name} is not a ${format}`);
  else if (dimensions !== '1200x630') problems.push(`${name} is ${dimensions}, expected 1200x630`);
  if (file.length > maxBytes) problems.push(`${name} is ${file.length} bytes, over ${maxBytes}`);
}
// The pages must point at exactly these files: og:image in order, and the still card for X.
const shareUrlPattern = /<meta (?:property="og:image"|name="twitter:image") content="([^"]+)"/g;
const expectedShareUrls = [...SHARE_IMAGES, SHARE_IMAGES[1]].map(({ name }) => `/${name}`);
for (const page of ['index.html', 'pl.html']) {
  const urls = [...(read(page)?.toString() ?? '').matchAll(shareUrlPattern)].map(([, url]) => url);
  const paths = urls.map((url) => URL.parse(url)?.pathname);
  if (paths.join() !== expectedShareUrls.join()) {
    problems.push(`${page} share images are [${urls}], expected [${expectedShareUrls}]`);
  }
  if (values.release) {
    for (const url of urls) {
      if (!url.startsWith(`${SITE_URL}/`))
        problems.push(`${page} share image ${url} is not under ${SITE_URL}`);
    }
  }
}

const sitemap = read('sitemap-0.xml');
if (read('sitemap-index.xml') === undefined || sitemap === undefined) {
  problems.push('missing sitemap-index.xml / sitemap-0.xml');
} else {
  const locations = [...sitemap.toString().matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, loc]) => loc);
  for (const loc of locations) {
    if (/\/(__|404)/.test(new URL(loc).pathname)) problems.push(`sitemap lists ${loc}`);
  }
  if (values.release) {
    for (const loc of locations) {
      if (!loc.startsWith(`${SITE_URL}/`))
        problems.push(`sitemap URL ${loc} is not under ${SITE_URL}`);
    }
  }
}

const robots = read('robots.txt')?.toString();
if (robots === undefined) problems.push('missing robots.txt');
else {
  if (!/^Disallow:\s*\/set-language\s*$/m.test(robots))
    problems.push('robots.txt does not disallow /set-language');
  if (!/^Sitemap:\s*\S+sitemap-index\.xml\s*$/m.test(robots))
    problems.push('robots.txt does not reference the sitemap');
  if (values.release && !robots.includes(`Sitemap: ${SITE_URL}/`)) {
    problems.push(`robots.txt sitemap is not under ${SITE_URL}`);
  }
}

if (read('_headers') === undefined) problems.push('missing _headers');

if (values.release) {
  for (const [name, expected] of [
    ['PUBLIC_SITE_URL', SITE_URL],
    ['PUBLIC_API_BASE_URL', API_URL],
  ]) {
    if (process.env[name] !== expected) {
      problems.push(
        `${name} is ${JSON.stringify(process.env[name] ?? null)}, expected ${expected}`,
      );
    }
  }
  // The env only matters if it reached the build, so also look for the API origin in the client code.
  const scripts = readdirSync(join(dist, '_astro')).filter((n) => n.endsWith('.js'));
  const hasApi = scripts.some(
    (n) => statSync(join(dist, '_astro', n)).isFile() && read(`_astro/${n}`)?.includes(API_URL),
  );
  if (!hasApi)
    problems.push(`no client script contains ${API_URL}; rebuild with PUBLIC_API_BASE_URL set`);
}

if (problems.length > 0) {
  console.error(
    `Release assets: ${problems.length} problem(s)\n${problems.map((p) => `  - ${p}`).join('\n')}`,
  );
  process.exit(1);
}
console.log('Release assets OK.');
