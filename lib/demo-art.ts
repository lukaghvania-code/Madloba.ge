/**
 * Deterministic SVG artwork used for demonstration content and as neutral
 * placeholder art. No external images are used anywhere in the app.
 */

const PALETTES = [
  { a: "#0E5A4C", b: "#2E8F76", soft: "#7BC4AE" },
  { a: "#B4761B", b: "#E7B45C", soft: "#F2D39B" },
  { a: "#9C4630", b: "#D07E58", soft: "#E7B49A" },
  { a: "#2C4A63", b: "#5D819A", soft: "#A9C4D6" },
  { a: "#56385F", b: "#8A6392", soft: "#C3A6C8" },
  { a: "#4F6136", b: "#8AA268", soft: "#C2D2A8" },
  { a: "#1F4A4A", b: "#4E8E8A", soft: "#9BC9C3" },
];

function hash(input: string) {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function rng(seed: number) {
  let s = seed || 1;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

const GLYPHS: Record<string, string> = {
  tech: `<rect x="-46" y="-62" width="92" height="124" rx="16"/><circle cx="0" cy="44" r="4"/>`,
  computer: `<rect x="-62" y="-44" width="124" height="80" rx="8"/><path d="M-74 48h148"/>`,
  sofa: `<path d="M-70 8v-30a16 16 0 0116-16h108a16 16 0 0116 16v30"/><rect x="-66" y="8" width="132" height="34" rx="10"/><path d="M-58 42v14M58 42v14"/>`,
  lamp: `<path d="M0 -60l34 56h-68z"/><path d="M0 -4v58M-20 54h40"/>`,
  furniture: `<path d="M-64 -50h128v56h-128z"/><path d="M-64 -22h128M-46 6v46M46 6v46"/>`,
  fashion: `<path d="M-42 -56l42 22 42-22 22 34-26 22v46h-76v-46l-26-22z"/>`,
  auto: `<path d="M-74 14l10-34 20-10h88l20 10 10 34z"/><rect x="-74" y="14" width="148" height="22" rx="8"/><circle cx="-44" cy="42" r="14"/><circle cx="44" cy="42" r="14"/>`,
  build: `<path d="M-58 -46h116v96h-116z"/><path d="M-58 -46l58 -26 58 26M-24 -8h48v58h-48z"/>`,
  briefcase: `<rect x="-60" y="-32" width="120" height="82" rx="10"/><path d="M-24 -32v-16h48v16M-60 4h120"/>`,
  food: `<path d="M-42 -54v56M-26 -54v56M-34 -2v56"/><path d="M26 -54c22 0 22 34 0 34s-22 56 0 56"/>`,
  relax: `<path d="M-70 -16v-22a10 10 0 0110-10h120a10 10 0 0110 10v22"/><rect x="-70" y="-16" width="140" height="38" rx="8"/><path d="M-58 -46h-16v84h16M58 -46h16v84h-16"/>`,
  compass: `<circle cx="0" cy="0" r="58"/><path d="M-18 18l14-40 40-14-14 40z"/>`,
  store: `<path d="M-62 -32l10-28h104l10 28"/><path d="M-62 -32h124v82h-124z"/><path d="M-18 50V14h36v36"/>`,
  palette: `<circle cx="0" cy="0" r="58"/><circle cx="-22" cy="-12" r="9"/><circle cx="10" cy="-26" r="9"/><circle cx="22" cy="16" r="9"/>`,
  bottle: `<path d="M-14 -62h28v22l14 22v64a10 10 0 01-10 10h-36a10 10 0 01-10-10v-64l14-22z"/><path d="M-18 -6h52"/>`,
};

export type ArtKind =
  | "tech"
  | "computer"
  | "sofa"
  | "lamp"
  | "furniture"
  | "fashion"
  | "auto"
  | "build"
  | "briefcase"
  | "food"
  | "relax"
  | "compass"
  | "store"
  | "palette"
  | "bottle";

function blobPath(r: () => number, radius: number) {
  const points = Array.from({ length: 6 }, () => radius * (0.72 + r() * 0.5));
  const step = (Math.PI * 2) / 6;
  let d = "";
  for (let i = 0; i < 6; i++) {
    const p1 = i * step - Math.PI / 2;
    const p2 = (i + 1) * step - Math.PI / 2;
    const midAngle = (p1 + p2) / 2;
    const c1x = Math.cos(p1) * points[i] * 1.18;
    const c1y = Math.sin(p1) * points[i] * 1.18;
    const c2x = Math.cos(p2) * points[(i + 1) % 6] * 1.18;
    const c2y = Math.sin(p2) * points[(i + 1) % 6] * 1.18;
    const ex = Math.cos(p2) * points[(i + 1) % 6];
    const ey = Math.sin(p2) * points[(i + 1) % 6];
    if (i === 0) d += `M ${Math.cos(p1) * points[0]} ${Math.sin(p1) * points[0]} `;
    void midAngle;
    d += `C ${c1x} ${c1y}, ${c2x} ${c2y}, ${ex} ${ey} `;
  }
  return `${d}Z`;
}

export function productArt(seed: string, kind: ArtKind, index = 0) {
  const h = hash(`${seed}:${index}`);
  const palette = PALETTES[h % PALETTES.length];
  const r = rng(h);
  const blob = blobPath(r, 150 + (h % 40));
  const rot = (h % 24) - 12;
  const glyph = GLYPHS[kind] ?? GLYPHS.store;
  const shiftX = index % 2 === 0 ? 0 : 26;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600" role="img">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#F7F5F0"/>
      <stop offset="1" stop-color="#ECEAE2"/>
    </linearGradient>
    <linearGradient id="obj" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${palette.b}"/>
      <stop offset="1" stop-color="${palette.a}"/>
    </linearGradient>
    <filter id="soft" x="-40%" y="-40%" width="180%" height="180%">
      <feGaussianBlur stdDeviation="26"/>
    </filter>
    <filter id="shadow" x="-40%" y="-40%" width="180%" height="180%">
      <feGaussianBlur stdDeviation="14"/>
    </filter>
  </defs>
  <rect width="800" height="600" fill="url(#bg)"/>
  <circle cx="${180 + (h % 60)}" cy="${120 + (h % 80)}" r="120" fill="${palette.soft}" opacity="0.35" filter="url(#soft)"/>
  <circle cx="${660 - (h % 70)}" cy="${470 - (h % 90)}" r="100" fill="${palette.soft}" opacity="0.28" filter="url(#soft)"/>
  <ellipse cx="${400 + shiftX}" cy="470" rx="190" ry="30" fill="#1B2422" opacity="0.10" filter="url(#shadow)"/>
  <g transform="translate(${400 + shiftX} 300) rotate(${rot})">
    <path d="${blob}" fill="url(#obj)" opacity="0.92"/>
    <circle cx="0" cy="0" r="118" fill="none" stroke="#FFFFFF" stroke-opacity="0.35" stroke-width="2"/>
    <g transform="translate(0 6)" fill="none" stroke="#FFFFFF" stroke-opacity="0.9" stroke-width="5"
       stroke-linecap="round" stroke-linejoin="round">${glyph}</g>
  </g>
</svg>`;
}

export function logoArt(name: string, seed: string) {
  const h = hash(seed || name);
  const palette = PALETTES[h % PALETTES.length];
  const parts = name.split(/\s+/).filter(Boolean);
  const initials = (parts.length > 1 ? parts[0][0] + parts[1][0] : name.slice(0, 2)).toUpperCase();
  return `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="${palette.b}"/><stop offset="1" stop-color="${palette.a}"/>
  </linearGradient></defs>
  <rect width="240" height="240" rx="56" fill="url(#g)"/>
  <circle cx="188" cy="52" r="70" fill="#FFFFFF" opacity="0.10"/>
  <text x="120" y="142" text-anchor="middle" font-family="Inter, Arial, sans-serif"
        font-size="86" font-weight="700" fill="#FFFFFF" opacity="0.94">${initials.replace(/[<>&]/g, "")}</text>
</svg>`;
}

export function coverArt(seed: string, accent = 0) {
  const h = hash(seed);
  const palette = PALETTES[(h + accent) % PALETTES.length];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="400" viewBox="0 0 1200 400">
  <defs>
    <linearGradient id="c" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${palette.a}"/>
      <stop offset="1" stop-color="${palette.b}"/>
    </linearGradient>
    <filter id="b"><feGaussianBlur stdDeviation="40"/></filter>
  </defs>
  <rect width="1200" height="400" fill="url(#c)"/>
  <circle cx="${200 + (h % 200)}" cy="90" r="180" fill="#FFFFFF" opacity="0.10" filter="url(#b)"/>
  <circle cx="${980 - (h % 160)}" cy="330" r="220" fill="#FFFFFF" opacity="0.08" filter="url(#b)"/>
  <path d="M0 300 Q 300 200 600 300 T 1200 260 V400 H0Z" fill="#000000" opacity="0.10"/>
  <g stroke="#FFFFFF" stroke-opacity="0.14" stroke-width="1.5" fill="none">
    <circle cx="1040" cy="120" r="60"/><circle cx="1040" cy="120" r="100"/>
  </g>
</svg>`;
}
