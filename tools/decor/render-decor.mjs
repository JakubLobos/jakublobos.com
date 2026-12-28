// Pre-renders the sky decoration (fog, guestbook clouds, night planet, grain) into WebP files,
// so the site never runs an SVG turbulence filter or a CSS filter at runtime (T05).
// Run manually: `node tools/decor/render-decor.mjs`. The outputs are committed; astro:assets
// re-encodes them to AVIF/WebP at build. The art parameters are the prototype's.
/* global document, Image, ImageData -- rasterise() and encodeTile() run part of their code in the page */
import { chromium } from '@playwright/test';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createRng } from '../../apps/web/src/lib/motion/rng.ts';

const OUT = fileURLToPath(new URL('../../apps/web/src/assets/decor/', import.meta.url));

// The prototype tints the fog for the dark theme with this filter on the live layer.
const FOG_DARK = 'brightness(0.17) sepia(1) hue-rotate(192deg) saturate(2.2)';
// ...and dims the footer planet with this one.
const PLANET_NIGHT = 'brightness(0.5) saturate(0.85) contrast(1.05)';

const fogFilter = ({ frequency, seed, k3, slope, intercept, blur, elevation }) => `
  <filter id="f" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency="${frequency}" numOctaves="5" seed="${seed}" result="n"/>
    <feComposite in="n" in2="SourceGraphic" operator="arithmetic" k1="0" k2="1" k3="${k3}" k4="-0.5" result="m"/>
    <feComponentTransfer in="m" result="shape"><feFuncA type="linear" slope="${slope}" intercept="${intercept}"/></feComponentTransfer>
    <feGaussianBlur in="shape" stdDeviation="${blur}" result="soft"/>
    <feDiffuseLighting in="soft" surfaceScale="11" diffuseConstant="1.8" lighting-color="#ffffff" result="lit"><feDistantLight azimuth="270" elevation="${elevation}"/></feDiffuseLighting>
    <feColorMatrix in="lit" type="matrix" values="0.45 0 0 0 0.55  0 0.4 0 0 0.6  0 0 0.3 0 0.72  0 0 0 1 0" result="tint"/>
    <feComposite in="tint" in2="soft" operator="in"/>
  </filter>`;

const FOG = {
  back: {
    frequency: '0.0008 0.0018',
    seed: 4,
    k3: 1.0,
    slope: 2.4,
    intercept: -0.12,
    blur: 7,
    elevation: 30,
  },
  front: {
    frequency: '0.0012 0.0026',
    seed: 11,
    k3: 1.08,
    slope: 2.6,
    intercept: -0.18,
    blur: 6,
    elevation: 32,
  },
};

// CSS px of each fog layer in the prototype's hero (100vw + 28vw wide; back is the whole sky,
// front 60 % of it on desktop and 50 % on mobile) at 1440 x 900 and 390 x 844.
const FOG_SIZES = {
  desktop: { width: 1843, sky: 1102, front: 0.6, scale: 1 },
  mobile: { width: 499, sky: 1058, front: 0.5, scale: 2 },
};

/** The SVG is drawn at `scale` through its viewBox, so the noise keeps its CSS-px frequency. */
function fogSvg(layer, width, height, scale) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width * scale}" height="${height * scale}" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity="1"/></linearGradient>
      ${fogFilter(FOG[layer])}
    </defs>
    <rect width="100%" height="100%" fill="url(#g)" filter="url(#f)"/>
  </svg>`;
}

// Guestbook clouds: the circles of each puff, in a 300 x 150 viewBox.
const CLOUDS = [
  {
    seed: 3,
    circles: [
      [52, 81, 27],
      [112, 71, 47],
      [183, 73, 46],
      [243, 88, 25],
      [133, 97, 25],
      [188, 97, 26],
      [160, 99, 23],
    ],
  },
  {
    seed: 7,
    circles: [
      [67, 83, 30],
      [119, 74, 44],
      [179, 69, 44],
      [245, 87, 26],
      [113, 104, 26],
      [97, 104, 30],
      [174, 103, 28],
    ],
  },
  {
    seed: 12,
    circles: [
      [64, 86, 27],
      [112, 80, 37],
      [154, 62, 56],
      [189, 73, 38],
      [247, 87, 23],
      [135, 105, 32],
      [190, 99, 25],
      [132, 102, 28],
    ],
  },
  {
    seed: 19,
    circles: [
      [58, 84, 26],
      [98, 71, 43],
      [145, 64, 51],
      [190, 73, 45],
      [243, 80, 33],
      [102, 98, 23],
      [167, 97, 23],
      [207, 97, 26],
    ],
  },
  {
    seed: 23,
    circles: [
      [55, 82, 29],
      [110, 76, 40],
      [147, 68, 50],
      [195, 76, 42],
      [243, 86, 28],
      [204, 101, 32],
      [191, 103, 24],
      [138, 104, 31],
    ],
  },
  {
    seed: 31,
    circles: [
      [53, 78, 31],
      [125, 74, 42],
      [180, 74, 41],
      [244, 82, 28],
      [104, 104, 23],
      [119, 98, 23],
      [145, 98, 30],
    ],
  },
  {
    seed: 37,
    circles: [
      [66, 84, 29],
      [93, 78, 37],
      [129, 62, 52],
      [165, 66, 45],
      [202, 74, 41],
      [238, 76, 32],
      [169, 100, 31],
      [179, 99, 27],
      [85, 103, 24],
    ],
  },
];
// The filter spills past the 300 x 150 box; the image covers -60..360 x -60..210 (Clouds.astro).
const CLOUD_BOX = { x: -60, y: -60, width: 420, height: 270, scale: 2 };

function cloudSvg({ seed, circles }) {
  const { x, y, width, height, scale } = CLOUD_BOX;
  const shapes = circles.map(([cx, cy, r]) => `<circle cx="${cx}" cy="${cy}" r="${r}"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width * scale}" height="${height * scale}" viewBox="${x} ${y} ${width} ${height}">
    <defs><filter id="f" x="-20%" y="-40%" width="140%" height="180%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="3" seed="${seed}" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="12" xChannelSelector="R" yChannelSelector="G" result="d"/>
      <feGaussianBlur in="d" stdDeviation="4" result="soft"/>
      <feGaussianBlur in="d" stdDeviation="14" result="hgt"/>
      <feDiffuseLighting in="hgt" surfaceScale="26" diffuseConstant="1.25" lighting-color="#ffffff" result="lit"><feDistantLight azimuth="270" elevation="50"/></feDiffuseLighting>
      <feColorMatrix in="lit" type="matrix" values="0.24 0 0 0 0.78  0 0.28 0 0 0.73  0 0 0.18 0 0.84  0 0 0 1 0" result="tint"/>
      <feComposite in="tint" in2="soft" operator="in"/>
    </filter></defs>
    <g fill="#fff" filter="url(#f)">${shapes}<rect x="62" y="94" width="176" height="30" rx="15"/></g>
  </svg>`;
}

// The hero's film grain (Grain.astro). Black and white specks with the noise in their alpha, so the
// overlay needs no blend mode. Few alpha levels keep the lossless file small.
const GRAIN = { size: 192, seed: 7, levels: 8, clip: 2.5, soften: 0.22 };

function grainPixels({ size, seed, levels, clip, soften }) {
  const rng = createRng(seed);
  const white = Array.from(
    { length: size * size },
    () => Math.sqrt(-2 * Math.log(1 - rng())) * Math.cos(2 * Math.PI * rng()),
  );
  // A small wrapped blur rounds the specks and keeps the tile seamless.
  const at = (x, y) => white[((y + size) % size) * size + ((x + size) % size)];
  const kernel = [soften, 1, soften];
  const soft = white.map((_, i) => {
    let sum = 0;
    for (const [dy, ky] of kernel.entries())
      for (const [dx, kx] of kernel.entries())
        sum += kx * ky * at((i % size) + dx - 1, Math.floor(i / size) + dy - 1);
    return sum;
  });
  const deviation = Math.sqrt(soft.reduce((sum, v) => sum + v * v, 0) / soft.length);
  return soft.flatMap((v) => {
    const tone = v > 0 ? 255 : 0;
    const strength = Math.min(1, Math.abs(v) / deviation / clip);
    return [tone, tone, tone, Math.round((Math.round(strength * levels) / levels) * 255)];
  });
}

const browser = await chromium.launch();
const page = await browser.newPage();

/**
 * Draws an image into a canvas in the page and returns WebP bytes. Options: a CSS `filter` for
 * the canvas, and `fadeTop` (0..1): the prototype's mask that fades the layer in from the top.
 */
async function rasterise(src, { filter = 'none', fadeTop = 0, quality = 0.9 } = {}) {
  const dataUrl = await page.evaluate(
    async ({ src, filter, fadeTop, quality }) => {
      const img = new Image();
      img.src = src;
      await img.decode();
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d');
      ctx.filter = filter;
      ctx.drawImage(img, 0, 0);
      if (fadeTop > 0) {
        ctx.filter = 'none';
        ctx.globalCompositeOperation = 'destination-in';
        const fade = ctx.createLinearGradient(0, 0, 0, canvas.height);
        fade.addColorStop(0, 'rgba(0,0,0,0)');
        fade.addColorStop(fadeTop, 'rgba(0,0,0,1)');
        ctx.fillStyle = fade;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      return canvas.toDataURL('image/webp', quality);
    },
    { src, filter, fadeTop, quality },
  );
  return Buffer.from(dataUrl.slice(dataUrl.indexOf(',') + 1), 'base64');
}

/** Encodes raw RGBA pixels of a square tile; quality 1 is lossless WebP in Chromium. */
async function encodeTile(pixels, size) {
  const dataUrl = await page.evaluate(
    ({ pixels, size }) => {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = size;
      const image = new ImageData(new Uint8ClampedArray(pixels), size, size);
      canvas.getContext('2d').putImageData(image, 0, 0);
      return canvas.toDataURL('image/webp', 1);
    },
    { pixels, size },
  );
  return Buffer.from(dataUrl.slice(dataUrl.indexOf(',') + 1), 'base64');
}

const svgUrl = (svg) => `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;

function save(name, bytes) {
  writeFileSync(`${OUT}${name}`, bytes);
  console.log(`${name}: ${(bytes.length / 1024).toFixed(1)} KB`);
}

for (const [device, { width, sky, front, scale }] of Object.entries(FOG_SIZES)) {
  for (const [layer, height] of [
    ['back', sky],
    ['front', Math.round(sky * front)],
  ]) {
    const src = svgUrl(fogSvg(layer, width, height, scale));
    save(`fog-${layer}-${device}.webp`, await rasterise(src, { fadeTop: 0.22 }));
    save(
      `fog-${layer}-${device}-dark.webp`,
      await rasterise(src, { fadeTop: 0.22, filter: FOG_DARK }),
    );
  }
}

for (const [i, cloud] of CLOUDS.entries()) {
  save(`cloud-${i}.webp`, await rasterise(svgUrl(cloudSvg(cloud))));
}

save('grain.webp', await encodeTile(grainPixels(GRAIN), GRAIN.size));

const planet = readFileSync(`${OUT}planet.webp`).toString('base64');
save(
  'planet-night.webp',
  await rasterise(`data:image/webp;base64,${planet}`, { filter: PLANET_NIGHT, quality: 0.85 }),
);

await browser.close();
