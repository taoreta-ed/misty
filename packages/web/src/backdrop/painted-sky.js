/**
 * Backdrops painted on one canvas: a realistic Milky Way and an 8-bit landscape. Each has a
 * night version for dark mode and a daytime one for light mode, with the same composition.
 * A fixed seed keeps every render (and screenshot) identical.
 *
 * Static on purpose: animating anything behind the glass would force the browser to
 * recompute every panel's backdrop blur on each frame.
 *
 * Text must stay readable on top, so large areas never get brighter (night) or darker (day)
 * than the values listed in packages/tokens/scripts/check-contrast.mjs.
 */

/** Seeded PRNG (mulberry32) → function returning 0..1 */
function createRandom(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const rgb = (c, alpha = 1) => `rgba(${c.map(Math.round).join(', ')}, ${alpha})`;

/**
 * Smooth value noise summed over a few octaves → function (x, y) returning ~0..1.
 * It runs hundreds of thousands of times per painting, so it is written inline: helper functions
 * made it slower.
 */
function createNoise(random) {
  const SIZE = 64;
  const MASK = SIZE - 1;
  const grid = Float32Array.from({ length: SIZE * SIZE }, random);
  return (x, y) => {
    let sum = 0;
    let amplitude = 0.5;
    for (let octave = 0; octave < 5; octave++) {
      const xi = Math.floor(x);
      const yi = Math.floor(y);
      const tx = x - xi;
      const ty = y - yi;
      const u = tx * tx * (3 - 2 * tx);
      const v = ty * ty * (3 - 2 * ty);
      const left = xi & MASK;
      const right = (xi + 1) & MASK;
      const row = (yi & MASK) * SIZE;
      const next = ((yi + 1) & MASK) * SIZE;
      const top = grid[row + left] * (1 - u) + grid[row + right] * u;
      const bottom = grid[next + left] * (1 - u) + grid[next + right] * u;
      sum += (top * (1 - v) + bottom * v) * amplitude;
      x = x * 2 + 17.3;
      y = y * 2 + 9.1;
      amplitude /= 2;
    }
    return sum / 0.97;
  };
}

/* ---------- Milky Way ---------- */

const MILKY_WAY = {
  // Misty night: no pure blacks and soft stars, the counterpart of the pale dawn below. The stars
  // are as light as the text, so brighter ones would disturb it wherever it sits on the sky.
  dark: {
    sky: { top: [24, 29, 58], bottom: [36, 40, 76] },
    haze: [64, 63, 108],
    core: [82, 72, 98],
    stars: [
      [118, 126, 162],
      [106, 120, 168],
      [130, 120, 142],
    ],
    halo: [110, 124, 172, 0.3],
  },
  // Dawn: the galaxy is still visible, in pearl and rose, over a pale blue sky.
  light: {
    sky: { top: [166, 190, 238], bottom: [204, 210, 246] },
    haze: [226, 212, 248],
    core: [255, 226, 222],
    stars: [
      [255, 255, 255],
      [255, 255, 255],
      [255, 248, 232],
    ],
    halo: [255, 255, 255, 0.7],
  },
};
const HAZE_SCALE = 3; // the haze is soft, so it is computed at a third of the resolution

function paintMilkyWay(canvas, width, height, theme) {
  const { sky, haze: hazeColor, core: coreColor, stars, halo: haloColor } = MILKY_WAY[theme];
  const random = createRandom(7);
  const noise = createNoise(random);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);

  // The galaxy crosses the screen from the bottom left to the top right.
  const unit = Math.hypot(width, height);
  const normal = [height / unit, width / unit];
  const bandAt = (x, y) => {
    const u = x / unit;
    const v = y / unit;
    const bend = (noise(u * 3 + 5, v * 3) - 0.5) * 0.16;
    const distance = ((x - width / 2) * normal[0] + (y - height / 2) * normal[1]) / unit + bend;
    const clouds = noise(u * 9, v * 9 + 20);
    const glow = Math.exp(-((distance / 0.15) ** 2)) * (0.35 + 0.95 * clouds);
    // Dark dust lanes split the bright core, like the Great Rift.
    const dust = clamp01((noise(u * 13 + 40, v * 13) - 0.47) * 5) * Math.exp(-((distance / 0.07) ** 2));
    return { glow: clamp01(glow * (1 - 0.72 * dust)), core: Math.exp(-((distance / 0.065) ** 2)) * (1 - dust) * clouds };
  };

  const haze = document.createElement('canvas');
  haze.width = Math.ceil(width / HAZE_SCALE);
  haze.height = Math.ceil(height / HAZE_SCALE);
  const hazeCtx = haze.getContext('2d');
  const image = hazeCtx.createImageData(haze.width, haze.height);
  // Plain numbers in this loop: creating arrays for every pixel made it slower.
  const { data, width: columns, height: rows } = image;
  for (let y = 0, i = 0; y < rows; y++) {
    const skyColor = mix(sky.top, sky.bottom, y / rows);
    for (let x = 0; x < columns; x++, i += 4) {
      const { glow, core } = bandAt(x * HAZE_SCALE, y * HAZE_SCALE);
      const grain = random() - 0.5; // hides 8-bit color banding
      const hazeAmount = glow * 0.85;
      const coreAmount = clamp01(core * 1.25);
      for (let c = 0; c < 3; c++) {
        const base = skyColor[c] + (hazeColor[c] - skyColor[c]) * hazeAmount;
        data[i + c] = base + (coreColor[c] - base) * coreAmount + grain;
      }
      data[i + 3] = 255;
    }
  }
  hazeCtx.putImageData(image, 0, 0);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(haze, 0, 0, haze.width * HAZE_SCALE, haze.height * HAZE_SCALE);

  const star = (x, y, radius, alpha) => {
    ctx.fillStyle = rgb(stars[Math.floor(random() * stars.length)], alpha);
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  };

  // Star dust: faint points that gather along the galaxy.
  const area = width * height;
  for (let n = 0; n < area / 90; n++) {
    const x = random() * width;
    const y = random() * height;
    if (random() < 0.07 + bandAt(x, y).glow * 0.75) star(x, y, 0.3 + random() * 0.35, 0.2 + random() * 0.4);
  }
  // Field stars, mostly small.
  for (let n = 0; n < area / 4200; n++) {
    const size = random() ** 4;
    star(random() * width, random() * height, 0.5 + size * 0.9, 0.5 + random() * 0.5);
  }
  // A few bright ones with a halo.
  for (let n = 0; n < area / 75000; n++) {
    const x = random() * width;
    const y = random() * height;
    const halo = ctx.createRadialGradient(x, y, 0, x, y, 7);
    halo.addColorStop(0, rgb(haloColor.slice(0, 3), haloColor[3]));
    halo.addColorStop(1, rgb(haloColor.slice(0, 3), 0));
    ctx.fillStyle = halo;
    ctx.fillRect(x - 7, y - 7, 14, 14);
    star(x, y, 1.3, 1);
  }
}

/* ---------- 8-bit Night / 8-bit Day ---------- */

const PIXEL = 4; // CSS px per "pixel"
const PIXEL_ART = {
  dark: {
    sky: ['#0A0A20', '#10102E', '#17143D', '#21194C', '#2F1F5A', '#432766', '#5A2F6E'],
    ranges: ['#2A1C50', '#140F30'],
    details: paintPixelStars,
  },
  light: {
    sky: ['#8FC4F2', '#A3D0F5', '#B8DBF7', '#CDE4F8', '#E2E6F6', '#F5E3EA', '#FFE0D6'],
    ranges: ['#BDB4E6', '#97A6DC'],
    details: paintPixelClouds,
  },
};
// Dim on purpose: a 4px block is large enough to disturb text, so text passes AA even over a star.
// The lightest one is listed in check-contrast.mjs.
const PIXEL_STARS = ['#333968', '#3E457A', '#474E84', '#544C61'];
const PIXEL_CLOUD = { light: '#FFFFFF', shade: '#DCE6FA' };
const PIXEL_SUN = { core: '#FFF3C4', rim: '#FFE39A' };
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

function paintPixelStars({ w, h, random, dot }) {
  // Stars thin out toward the horizon.
  for (let n = 0; n < (w * h) / 170; n++) {
    const x = Math.floor(random() * w);
    const y = Math.floor(random() ** 1.5 * h * 0.85);
    const kind = random();
    dot(x, y, PIXEL_STARS[kind < 0.6 ? 0 : kind < 0.88 ? 1 : kind < 0.96 ? 2 : 3]);
  }
  // Sparkles: a bright center with four dim arms.
  for (let n = 0; n < (w * h) / 5200; n++) {
    const x = Math.floor(random() * w);
    const y = Math.floor(random() * h * 0.6);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) dot(x + dx, y + dy, PIXEL_STARS[0]);
    dot(x, y, PIXEL_STARS[2]);
  }
}

function paintPixelClouds({ w, h, random: shared, dot }) {
  // Advance the shared sequence exactly as the stars do, so both themes get the same mountains.
  paintPixelStars({ w, h, random: shared, dot: () => {} });
  const random = createRandom(5);

  const disc = (cx, cy, radius, color) => {
    for (let y = -radius; y <= radius; y++) {
      for (let x = -radius; x <= radius; x++) {
        if (x * x + y * y <= radius * radius + 1) dot(cx + x, cy + y, color);
      }
    }
  };
  const sunX = Math.round(w * 0.95);
  const sunY = Math.round(h * 0.17);
  disc(sunX, sunY, 14, PIXEL_SUN.rim);
  disc(sunX, sunY, 11, PIXEL_SUN.core);

  // Clouds: overlapping puffs cut flat at the base, with a shaded underside. One per cell of
  // a loose grid, so they spread evenly instead of piling up.
  const columns = Math.max(2, Math.round(w / 80));
  for (let row = 0; row < 4; row++) {
    for (let column = 0; column < columns; column++) {
      const length = 18 + Math.floor(random() * 22);
      const left = Math.floor(((column + (row % 2) * 0.5 + random() * 0.5) / columns) * w - length / 2);
      const base = Math.floor(h * (0.1 + row * 0.17 + random() * 0.08));
      const puffs = Array.from({ length: 4 }, (_, i) => ({
        x: length * (0.18 + i * 0.21),
        r: (i === 0 || i === 3 ? 3 : 5) + random() * 3,
      }));
      const start = Math.ceil(Math.min(...puffs.map((p) => p.x - p.r)));
      const end = Math.floor(Math.max(...puffs.map((p) => p.x + p.r)));
      for (let x = start; x <= end; x++) {
        const top = Math.max(2, ...puffs.map((p) => Math.sqrt(Math.max(0, p.r ** 2 - (x - p.x) ** 2))));
        for (let y = 0; y < Math.round(top); y++) dot(left + x, base - y, y < 2 ? PIXEL_CLOUD.shade : PIXEL_CLOUD.light);
      }
    }
  }
}

function paintPixelArt(canvas, width, height, theme) {
  const { sky, ranges, details } = PIXEL_ART[theme];
  const random = createRandom(21);
  const w = Math.ceil(width / PIXEL);
  const h = Math.ceil(height / PIXEL);
  canvas.width = w;
  canvas.height = h;
  canvas.style.width = `${w * PIXEL}px`;
  canvas.style.height = `${h * PIXEL}px`;
  const ctx = canvas.getContext('2d');
  // There are tens of thousands of dots: written to one image, they take a tenth of the time of a fillRect each.
  const image = ctx.createImageData(w, h);
  /** @type {Record<string, number[]>} */
  const channels = {};
  const dot = (x, y, color) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    const [r, g, b] = (channels[color] ??= [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16)));
    const at = (y * w + x) * 4;
    image.data[at] = r;
    image.data[at + 1] = g;
    image.data[at + 2] = b;
    image.data[at + 3] = 255;
  };

  // Sky: a limited palette blended with ordered (Bayer) dithering.
  for (let y = 0; y < h; y++) {
    const level = (y / h) ** 1.3 * (sky.length - 1);
    const base = Math.floor(level);
    for (let x = 0; x < w; x++) {
      const threshold = (BAYER[(y % 4) * 4 + (x % 4)] + 0.5) / 16;
      dot(x, y, sky[Math.min(sky.length - 1, base + (level - base > threshold ? 1 : 0))]);
    }
  }

  details({ w, h, random, dot });
  ctx.putImageData(image, 0, 0);

  // Two mountain ranges drawn as stepped silhouettes.
  const range = (color, baseHeight, roughness) => {
    const phase = random() * 100;
    ctx.fillStyle = color;
    for (let x = 0; x < w; x += 2) {
      const ridge =
        Math.abs(Math.sin(x * 0.021 + phase)) * 0.6 +
        Math.abs(Math.sin(x * 0.053 + phase * 2)) * 0.28 +
        Math.abs(Math.sin(x * 0.17 + phase * 3)) * 0.12;
      const top = Math.round(h * (baseHeight + ridge * roughness));
      ctx.fillRect(x, h - top, 2, top);
    }
  };
  range(ranges[0], 0.1, 0.2);
  range(ranges[1], 0.03, 0.14);
}

/** @type {Record<string, (canvas: HTMLCanvasElement, width: number, height: number, theme: 'light' | 'dark') => void>} */
export const PAINTERS = { milkyway: paintMilkyWay, pixel: paintPixelArt };
