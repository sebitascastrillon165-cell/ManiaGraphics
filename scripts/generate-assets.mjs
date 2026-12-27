#!/usr/bin/env node
/**
 * Genera los recursos gráficos de Manía Graphics:
 *  - Ilustraciones de producto (SVG fuente + PNG 800x800 para catálogo y texturas 3D)
 *  - Marca (logo e icono .ico multirresolución)
 *  - Copias locales de fuentes, Three.js, OrbitControls y SweetAlert2
 * Uso: node scripts/generate-assets.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SRC_PRODUCTS = path.join(ROOT, 'assets-src', 'products');
const OUT_PRODUCTS = path.join(ROOT, 'public', 'assets', 'products');
const OUT_BRAND = path.join(ROOT, 'public', 'assets', 'brand');
const OUT_FONTS = path.join(ROOT, 'public', 'assets', 'fonts');
const BUILD_DIR = path.join(ROOT, 'build');

for (const dir of [SRC_PRODUCTS, OUT_PRODUCTS, OUT_BRAND, OUT_FONTS, BUILD_DIR]) fs.mkdirSync(dir, { recursive: true });

const FONT = "'Arial Black', 'Segoe UI', Arial, sans-serif";
const FONT_SOFT = "'Trebuchet MS', 'Segoe UI', Arial, sans-serif";
const FONT_SERIF = "Georgia, 'Times New Roman', serif";

const wrap = (defs, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800" viewBox="0 0 800 800"><defs>${defs}</defs>${body}</svg>`;

const rand = (seed) => {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const stars = (seed, count, area = [0, 0, 800, 800], color = '#ffffff') => {
  const r = rand(seed);
  let out = '';
  for (let i = 0; i < count; i++) {
    const x = area[0] + r() * area[2];
    const y = area[1] + r() * area[3];
    const s = 1 + r() * 3.2;
    const o = 0.25 + r() * 0.7;
    out += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${s.toFixed(2)}" fill="${color}" opacity="${o.toFixed(2)}"/>`;
  }
  return out;
};

const halftone = (id, color, size = 22, r = 5) =>
  `<pattern id="${id}" width="${size}" height="${size}" patternUnits="userSpaceOnUse"><circle cx="${r}" cy="${r}" r="${r * 0.55}" fill="${color}"/></pattern>`;

const art = {};

/* ---------------------------------- MUGS ---------------------------------- */
art['taza-magica-lunar'] = () => wrap(`
  <radialGradient id="bg" cx="50%" cy="35%" r="85%"><stop offset="0" stop-color="#3b2a86"/><stop offset="0.55" stop-color="#181244"/><stop offset="1" stop-color="#070617"/></radialGradient>
  <linearGradient id="moon" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff8dc"/><stop offset="1" stop-color="#ffcf70"/></linearGradient>
  <linearGradient id="planet" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#67e8f9"/><stop offset="1" stop-color="#7c3aed"/></linearGradient>
  <linearGradient id="txt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#c4b5fd"/></linearGradient>
`, `
  <rect width="800" height="800" fill="url(#bg)"/>
  ${stars(7, 130, [0, 0, 800, 520], '#e0e7ff')}
  <ellipse cx="400" cy="360" rx="330" ry="120" fill="none" stroke="#a78bfa" stroke-width="3" opacity="0.45" transform="rotate(-18 400 360)"/>
  <ellipse cx="400" cy="360" rx="270" ry="240" fill="none" stroke="#f0abfc" stroke-width="2" opacity="0.22" stroke-dasharray="4 14"/>
  <circle cx="400" cy="330" r="170" fill="#fde68a" opacity="0.10"/>
  <circle cx="400" cy="330" r="140" fill="url(#moon)"/>
  <circle cx="458" cy="290" r="128" fill="#1a1347"/>
  <circle cx="330" cy="390" r="16" fill="#f3d27a" opacity="0.55"/>
  <circle cx="310" cy="300" r="9" fill="#f3d27a" opacity="0.55"/>
  <circle cx="380" cy="432" r="11" fill="#f3d27a" opacity="0.45"/>
  <g transform="translate(600 160)">
    <circle r="44" fill="url(#planet)"/>
    <ellipse rx="76" ry="18" fill="none" stroke="#fef3c7" stroke-width="6" transform="rotate(-24)"/>
  </g>
  ${stars(21, 16, [60, 60, 680, 380], '#fef9c3')}
  <g transform="translate(104 150)">
    <path d="M0 0 L8 22 L30 30 L8 38 L0 60 L-8 38 L-30 30 L-8 22 Z" fill="#fef08a"/>
  </g>
  <path d="M0 610 Q400 560 800 615 L800 800 L0 800 Z" fill="#0b0824"/>
  <text x="400" y="672" text-anchor="middle" font-family="${FONT}" font-size="30" letter-spacing="14" fill="#c4b5fd">EDICIÓN MÁGICA</text>
  <text x="400" y="746" text-anchor="middle" font-family="${FONT}" font-size="92" font-weight="900" letter-spacing="6" fill="url(#txt)">LUNAR</text>
`);

art['mug-mania-personalizado'] = () => wrap(`
  <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff1d6"/><stop offset="0.55" stop-color="#ffd9e6"/><stop offset="1" stop-color="#d9d2ff"/></linearGradient>
  <linearGradient id="v" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7c3aed"/><stop offset="1" stop-color="#ec4899"/></linearGradient>
`, `
  <rect width="800" height="800" fill="url(#bg)"/>
  <circle cx="120" cy="140" r="95" fill="#7c3aed" opacity="0.9"/>
  <circle cx="690" cy="130" r="70" fill="#f59e0b" opacity="0.9"/>
  <circle cx="670" cy="650" r="120" fill="#14b8a6" opacity="0.85"/>
  <rect x="70" y="560" width="170" height="170" rx="46" fill="#ec4899" transform="rotate(-14 155 645)" opacity="0.85"/>
  <path d="M560 60 l40 20 l-10 44 l-40 -18 z" fill="#22c55e"/>
  <g transform="rotate(-4 400 400)">
    <rect x="120" y="150" width="560" height="500" rx="46" fill="#ffffff" opacity="0.96"/>
    <rect x="140" y="170" width="520" height="460" rx="34" fill="none" stroke="#7c3aed" stroke-width="5" stroke-dasharray="14 12"/>
  </g>
  <text x="400" y="298" text-anchor="middle" font-family="${FONT_SOFT}" font-size="42" font-weight="700" letter-spacing="10" fill="#3b2374">TU IDEA</text>
  <text x="400" y="436" text-anchor="middle" font-family="${FONT}" font-size="148" font-weight="900" fill="#ec4899" opacity="0.28" transform="translate(10 10)">MANÍA</text>
  <text x="400" y="436" text-anchor="middle" font-family="${FONT}" font-size="148" font-weight="900" fill="url(#v)">MANÍA</text>
  <rect x="268" y="476" width="264" height="62" rx="31" fill="#14102a"/>
  <text x="400" y="517" text-anchor="middle" font-family="${FONT_SOFT}" font-size="27" font-weight="700" letter-spacing="4" fill="#ffe066">100% A TU GUSTO</text>
  <text x="400" y="592" text-anchor="middle" font-family="${FONT_SOFT}" font-size="30" font-weight="700" letter-spacing="6" fill="#4c1d95">MUG PERSONALIZADO</text>
  ${stars(3, 9, [120, 190, 560, 420], '#7c3aed')}
`);

art['mug-corporativo-ejecutivo'] = () => wrap(`
  <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0b1220"/><stop offset="0.6" stop-color="#16213d"/><stop offset="1" stop-color="#0b1220"/></linearGradient>
  <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fde68a"/><stop offset="0.45" stop-color="#f59e0b"/><stop offset="1" stop-color="#b45309"/></linearGradient>
  <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0 L0 0 0 40" fill="none" stroke="#ffffff" stroke-opacity="0.05" stroke-width="1"/></pattern>
`, `
  <rect width="800" height="800" fill="url(#bg)"/>
  <rect width="800" height="800" fill="url(#grid)"/>
  <path d="M0 0 L800 800 M800 0 L0 800" stroke="#f59e0b" stroke-opacity="0.08" stroke-width="2"/>
  <rect x="34" y="34" width="732" height="732" rx="18" fill="none" stroke="url(#gold)" stroke-width="4" opacity="0.75"/>
  <rect x="52" y="52" width="696" height="696" rx="12" fill="none" stroke="url(#gold)" stroke-width="1.5" opacity="0.5"/>
  <circle cx="400" cy="322" r="150" fill="none" stroke="url(#gold)" stroke-width="6"/>
  <circle cx="400" cy="322" r="128" fill="#0e1730" stroke="#f59e0b" stroke-width="2"/>
  <text x="400" y="382" text-anchor="middle" font-family="${FONT}" font-size="150" font-weight="900" fill="url(#gold)">MG</text>
  <path d="M290 540 L510 540" stroke="url(#gold)" stroke-width="3"/>
  <text x="400" y="604" text-anchor="middle" font-family="${FONT_SOFT}" font-size="48" font-weight="700" letter-spacing="10" fill="#f8fafc">MANÍA GRAPHICS</text>
  <text x="400" y="660" text-anchor="middle" font-family="${FONT_SOFT}" font-size="26" letter-spacing="8" fill="#cbd5e1">EDICIÓN CORPORATIVA</text>
  <text x="400" y="716" text-anchor="middle" font-family="${FONT_SOFT}" font-size="20" letter-spacing="5" fill="#f59e0b">DETALLES QUE REPRESENTAN</text>
`);

art['mug-termico-acero'] = () => wrap(`
  <linearGradient id="steel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#111827"/><stop offset="0.45" stop-color="#4b5563"/><stop offset="0.7" stop-color="#9ca3af"/><stop offset="1" stop-color="#1f2937"/></linearGradient>
  <linearGradient id="metal" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6b7280"/><stop offset="0.3" stop-color="#f9fafb"/><stop offset="0.55" stop-color="#9ca3af"/><stop offset="0.8" stop-color="#e5e7eb"/><stop offset="1" stop-color="#4b5563"/></linearGradient>
`, `
  <rect width="800" height="800" fill="url(#steel)"/>
  <g stroke="#ffffff" stroke-opacity="0.06" stroke-width="2">
    ${Array.from({ length: 18 }, (_, i) => `<line x1="${-200 + i * 70}" y1="800" x2="${120 + i * 70}" y2="0"/>`).join('')}
  </g>
  <circle cx="400" cy="330" r="215" fill="none" stroke="url(#metal)" stroke-width="26"/>
  <circle cx="400" cy="330" r="190" fill="#0f172a"/>
  <g transform="translate(400 330)">
    <path d="M0 -112 L24 -34 L104 -34 L40 14 L64 92 L0 46 L-64 92 L-40 14 L-104 -34 L-24 -34 Z" fill="none" stroke="url(#metal)" stroke-width="12" stroke-linejoin="round"/>
  </g>
  <text x="400" y="612" text-anchor="middle" font-family="${FONT}" font-size="104" font-weight="900" letter-spacing="4" fill="#f9fafb">ACERO</text>
  <text x="400" y="670" text-anchor="middle" font-family="${FONT_SOFT}" font-size="34" font-weight="700" letter-spacing="12" fill="#fbbf24">TÉRMICO 6H</text>
  <text x="400" y="722" text-anchor="middle" font-family="${FONT_SOFT}" font-size="22" letter-spacing="6" fill="#cbd5e1">DOBLE PARED · 420 ML</text>
`);

/* --------------------------------- BUZOS ---------------------------------- */
art['buzo-oversize-mania'] = () => wrap(`
  <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#191627"/><stop offset="1" stop-color="#0b0a12"/></linearGradient>
  <linearGradient id="lime" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d9f99d"/><stop offset="1" stop-color="#84cc16"/></linearGradient>
`, `
  <rect width="800" height="800" fill="url(#bg)"/>
  <circle cx="120" cy="130" r="140" fill="#ec4899" opacity="0.85"/>
  <path d="M480 60 C650 10 800 120 760 280 C720 440 560 400 520 300 C480 200 420 90 480 60 Z" fill="url(#lime)"/>
  <path d="M40 560 C140 500 260 540 270 650 C280 760 150 800 60 740 C-10 690 -20 600 40 560 Z" fill="#7c3aed"/>
  <g transform="translate(400 380) rotate(-5)">
    <text x="6" y="6" text-anchor="middle" font-family="${FONT}" font-size="196" font-weight="900" fill="#ec4899">MANÍA</text>
    <text x="0" y="0" text-anchor="middle" font-family="${FONT}" font-size="196" font-weight="900" fill="#f8fafc">MANÍA</text>
  </g>
  <rect x="150" y="462" width="500" height="70" rx="10" fill="url(#lime)" transform="rotate(-5 400 497)"/>
  <text x="400" y="510" text-anchor="middle" font-family="${FONT}" font-size="44" letter-spacing="12" fill="#14102a" transform="rotate(-5 400 497)">OVERSIZE</text>
  <text x="400" y="616" text-anchor="middle" font-family="${FONT_SOFT}" font-size="31" font-weight="700" letter-spacing="10" fill="#d9f99d">STREETWEAR COLOMBIA</text>
  <text x="400" y="668" text-anchor="middle" font-family="${FONT_SOFT}" font-size="24" letter-spacing="5" fill="#a1a1aa">ALGODÓN PERCHADO · DISEÑO ORIGINAL</text>
  ${stars(11, 12, [40, 40, 720, 720], '#ffffff')}
`);

art['hoodie-frases-bordadas'] = () => wrap(`
  <radialGradient id="bg" cx="50%" cy="45%" r="75%"><stop offset="0" stop-color="#fbf3e6"/><stop offset="1" stop-color="#e9d8c0"/></radialGradient>
  <linearGradient id="rose" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#be5b6b"/><stop offset="1" stop-color="#8f3b52"/></linearGradient>
`, `
  <rect width="800" height="800" fill="url(#bg)"/>
  <rect x="36" y="36" width="728" height="728" rx="22" fill="none" stroke="#c99d86" stroke-width="3" stroke-dasharray="3 10"/>
  <g fill="none" stroke="url(#rose)" stroke-width="6" stroke-linecap="round">
    <path d="M110 220 C160 160 230 180 250 240 C270 300 210 330 160 310 C120 294 110 260 140 240 C170 220 200 240 190 268"/>
    <path d="M120 250 C90 220 70 230 70 200 C100 200 112 220 120 250 Z" fill="#be5b6b" fill-opacity="0.35"/>
    <path d="M160 190 C140 160 160 130 190 120 C190 150 180 175 160 190 Z" fill="#be5b6b" fill-opacity="0.35"/>
    <path d="M560 520 C620 470 690 500 700 560 C708 610 650 640 610 610 C580 588 590 550 620 546"/>
    <path d="M600 590 C620 630 600 660 570 672 C560 640 574 612 600 590 Z" fill="#be5b6b" fill-opacity="0.35"/>
  </g>
  <text x="400" y="352" text-anchor="middle" font-family="${FONT_SERIF}" font-size="66" font-style="italic" fill="#51312d">Crea sin</text>
  <text x="400" y="448" text-anchor="middle" font-family="${FONT_SERIF}" font-size="92" font-style="italic" font-weight="700" fill="url(#rose)">límites</text>
  <path d="M300 492 C360 512 440 512 500 492" fill="none" stroke="#be5b6b" stroke-width="5" stroke-linecap="round"/>
  <text x="400" y="556" text-anchor="middle" font-family="${FONT_SOFT}" font-size="24" letter-spacing="9" fill="#7c5a44">BORDADO A MANO</text>
  <g transform="translate(400 618)">
    <circle r="34" fill="none" stroke="#be5b6b" stroke-width="3"/>
    <text y="9" text-anchor="middle" font-family="${FONT_SERIF}" font-size="26" fill="#8f3b52">MG</text>
  </g>
  <text x="400" y="710" text-anchor="middle" font-family="${FONT_SOFT}" font-size="20" letter-spacing="10" fill="#a07b62">MANÍA GRAPHICS</text>
`);

art['buzo-deportivo-neon'] = () => wrap(`
  <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#060b24"/><stop offset="0.55" stop-color="#101a45"/><stop offset="1" stop-color="#1a0b32"/></linearGradient>
  <linearGradient id="neon" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#22d3ee"/><stop offset="0.5" stop-color="#a78bfa"/><stop offset="1" stop-color="#f0abfc"/></linearGradient>
  <linearGradient id="neon2" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#f472b6"/><stop offset="1" stop-color="#facc15"/></linearGradient>
`, `
  <rect width="800" height="800" fill="url(#bg)"/>
  <g opacity="0.85">
    <path d="M-40 620 L840 180" stroke="url(#neon)" stroke-width="46" opacity="0.9"/>
    <path d="M-40 720 L840 280" stroke="url(#neon2)" stroke-width="22" opacity="0.9"/>
    <path d="M-40 520 L840 80" stroke="url(#neon2)" stroke-width="14" opacity="0.7"/>
  </g>
  <g opacity="0.35" stroke="#22d3ee" stroke-width="4">
    <line x1="80" y1="110" x2="330" y2="110"/><line x1="40" y1="138" x2="250" y2="138"/><line x1="100" y1="166" x2="290" y2="166"/>
  </g>
  <g transform="skewX(-8) translate(120 0)">
    <text x="280" y="400" text-anchor="middle" font-family="${FONT}" font-size="168" font-weight="900" fill="url(#neon)">RITMO</text>
    <text x="280" y="520" text-anchor="middle" font-family="${FONT}" font-size="120" font-weight="900" fill="#f8fafc">NEÓN</text>
  </g>
  <g transform="translate(590 630)">
    <circle r="86" fill="#0b1230" stroke="url(#neon)" stroke-width="6"/>
    <path d="M-36 -36 L0 -58 L36 -36 L36 8 L0 30 L-36 8 Z" fill="none" stroke="#f0abfc" stroke-width="6"/>
    <text y="84" text-anchor="middle" font-family="${FONT_SOFT}" font-size="20" font-weight="700" letter-spacing="4" fill="#e0e7ff">UV PROTECT</text>
  </g>
  <text x="80" y="712" font-family="${FONT_SOFT}" font-size="26" font-weight="700" letter-spacing="8" fill="#a5f3fc">DEPORTIVO · REFLECTIVO</text>
  <text x="80" y="750" font-family="${FONT_SOFT}" font-size="20" letter-spacing="6" fill="#c4b5fd">MANÍA GRAPHICS</text>
`);

/* ------------------------------ FOTOGRAFÍAS ------------------------------- */
art['foto-polaroid-retro'] = () => wrap(`
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#24124d"/><stop offset="0.42" stop-color="#8b2f8f"/><stop offset="0.68" stop-color="#f0616d"/><stop offset="0.86" stop-color="#ffb25e"/><stop offset="1" stop-color="#ffe08a"/></linearGradient>
  <linearGradient id="sun" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset="0.5" stop-color="#ff9f43"/><stop offset="1" stop-color="#ff5e7e"/></linearGradient>
  <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b1c66"/><stop offset="1" stop-color="#120a2e"/></linearGradient>
  <clipPath id="photo"><rect x="40" y="40" width="720" height="720" rx="12"/></clipPath>
`, `
  <rect width="800" height="800" fill="#f6efe2"/>
  <g clip-path="url(#photo)">
    <rect x="40" y="40" width="720" height="440" fill="url(#sky)"/>
    ${stars(41, 60, [40, 40, 720, 200], '#fdf2f8')}
    <circle cx="400" cy="408" r="152" fill="url(#sun)"/>
    <g fill="#3b1c66" opacity="0.92">
      <rect x="248" y="392" width="304" height="10"/><rect x="248" y="416" width="304" height="14"/>
      <rect x="248" y="442" width="304" height="18"/><rect x="248" y="472" width="304" height="22"/>
    </g>
    <rect x="40" y="480" width="720" height="280" fill="url(#sea)"/>
    <g stroke="#ffb25e" stroke-width="6" stroke-linecap="round" opacity="0.7">
      <line x1="320" y1="508" x2="480" y2="508"/><line x1="340" y1="536" x2="460" y2="536"/>
      <line x1="300" y1="568" x2="500" y2="568"/><line x1="350" y1="604" x2="450" y2="604"/>
      <line x1="380" y1="646" x2="420" y2="646"/>
    </g>
    <g fill="#170b2e">
      <path d="M150 700 C158 620 156 560 140 500 L160 500 C182 560 186 640 178 700 Z"/>
      <g transform="translate(150 498)">
        ${[-70, -40, -10, 22].map((a) => `<ellipse rx="88" ry="17" fill="#170b2e" transform="rotate(${a}) translate(62 0)"/>`).join('')}
      </g>
      <path d="M640 700 C634 640 638 590 654 540 L672 546 C660 596 660 646 666 700 Z"/>
      <g transform="translate(656 536)">
        ${[-62, -28, 6].map((a) => `<ellipse rx="70" ry="13" fill="#170b2e" transform="rotate(${a}) translate(48 0)"/>`).join('')}
      </g>
    </g>
    <g fill="#150a2a">
      <path d="M40 760 C160 720 250 740 360 760 Z"/>
      <path d="M470 760 C580 716 690 726 760 760 Z"/>
    </g>
    <path d="M70 230 L90 276 L136 280 L100 310 L112 356 L70 330 L28 356 L40 310 L4 280 L50 276 Z" fill="#fff7d6" opacity="0.9" transform="scale(0.62) translate(920 60)"/>
  </g>
  <rect x="40" y="40" width="720" height="720" rx="12" fill="none" stroke="#ffffff" stroke-opacity="0.35" stroke-width="2"/>
  <g transform="translate(70 712) rotate(-3)">
    <rect x="0" y="0" width="250" height="62" rx="8" fill="#fff7e6"/>
    <text x="125" y="41" text-anchor="middle" font-family="${FONT_SOFT}" font-size="27" font-weight="700" fill="#5b2a67">VERANO '26 · SIN FILTRO</text>
  </g>
`);

art['fotografia-canvas-30x40'] = () => wrap(`
  <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#050b23"/><stop offset="0.45" stop-color="#0b2447"/><stop offset="0.62" stop-color="#123b5e"/><stop offset="1" stop-color="#06101f"/></linearGradient>
  <linearGradient id="aur1" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#22d3ee" stop-opacity="0"/><stop offset="0.35" stop-color="#2dd4bf" stop-opacity="0.9"/><stop offset="0.7" stop-color="#a3e635" stop-opacity="0.8"/><stop offset="1" stop-color="#f0abfc" stop-opacity="0"/></linearGradient>
  <linearGradient id="aur2" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#818cf8" stop-opacity="0"/><stop offset="0.5" stop-color="#e879f9" stop-opacity="0.75"/><stop offset="1" stop-color="#22d3ee" stop-opacity="0"/></linearGradient>
  <linearGradient id="m1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1e293b"/><stop offset="1" stop-color="#0f172a"/></linearGradient>
  <linearGradient id="m2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0f2a3c"/><stop offset="1" stop-color="#07131f"/></linearGradient>
  <linearGradient id="lake" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b2c46"/><stop offset="1" stop-color="#040a17"/></linearGradient>
  <clipPath id="c"><rect width="800" height="800"/></clipPath>
`, `
  <g clip-path="url(#c)">
    <rect width="800" height="800" fill="url(#bg)"/>
    ${stars(77, 150, [0, 0, 800, 420], '#e0f2fe')}
    <path d="M-60 250 C150 130 300 330 480 230 C620 150 740 230 860 170 L860 340 C700 390 560 310 420 370 C260 440 120 330 -60 400 Z" fill="url(#aur1)" opacity="0.75"/>
    <path d="M-40 330 C180 240 340 410 520 310 C660 230 760 310 840 280 L840 400 C700 440 560 380 430 430 C270 490 120 420 -40 470 Z" fill="url(#aur2)" opacity="0.65"/>
    <path d="M-60 190 C120 90 260 210 420 160 C560 110 700 160 860 100" fill="none" stroke="#99f6e4" stroke-width="3" opacity="0.5"/>
    <circle cx="610" cy="112" r="46" fill="#fef9c3" opacity="0.92"/>
    <circle cx="610" cy="112" r="78" fill="#fef9c3" opacity="0.12"/>
    <path d="M0 500 L130 390 L235 470 L360 330 L480 480 L590 400 L700 480 L800 420 L800 600 L0 600 Z" fill="url(#m1)"/>
    <path d="M360 330 L392 372 L374 366 L352 386 L334 360 L318 356 Z" fill="#e2e8f0" opacity="0.85"/>
    <path d="M130 390 L150 416 L134 410 L118 424 L104 404 Z" fill="#cbd5e1" opacity="0.7"/>
    <path d="M0 560 L140 480 L270 540 L420 470 L560 550 L690 490 L800 540 L800 640 L0 640 Z" fill="url(#m2)"/>
    <rect x="0" y="610" width="800" height="190" fill="url(#lake)"/>
    <g opacity="0.4">
      <path d="M0 640 C150 620 260 660 420 640 C560 622 680 660 800 640 L800 670 L0 670 Z" fill="#22d3ee" opacity="0.25"/>
      <path d="M0 700 C170 676 300 720 470 700 C610 684 720 714 800 700 L800 730 L0 730 Z" fill="#a3e635" opacity="0.16"/>
      <ellipse cx="610" cy="690" rx="52" ry="48" fill="#fef9c3" opacity="0.22"/>
    </g>
    <g fill="#020617">
      ${[[70, 660, 46], [130, 670, 34], [690, 668, 42], [740, 676, 30], [190, 680, 26]].map(([x, y, h]) => `<path d="M${x} ${y} L${x - h * 0.38} ${y + h} L${x + h * 0.38} ${y + h} Z"/><path d="M${x} ${y + h * 0.38} L${x - h * 0.48} ${y + h * 1.1} L${x + h * 0.48} ${y + h * 1.1} Z"/>`).join('')}
    </g>
  </g>
  <text x="44" y="58" font-family="${FONT_SOFT}" font-size="20" font-weight="700" letter-spacing="7" fill="#e0f2fe" opacity="0.9">AURORA BOREAL · MANÍA GRAPHICS</text>
`);

art['retrato-ilustrado-pop'] = () => wrap(`
  <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffd23f"/><stop offset="0.55" stop-color="#ff8a5b"/><stop offset="1" stop-color="#ff4f8b"/></linearGradient>
  <pattern id="dots" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="6" cy="6" r="4" fill="#14102a" opacity="0.85"/></pattern>
  <linearGradient id="hair" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2b1a5e"/><stop offset="1" stop-color="#0d0820"/></linearGradient>
  <linearGradient id="skin" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffd9bd"/><stop offset="1" stop-color="#f39b7c"/></linearGradient>
`, `
  <rect width="800" height="800" fill="url(#bg)"/>
  <rect x="0" y="0" width="300" height="260" fill="url(#dots)"/>
  <rect x="560" y="560" width="240" height="240" fill="url(#dots)"/>
  <circle cx="640" cy="190" r="110" fill="#14b8a6"/>
  <circle cx="120" cy="640" r="120" fill="#7c3aed"/>
  <rect x="90" y="80" width="220" height="58" rx="8" fill="#14102a" transform="rotate(-8 200 109)"/>
  <text x="200" y="122" text-anchor="middle" font-family="${FONT}" font-size="36" fill="#ffd23f" transform="rotate(-8 200 109)">POP ART</text>
  <g transform="translate(400 420)">
    <path d="M-150 -40 C-190 -260 -70 -320 20 -316 C150 -318 228 -220 196 -30 C250 20 240 140 200 250 C140 330 -140 330 -206 240 C-238 130 -210 30 -150 -40 Z" fill="url(#hair)"/>
    <path d="M-110 250 C-150 340 150 340 110 250 Z" fill="#ff4f8b"/>
    <path d="M-112 -150 C-100 -230 100 -230 112 -150 L128 30 C120 150 70 218 0 232 C-70 218 -120 150 -128 30 Z" fill="url(#skin)"/>
    <path d="M-128 -120 C-110 -220 -40 -252 0 -240 C60 -252 112 -218 128 -120 C70 -160 -70 -160 -128 -120 Z" fill="url(#hair)"/>
    <circle cx="-100" cy="70" r="26" fill="#f59e0b"/>
    <circle cx="100" cy="70" r="26" fill="#f59e0b"/>
    <g>
      <rect x="-108" y="-42" width="96" height="62" rx="16" fill="#14102a" transform="rotate(-6 -60 -11)"/>
      <rect x="12" y="-42" width="96" height="62" rx="16" fill="#14102a" transform="rotate(6 60 -11)"/>
      <rect x="-16" y="-22" width="32" height="10" rx="5" fill="#14102a"/>
      <path d="M-92 -14 L-54 -26 M54 -26 L92 -14" stroke="#ffffff" stroke-width="5" opacity="0.45" stroke-linecap="round"/>
    </g>
    <path d="M-4 58 C-12 98 -18 112 4 116 C14 118 22 114 26 108" fill="none" stroke="#c2705b" stroke-width="6" stroke-linecap="round"/>
    <path d="M-40 162 C-16 150 16 150 40 162 C28 190 -28 190 -40 162 Z" fill="#e11d48"/>
    <path d="M-26 184 C-10 196 10 196 26 184 C16 204 -16 204 -26 184 Z" fill="#9f1239"/>
    <circle cx="-128" cy="132" r="12" fill="#fde68a"/>
    <circle cx="128" cy="132" r="12" fill="#fde68a"/>
    <path d="M-140 300 L-90 360 L-130 360 M140 300 L90 360 L130 360" fill="none" stroke="#ffd23f" stroke-width="8" stroke-linecap="round"/>
  </g>
  <text x="400" y="748" text-anchor="middle" font-family="${FONT}" font-size="42" letter-spacing="10" fill="#14102a">RETRATO ILUSTRADO</text>
`);

/* ------------------------------ CALCOMANÍAS ------------------------------- */
art['sticker-pack-mania'] = () => wrap(`
  <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6d28d9"/><stop offset="0.55" stop-color="#c026d3"/><stop offset="1" stop-color="#f43f5e"/></linearGradient>
  <linearGradient id="holo" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#22d3ee"/><stop offset="0.35" stop-color="#f0abfc"/><stop offset="0.65" stop-color="#fde68a"/><stop offset="1" stop-color="#818cf8"/></linearGradient>
  <filter id="sh" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="10" stdDeviation="10" flood-color="#1e0a45" flood-opacity="0.45"/></filter>
  <pattern id="pdot" width="26" height="26" patternUnits="userSpaceOnUse"><circle cx="6" cy="6" r="3" fill="#ffffff" opacity="0.14"/></pattern>
`, `
  <rect width="800" height="800" fill="url(#bg)"/>
  <rect width="800" height="800" fill="url(#pdot)"/>
  <text x="400" y="86" text-anchor="middle" font-family="${FONT}" font-size="42" letter-spacing="16" fill="#ffffff">STICKER PACK</text>
  <g filter="url(#sh)">
    <g transform="translate(212 236) rotate(-8)">
      <circle r="118" fill="#ffffff"/>
      <circle r="94" fill="#ffd23f"/>
      <circle cx="-34" cy="-22" r="14" fill="#14102a"/><circle cx="34" cy="-22" r="14" fill="#14102a"/>
      <path d="M-46 24 C-20 62 20 62 46 24" fill="none" stroke="#14102a" stroke-width="13" stroke-linecap="round"/>
    </g>
    <g transform="translate(590 228) rotate(9)">
      <path d="M20 -130 L-70 -8 L-8 -8 L-34 122 L74 -24 L10 -24 Z" fill="#ffffff" stroke="#ffffff" stroke-width="26" stroke-linejoin="round"/>
      <path d="M20 -130 L-70 -8 L-8 -8 L-34 122 L74 -24 L10 -24 Z" fill="#22d3ee"/>
    </g>
    <g transform="translate(406 430) rotate(4)">
      <path d="M0 96 C-130 10 -112 -92 -44 -92 C-18 -92 0 -72 0 -52 C0 -72 18 -92 44 -92 C112 -92 130 10 0 96 Z" fill="#ffffff"/>
      <path d="M0 76 C-108 4 -94 -72 -40 -72 C-16 -72 0 -56 0 -38 C0 -56 16 -72 40 -72 C94 -72 108 4 0 76 Z" fill="#ec4899"/>
      <path d="M-46 -34 C-34 -50 -18 -50 -8 -34" fill="none" stroke="#ffffff" stroke-width="9" stroke-linecap="round"/>
    </g>
    <g transform="translate(180 580) rotate(-12)">
      <rect x="-148" y="-62" width="296" height="124" rx="54" fill="#ffffff"/>
      <rect x="-132" y="-46" width="264" height="92" rx="42" fill="#14102a"/>
      <text x="0" y="16" text-anchor="middle" font-family="${FONT}" font-size="48" fill="#d9f99d">MANÍA</text>
      <path d="M-96 62 L-122 96 L-58 62 Z" fill="#ffffff"/>
    </g>
    <g transform="translate(612 594) rotate(10)">
      <path d="M0 -108 L26 -34 L104 -34 L42 12 L66 88 L0 44 L-66 88 L-42 12 L-104 -34 L-26 -34 Z" fill="#ffffff" stroke="#ffffff" stroke-width="24" stroke-linejoin="round"/>
      <path d="M0 -108 L26 -34 L104 -34 L42 12 L66 88 L0 44 L-66 88 L-42 12 L-104 -34 L-26 -34 Z" fill="url(#holo)"/>
    </g>
    <g transform="translate(398 674) rotate(-3)">
      <ellipse rx="128" ry="56" fill="#ffffff"/>
      <ellipse rx="112" ry="42" fill="#14b8a6"/>
      <text x="0" y="12" text-anchor="middle" font-family="${FONT_SOFT}" font-size="27" font-weight="700" letter-spacing="4" fill="#ffffff">6 DISEÑOS</text>
    </g>
  </g>
  <text x="400" y="772" text-anchor="middle" font-family="${FONT_SOFT}" font-size="22" letter-spacing="8" fill="#fdf4ff">VINILO LAMINADO · RESISTENTE AL AGUA</text>
`);

art['calcomania-holografica'] = () => wrap(`
  <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0f172a"/><stop offset="0.5" stop-color="#1e1b4b"/><stop offset="1" stop-color="#172554"/></linearGradient>
  <linearGradient id="holo" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#67e8f9"/><stop offset="0.22" stop-color="#e879f9"/><stop offset="0.45" stop-color="#fde68a"/><stop offset="0.68" stop-color="#86efac"/><stop offset="0.86" stop-color="#a5b4fc"/><stop offset="1" stop-color="#f0abfc"/></linearGradient>
  <linearGradient id="shine" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity="0"/><stop offset="0.45" stop-color="#ffffff" stop-opacity="0.85"/><stop offset="0.55" stop-color="#ffffff" stop-opacity="0.85"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></linearGradient>
  <clipPath id="star"><path d="M400 112 L477 302 L680 318 L523 446 L573 650 L400 536 L227 650 L277 446 L120 318 L323 302 Z"/></clipPath>
`, `
  <rect width="800" height="800" fill="url(#bg)"/>
  <circle cx="400" cy="390" r="310" fill="url(#holo)" opacity="0.16"/>
  <circle cx="400" cy="390" r="250" fill="none" stroke="url(#holo)" stroke-width="3" opacity="0.6"/>
  <circle cx="400" cy="390" r="210" fill="none" stroke="url(#holo)" stroke-width="2" stroke-dasharray="3 12" opacity="0.8"/>
  ${stars(51, 70, [40, 40, 720, 720], '#e0e7ff')}
  <g transform="translate(0 18)">
    <path d="M400 112 L477 302 L680 318 L523 446 L573 650 L400 536 L227 650 L277 446 L120 318 L323 302 Z" fill="url(#holo)" stroke="#ffffff" stroke-width="22" stroke-linejoin="round"/>
    <g clip-path="url(#star)">
      <rect x="60" y="60" width="680" height="680" fill="url(#shine)" transform="rotate(25 400 400)"/>
      <path d="M160 620 L640 140" stroke="#ffffff" stroke-width="26" opacity="0.35"/>
      <path d="M260 660 L700 220" stroke="#ffffff" stroke-width="10" opacity="0.3"/>
    </g>
  </g>
  <g fill="#ffffff">
    <path d="M116 150 L126 178 L154 188 L126 198 L116 226 L106 198 L78 188 L106 178 Z" opacity="0.9"/>
    <path d="M676 560 L684 582 L706 590 L684 598 L676 620 L668 598 L646 590 L668 582 Z" opacity="0.85"/>
    <path d="M650 130 L656 146 L672 152 L656 158 L650 174 L644 158 L628 152 L644 146 Z" opacity="0.8"/>
  </g>
  <text x="400" y="716" text-anchor="middle" font-family="${FONT}" font-size="108" font-weight="900" letter-spacing="14" fill="url(#holo)">HOLO</text>
  <text x="400" y="764" text-anchor="middle" font-family="${FONT_SOFT}" font-size="22" letter-spacing="10" fill="#c7d2fe">CAMBIA DE COLOR CON LA LUZ</text>
`);

art['vinilo-troquelado'] = () => wrap(`
  <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe066"/><stop offset="1" stop-color="#ff9f1c"/></linearGradient>
  <linearGradient id="fur" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fb923c"/><stop offset="1" stop-color="#ea580c"/></linearGradient>
  <pattern id="stripes" width="40" height="40" patternUnits="userSpaceOnUse"><rect width="40" height="20" fill="#ffffff"/></pattern>
`, `
  <rect width="800" height="800" fill="url(#bg)"/>
  <rect x="0" y="0" width="800" height="70" fill="url(#stripes)" opacity="0.55"/>
  <rect x="0" y="730" width="800" height="70" fill="url(#stripes)" opacity="0.55"/>
  <circle cx="400" cy="392" r="286" fill="#fff7e6" stroke="#14102a" stroke-width="14"/>
  <circle cx="400" cy="392" r="264" fill="#fff7e6" stroke="#14102a" stroke-width="3" stroke-dasharray="4 10"/>
  <g transform="translate(400 390)">
    <path d="M-200 -70 L-150 -175 L-80 -135 L0 -190 L80 -135 L150 -175 L200 -70 L230 20 L160 150 L60 90 L0 180 L-60 90 L-160 150 L-230 20 Z" fill="url(#fur)" stroke="#14102a" stroke-width="12" stroke-linejoin="round"/>
    <path d="M-150 -175 L-110 -95 L-80 -135 Z M150 -175 L110 -95 L80 -135 Z" fill="#fde68a"/>
    <path d="M-200 -70 L-130 -30 L-165 5 Z M200 -70 L130 -30 L165 5 Z" fill="#14102a"/>
    <path d="M-90 -150 L-60 -90 L-110 -95 Z M90 -150 L60 -90 L110 -95 Z M-70 -40 L-40 -60 L-10 -40 Z M70 -40 L40 -60 L10 -40 Z" fill="#14102a" opacity="0.85"/>
    <ellipse cx="0" cy="40" rx="82" ry="54" fill="#fff7e6"/>
    <path d="M0 -8 L-28 24 L28 24 Z" fill="#14102a"/>
    <path d="M0 -8 L0 24" stroke="#14102a" stroke-width="9"/>
    <path d="M0 24 C-10 50 -30 54 -48 44 M0 24 C10 50 30 54 48 44" fill="none" stroke="#14102a" stroke-width="9" stroke-linecap="round"/>
    <g stroke="#14102a" stroke-width="5" stroke-linecap="round">
      <line x1="-150" y1="50" x2="-210" y2="38"/><line x1="-154" y1="72" x2="-216" y2="76"/>
      <line x1="150" y1="50" x2="210" y2="38"/><line x1="154" y1="72" x2="216" y2="76"/>
    </g>
  </g>
  <rect x="150" y="688" width="500" height="74" rx="16" fill="#14102a"/>
  <text x="400" y="740" text-anchor="middle" font-family="${FONT}" font-size="46" letter-spacing="8" fill="#ffe066">MANÍA · VINILO</text>
  <text x="400" y="52" text-anchor="middle" font-family="${FONT}" font-size="30" letter-spacing="10" fill="#14102a">TROQUELADO A MEDIDA</text>
`);

/* ---------------------------------- MOTOS --------------------------------- */
art['kit-grafico-deportivo-r'] = () => wrap(`
  <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e11d2e"/><stop offset="0.55" stop-color="#a80f1f"/><stop offset="1" stop-color="#160a0d"/></linearGradient>
  <linearGradient id="silver" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="0.45" stop-color="#cbd5e1"/><stop offset="1" stop-color="#64748b"/></linearGradient>
`, `
  <rect width="800" height="800" fill="url(#bg)"/>
  <g opacity="0.16" fill="#ffffff">
    ${Array.from({ length: 16 }, (_, i) => `<rect x="${i * 100 - 100}" y="0" width="50" height="50"/><rect x="${i * 100 - 155}" y="50" width="50" height="50"/>`).join('')}
  </g>
  <path d="M0 620 L800 300 L800 800 L0 800 Z" fill="#0f0a0d" opacity="0.92"/>
  <g stroke="#ffffff" stroke-opacity="0.22" stroke-width="8" stroke-linecap="round">
    <line x1="40" y1="150" x2="330" y2="78"/><line x1="20" y1="200" x2="250" y2="144"/><line x1="40" y1="250" x2="180" y2="216"/>
  </g>
  <g transform="translate(470 340) rotate(-8)">
    <text x="14" y="16" text-anchor="middle" font-family="${FONT}" font-size="420" font-weight="900" fill="#000000" opacity="0.5">R</text>
    <text x="0" y="0" text-anchor="middle" font-family="${FONT}" font-size="420" font-weight="900" fill="#ffffff">R</text>
    <path d="M-160 -50 L-260 -120 M-150 30 L-250 10 M-150 110 L-240 150" stroke="#ffffff" stroke-width="18" stroke-linecap="round" opacity="0.9"/>
  </g>
  <g transform="translate(0 0)">
    <path d="M76 598 L330 598 L300 650 L46 650 Z" fill="#facc15"/>
    <text x="188" y="634" text-anchor="middle" font-family="${FONT}" font-size="32" letter-spacing="5" fill="#14102a">RACING KIT</text>
  </g>
  <text x="76" y="726" font-family="${FONT}" font-size="76" font-weight="900" letter-spacing="4" fill="#ffffff">VELOCIDAD</text>
  <text x="76" y="766" font-family="${FONT_SOFT}" font-size="24" letter-spacing="8" fill="#fca5a5">TANQUE · CARENADO · COLÍN · MG</text>
  <g transform="translate(700 110)">
    <circle r="58" fill="none" stroke="#ffffff" stroke-width="5" opacity="0.8"/>
    <text y="14" text-anchor="middle" font-family="${FONT}" font-size="44" fill="#ffffff">27</text>
  </g>
`);

art['calcomania-tanque-racing'] = () => wrap(`
  <radialGradient id="bg" cx="50%" cy="60%" r="80%"><stop offset="0" stop-color="#3b1b12"/><stop offset="0.55" stop-color="#1c0d0b"/><stop offset="1" stop-color="#080404"/></radialGradient>
  <linearGradient id="flame" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#dc2626"/><stop offset="0.45" stop-color="#f97316"/><stop offset="0.8" stop-color="#facc15"/><stop offset="1" stop-color="#fef9c3"/></linearGradient>
  <linearGradient id="chrome" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="0.45" stop-color="#f97316"/><stop offset="0.55" stop-color="#fb923c"/><stop offset="1" stop-color="#b45309"/></linearGradient>
`, `
  <rect width="800" height="800" fill="url(#bg)"/>
  <g opacity="0.25" fill="#f97316">
    ${Array.from({ length: 60 }, (_, i) => `<circle cx="${40 + (i % 10) * 80}" cy="${40 + Math.floor(i / 10) * 80}" r="4"/>`).join('')}
  </g>
  <g transform="translate(0 60)">
    <path d="M-20 560 C60 420 150 470 170 330 C220 430 300 380 320 240 C380 360 430 300 460 150 C500 300 560 280 590 170 C620 320 700 330 760 230 C780 420 860 450 820 560 C700 620 100 640 -20 560 Z" fill="url(#flame)" opacity="0.95"/>
    <path d="M20 560 C100 470 200 500 230 400 C290 470 360 430 390 320 C440 410 500 370 530 280 C570 380 640 390 680 330 C720 450 780 480 800 560 Z" fill="#fde68a" opacity="0.7"/>
  </g>
  <g transform="skewX(-8)">
    <text x="400" y="440" text-anchor="middle" font-family="${FONT}" font-size="106" font-weight="900" fill="#1c0d0b" opacity="0.8" transform="translate(8 10)">VELOCIDAD</text>
    <text x="400" y="440" text-anchor="middle" font-family="${FONT}" font-size="106" font-weight="900" fill="url(#chrome)" stroke="#1c0d0b" stroke-width="6">VELOCIDAD</text>
  </g>
  <rect x="0" y="660" width="800" height="140" fill="#0b0606"/>
  <rect x="0" y="660" width="800" height="16" fill="#facc15"/>
  <rect x="0" y="784" width="800" height="16" fill="#facc15"/>
  <text x="60" y="746" font-family="${FONT}" font-size="52" letter-spacing="6" fill="#ffffff">TANQUE RACING</text>
  <text x="740" y="744" text-anchor="end" font-family="${FONT_SOFT}" font-size="24" font-weight="700" letter-spacing="6" fill="#f97316">VINILO UV · MG</text>
  <g fill="#facc15">
    <path d="M92 176 L104 208 L136 220 L104 232 L92 264 L80 232 L48 220 L80 208 Z"/>
    <path d="M690 140 L700 166 L726 176 L700 186 L690 212 L680 186 L654 176 L680 166 Z" opacity="0.8"/>
  </g>
`);

art['striping-neon-moto'] = () => wrap(`
  <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#090c18"/><stop offset="0.5" stop-color="#151c33"/><stop offset="1" stop-color="#070912"/></linearGradient>
  <pattern id="carbon" width="24" height="24" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="24" height="12" fill="#ffffff" opacity="0.04"/><rect y="12" width="24" height="12" fill="#000000" opacity="0.25"/></pattern>
  <linearGradient id="neonA" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#22d3ee"/><stop offset="1" stop-color="#818cf8"/></linearGradient>
  <linearGradient id="neonB" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#f472b6"/><stop offset="1" stop-color="#fb923c"/></linearGradient>
  <filter id="glow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="16"/></filter>
`, `
  <rect width="800" height="800" fill="url(#bg)"/>
  <rect width="800" height="800" fill="url(#carbon)"/>
  <g fill="none" stroke-linecap="round" stroke-linejoin="round">
    <g filter="url(#glow)" opacity="0.9">
      <path d="M-40 520 L180 440 L200 500 L420 340 L440 400 L660 210 L700 270 L840 150" stroke="#22d3ee" stroke-width="30"/>
      <path d="M-40 660 L180 580 L200 640 L420 480 L440 540 L660 350 L700 410 L840 290" stroke="#f472b6" stroke-width="26"/>
    </g>
    <path d="M-40 520 L180 440 L200 500 L420 340 L440 400 L660 210 L700 270 L840 150" stroke="url(#neonA)" stroke-width="22"/>
    <path d="M-40 660 L180 580 L200 640 L420 480 L440 540 L660 350 L700 410 L840 290" stroke="url(#neonB)" stroke-width="18"/>
    <path d="M-40 720 L180 640 L200 700 L420 540 L440 600 L660 410 L700 470 L840 350" stroke="#fde68a" stroke-width="8" opacity="0.9"/>
  </g>
  <g opacity="0.3" stroke="#e0e7ff" stroke-width="3">
    <line x1="90" y1="120" x2="360" y2="60"/><line x1="60" y1="160" x2="260" y2="116"/><line x1="500" y1="690" x2="730" y2="640"/>
  </g>
  <g transform="skewX(-10) translate(90 0)">
    <text x="300" y="252" text-anchor="middle" font-family="${FONT}" font-size="150" font-weight="900" fill="#e0f2fe">NEÓN</text>
    <text x="300" y="252" text-anchor="middle" font-family="${FONT}" font-size="150" font-weight="900" fill="none" stroke="#22d3ee" stroke-width="4">NEÓN</text>
  </g>
  <rect x="70" y="716" width="420" height="52" rx="10" fill="#22d3ee"/>
  <text x="280" y="752" text-anchor="middle" font-family="${FONT}" font-size="30" letter-spacing="6" fill="#06121c">STRIPING MOTO</text>
  <text x="740" y="750" text-anchor="end" font-family="${FONT_SOFT}" font-size="22" font-weight="700" letter-spacing="5" fill="#fbcfe8">REFLECTIVO · 12 PIEZAS</text>
`);

/* --------------------------------- CUADROS -------------------------------- */
art['cuadro-acrilico-aurora'] = () => wrap(`
  <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b0620"/><stop offset="0.5" stop-color="#1c0b3f"/><stop offset="1" stop-color="#06121f"/></linearGradient>
  <linearGradient id="w1" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#22d3ee" stop-opacity="0"/><stop offset="0.3" stop-color="#2dd4bf"/><stop offset="0.65" stop-color="#a3e635"/><stop offset="1" stop-color="#f0abfc" stop-opacity="0"/></linearGradient>
  <linearGradient id="w2" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#818cf8" stop-opacity="0"/><stop offset="0.5" stop-color="#e879f9"/><stop offset="1" stop-color="#38bdf8" stop-opacity="0"/></linearGradient>
  <linearGradient id="w3" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#f472b6" stop-opacity="0"/><stop offset="0.5" stop-color="#fbbf24"/><stop offset="1" stop-color="#34d399" stop-opacity="0"/></linearGradient>
  <filter id="soft"><feGaussianBlur stdDeviation="22"/></filter>
`, `
  <rect width="800" height="800" fill="url(#bg)"/>
  ${stars(91, 140, [0, 0, 800, 560], '#e0e7ff')}
  <g fill="none" stroke-linecap="round" filter="url(#soft)" opacity="0.65">
    <path d="M-40 300 C160 140 280 440 470 270 C610 150 730 280 840 190" stroke="url(#w1)" stroke-width="110"/>
    <path d="M-40 460 C180 330 320 560 520 400 C660 300 750 380 840 320" stroke="url(#w2)" stroke-width="90"/>
    <path d="M-40 600 C160 500 380 660 560 520 C690 430 760 500 840 450" stroke="url(#w3)" stroke-width="70"/>
  </g>
  <g fill="none" stroke-linecap="round">
    <path d="M-40 300 C160 140 280 440 470 270 C610 150 730 280 840 190" stroke="url(#w1)" stroke-width="44" opacity="0.9"/>
    <path d="M-40 460 C180 330 320 560 520 400 C660 300 750 380 840 320" stroke="url(#w2)" stroke-width="32" opacity="0.85"/>
    <path d="M-40 600 C160 500 380 660 560 520 C690 430 760 500 840 450" stroke="url(#w3)" stroke-width="22" opacity="0.8"/>
    <path d="M-40 360 C170 230 300 500 490 330 C630 210 740 320 840 250" stroke="#ffffff" stroke-width="5" opacity="0.55"/>
  </g>
  ${stars(15, 18, [60, 80, 680, 440], '#fef9c3')}
  <path d="M0 700 C200 660 520 740 800 680 L800 800 L0 800 Z" fill="#050a15"/>
  <text x="400" y="748" text-anchor="middle" font-family="${FONT}" font-size="58" letter-spacing="34" fill="#f5f3ff">AURORA</text>
  <text x="400" y="782" text-anchor="middle" font-family="${FONT_SOFT}" font-size="19" letter-spacing="11" fill="#c4b5fd">COLECCIÓN MANÍA · ACÍLICO 3MM</text>
`);

art['cuadro-madera-frase'] = () => wrap(`
  <linearGradient id="wood" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9a6240"/><stop offset="0.5" stop-color="#7a4a2d"/><stop offset="1" stop-color="#5a3520"/></linearGradient>
  <linearGradient id="cream" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6e8"/><stop offset="1" stop-color="#f3e2c9"/></linearGradient>
  <pattern id="grain" width="800" height="80" patternUnits="userSpaceOnUse"><path d="M0 20 C150 5 300 35 450 20 C600 5 700 30 800 20 M0 52 C180 40 360 66 540 50 C660 40 730 58 800 52" fill="none" stroke="#3f2414" stroke-opacity="0.3" stroke-width="3"/></pattern>
`, `
  <rect width="800" height="800" fill="url(#wood)"/>
  <rect width="800" height="800" fill="url(#grain)"/>
  <g stroke="#3f2414" stroke-opacity="0.45" stroke-width="5">
    <line x1="266" y1="0" x2="266" y2="800"/><line x1="534" y1="0" x2="534" y2="800"/>
  </g>
  <rect x="72" y="72" width="656" height="656" rx="20" fill="url(#cream)" stroke="#3f2414" stroke-width="6"/>
  <rect x="96" y="96" width="608" height="608" rx="10" fill="none" stroke="#b98055" stroke-width="3" stroke-dasharray="2 10"/>
  <g transform="translate(160 170)" fill="none" stroke="#7a4a2d" stroke-width="6" stroke-linecap="round">
    <path d="M0 150 C30 90 80 60 130 60 C110 110 70 150 0 150 Z" fill="#9fbf8f" fill-opacity="0.6"/>
    <path d="M0 150 C50 140 100 160 130 200 C80 205 30 195 0 150 Z" fill="#9fbf8f" fill-opacity="0.45"/>
    <path d="M0 150 C20 110 20 80 40 40"/>
  </g>
  <g transform="translate(640 630) scale(-1 -1)" fill="none" stroke="#7a4a2d" stroke-width="6" stroke-linecap="round">
    <path d="M0 150 C30 90 80 60 130 60 C110 110 70 150 0 150 Z" fill="#9fbf8f" fill-opacity="0.6"/>
    <path d="M0 150 C50 140 100 160 130 200 C80 205 30 195 0 150 Z" fill="#9fbf8f" fill-opacity="0.45"/>
    <path d="M0 150 C20 110 20 80 40 40"/>
  </g>
  <text x="400" y="312" text-anchor="middle" font-family="${FONT_SERIF}" font-size="58" font-style="italic" fill="#5a3520">Haz lo que</text>
  <text x="400" y="444" text-anchor="middle" font-family="${FONT_SERIF}" font-size="128" font-style="italic" font-weight="700" fill="#9a4a2b">amas</text>
  <path d="M270 490 C340 516 460 516 530 490" fill="none" stroke="#b98055" stroke-width="5" stroke-linecap="round"/>
  <text x="400" y="566" text-anchor="middle" font-family="${FONT_SOFT}" font-size="28" letter-spacing="10" fill="#7a4a2d">Y HAZLO CON MANÍA</text>
  <rect x="320" y="610" width="160" height="3" fill="#b98055"/>
  <text x="400" y="660" text-anchor="middle" font-family="${FONT_SOFT}" font-size="21" letter-spacing="8" fill="#8c5b3a">MADERA NOGAL · CALADO ARTESANAL</text>
`);

art['triptico-minimal'] = () => wrap(`
  <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6efe3"/><stop offset="1" stop-color="#eadbc7"/></linearGradient>
  <linearGradient id="sun" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6b26b"/><stop offset="1" stop-color="#e07a5f"/></linearGradient>
  <pattern id="grain" width="60" height="60" patternUnits="userSpaceOnUse"><circle cx="10" cy="10" r="1.6" fill="#b08968" opacity="0.3"/><circle cx="42" cy="38" r="1.2" fill="#b08968" opacity="0.25"/></pattern>
`, `
  <rect width="800" height="800" fill="url(#bg)"/>
  <rect width="800" height="800" fill="url(#grain)"/>
  <g>
    <rect x="56" y="70" width="212" height="660" rx="6" fill="#fbf6ee" stroke="#d9c7b0" stroke-width="3"/>
    <rect x="294" y="70" width="212" height="660" rx="6" fill="#fbf6ee" stroke="#d9c7b0" stroke-width="3"/>
    <rect x="532" y="70" width="212" height="660" rx="6" fill="#fbf6ee" stroke="#d9c7b0" stroke-width="3"/>
  </g>
  <g>
    <path d="M92 480 L92 300 C92 228 232 228 232 300 L232 480 Z" fill="#d98c6a"/>
    <circle cx="162" cy="244" r="60" fill="url(#sun)"/>
    <path d="M80 560 C120 520 200 520 240 560 C200 592 120 592 80 560 Z" fill="#a3b18a"/>
    <path d="M80 610 C140 590 180 600 240 610 M80 646 C140 626 180 636 240 646" fill="none" stroke="#b08968" stroke-width="7" stroke-linecap="round"/>
  </g>
  <g>
    <path d="M330 540 L330 360 C330 250 470 250 470 360 L470 540 Z" fill="#e9c46a"/>
    <path d="M352 540 L352 380 C352 306 448 306 448 380 L448 540 Z" fill="#3f6b5c"/>
    <circle cx="400" cy="436" r="26" fill="#f6efe3"/>
    <path d="M310 602 L490 602 M330 632 L470 632" stroke="#b08968" stroke-width="6" stroke-linecap="round"/>
  </g>
  <g>
    <path d="M568 540 L568 320 C568 200 708 200 708 320 L708 540 Z" fill="#a8b5a0"/>
    <path d="M590 540 L590 336 C590 238 686 238 686 336 L686 540 Z" fill="#fbf6ee"/>
    <circle cx="638" cy="386" r="56" fill="#e07a5f"/>
    <path d="M590 470 C620 450 656 450 686 470 C660 500 616 500 590 470 Z" fill="#3d405b"/>
    <path d="M580 600 C622 576 660 580 700 600 M590 640 C626 622 656 626 690 640" fill="none" stroke="#b08968" stroke-width="7" stroke-linecap="round"/>
  </g>
  <text x="400" y="780" text-anchor="middle" font-family="${FONT_SOFT}" font-size="20" letter-spacing="12" fill="#8a6b52">TRÍPTICO MINIMAL · COLECCIÓN HOGAR</text>
`);

/* ------------------------------- DISEÑOS 3D ------------------------------- */
art['llavero-3d-personalizado'] = () => wrap(`
  <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe066"/><stop offset="0.55" stop-color="#ffb703"/><stop offset="1" stop-color="#fb8500"/></linearGradient>
  <linearGradient id="tag" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8b5cf6"/><stop offset="0.5" stop-color="#d946ef"/><stop offset="1" stop-color="#ec4899"/></linearGradient>
  <pattern id="chk" width="80" height="80" patternUnits="userSpaceOnUse"><rect width="40" height="40" fill="#ffffff" opacity="0.18"/><rect x="40" y="40" width="40" height="40" fill="#ffffff" opacity="0.18"/></pattern>
  <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="16" stdDeviation="14" flood-color="#7c2d12" flood-opacity="0.45"/></filter>
`, `
  <rect width="800" height="800" fill="url(#bg)"/>
  <rect width="800" height="800" fill="url(#chk)"/>
  <g transform="translate(0 20)">
    <circle cx="400" cy="150" r="62" fill="none" stroke="#fff7d6" stroke-width="24"/>
    <circle cx="400" cy="150" r="62" fill="none" stroke="#b45309" stroke-width="24" stroke-dasharray="16 12" opacity="0.35"/>
    <g filter="url(#shadow)">
      <path d="M400 208 C220 208 130 340 130 470 C130 610 250 700 400 700 C550 700 670 610 670 470 C670 340 580 208 400 208 Z" fill="url(#tag)" stroke="#fff7d6" stroke-width="22"/>
      <path d="M400 250 C250 250 174 356 174 466 C174 582 272 656 400 656 C528 656 626 582 626 466 C626 356 550 250 400 250 Z" fill="none" stroke="#ffffff" stroke-width="5" stroke-dasharray="10 10" opacity="0.7"/>
      <circle cx="400" cy="232" r="20" fill="#fff7d6"/>
      <circle cx="400" cy="232" r="10" fill="#b45309" opacity="0.5"/>
      <text x="400" y="528" text-anchor="middle" font-family="${FONT}" font-size="196" font-weight="900" fill="#ffffff">MG</text>
      <text x="400" y="592" text-anchor="middle" font-family="${FONT_SOFT}" font-size="34" font-weight="700" letter-spacing="10" fill="#fef3c7">MANÍA</text>
    </g>
  </g>
  <g fill="#ffffff" opacity="0.95">
    <path d="M120 170 L130 198 L158 208 L130 218 L120 246 L110 218 L82 208 L110 198 Z"/>
    <path d="M676 588 L686 616 L714 626 L686 636 L676 664 L666 636 L638 626 L666 616 Z" opacity="0.85"/>
    <path d="M660 170 L668 190 L688 198 L668 206 L660 226 L652 206 L632 198 L652 190 Z" opacity="0.8"/>
  </g>
  <text x="400" y="764" text-anchor="middle" font-family="${FONT}" font-size="31" letter-spacing="4" fill="#7c2d12">LLAVERO 3D PERSONALIZADO</text>
`);

art['letrero-neon-3d'] = () => wrap(`
  <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#181226"/><stop offset="1" stop-color="#0b0813"/></linearGradient>
  <linearGradient id="bpink" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#f472b6"/><stop offset="1" stop-color="#fb7185"/></linearGradient>
  <linearGradient id="bcyan" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#22d3ee"/><stop offset="1" stop-color="#818cf8"/></linearGradient>
  <filter id="glow" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="16" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  <pattern id="brick" width="160" height="80" patternUnits="userSpaceOnUse">
    <rect width="160" height="80" fill="none" stroke="#2a2140" stroke-width="5"/>
    <line x1="80" y1="0" x2="80" y2="40" stroke="#2a2140" stroke-width="5"/>
    <line x1="0" y1="40" x2="160" y2="40" stroke="#2a2140" stroke-width="5"/>
    <line x1="0" y1="0" x2="0" y2="40" stroke="#2a2140" stroke-width="5"/>
    <line x1="160" y1="40" x2="160" y2="80" stroke="#2a2140" stroke-width="5"/>
    <line x1="40" y1="40" x2="40" y2="80" stroke="#2a2140" stroke-width="5"/>
  </pattern>
`, `
  <rect width="800" height="800" fill="url(#wall)"/>
  <rect width="800" height="800" fill="url(#brick)" opacity="0.75"/>
  <rect width="800" height="800" fill="#000000" opacity="0.25"/>
  <ellipse cx="400" cy="370" rx="330" ry="190" fill="#f472b6" opacity="0.10"/>
  <g filter="url(#glow)">
    <text x="400" y="332" text-anchor="middle" font-family="${FONT}" font-size="152" font-weight="900" letter-spacing="4" fill="#ffe4f1" stroke="#f472b6" stroke-width="7">MANÍA</text>
    <text x="400" y="432" text-anchor="middle" font-family="${FONT_SOFT}" font-size="46" font-weight="700" letter-spacing="26" fill="#d9faff" stroke="#22d3ee" stroke-width="3">GRAPHICS</text>
    <path d="M160 492 C250 540 550 540 640 492" fill="none" stroke="url(#bcyan)" stroke-width="12" stroke-linecap="round"/>
    <path d="M150 500 L126 520 L150 540 M650 500 L674 520 L650 540" fill="none" stroke="url(#bcyan)" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
  </g>
  <g>
    <rect x="240" y="590" width="320" height="52" rx="16" fill="#1c1630" stroke="#f472b6" stroke-width="4"/>
    <circle cx="278" cy="616" r="10" fill="#f472b6"/>
    <circle cx="312" cy="616" r="10" fill="#22d3ee"/>
    <circle cx="346" cy="616" r="10" fill="#facc15"/>
    <text x="420" y="625" text-anchor="middle" font-family="${FONT_SOFT}" font-size="21" font-weight="700" letter-spacing="4" fill="#f5d0fe">CONTROL LED · 3 MODOS</text>
  </g>
  <text x="400" y="722" text-anchor="middle" font-family="${FONT_SOFT}" font-size="24" letter-spacing="9" fill="#a5b4fc">LETRERO NEÓN 3D · HECHO A MANO</text>
  <text x="400" y="762" text-anchor="middle" font-family="${FONT_SOFT}" font-size="19" letter-spacing="7" fill="#64748b">PLA + ACRÍLICO · 25 X 12 CM</text>
`);

art['figura-low-poly'] = () => wrap(`
  <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0f766e"/><stop offset="0.5" stop-color="#1e3a8a"/><stop offset="1" stop-color="#312e81"/></linearGradient>
  <radialGradient id="halo" cx="50%" cy="45%" r="55%"><stop offset="0" stop-color="#fbbf24" stop-opacity="0.45"/><stop offset="1" stop-color="#fbbf24" stop-opacity="0"/></radialGradient>
`, `
  <rect width="800" height="800" fill="url(#bg)"/>
  <rect width="800" height="800" fill="url(#halo)"/>
  ${stars(101, 50, [40, 40, 720, 500], '#e0f2fe')}
  <circle cx="400" cy="380" r="256" fill="none" stroke="#a5f3fc" stroke-width="3" opacity="0.35" stroke-dasharray="2 12"/>
  <g stroke="#ffffff" stroke-width="4" stroke-linejoin="round" opacity="0.85">
    <path d="M200 280 L268 170 L340 250 Z" fill="#fb923c"/>
    <path d="M600 280 L532 170 L460 250 Z" fill="#f97316"/>
    <path d="M268 170 L400 238 L340 250 Z" fill="#fdba74"/>
    <path d="M532 170 L400 238 L460 250 Z" fill="#fb923c"/>
    <path d="M340 250 L400 238 L460 250 L520 320 L452 312 L476 386 L400 452 L324 386 L348 312 L280 320 Z" fill="#f97316"/>
    <path d="M340 250 L400 238 L372 312 Z" fill="#fdba74"/>
    <path d="M460 250 L400 238 L428 312 Z" fill="#fb923c"/>
    <path d="M372 312 L400 238 L428 312 L400 342 Z" fill="#fed7aa"/>
    <path d="M372 312 L400 342 L348 312 Z" fill="#fdba74"/>
    <path d="M428 312 L400 342 L452 312 Z" fill="#f97316"/>
    <path d="M280 320 L348 312 L324 386 L300 420 Z" fill="#ea580c"/>
    <path d="M520 320 L452 312 L476 386 L500 420 Z" fill="#c2410c"/>
    <path d="M348 312 L400 342 L324 386 Z" fill="#fb923c"/>
    <path d="M452 312 L400 342 L476 386 Z" fill="#f97316"/>
    <path d="M324 386 L400 342 L476 386 L400 452 Z" fill="#fde68a"/>
    <path d="M400 342 L400 452 L476 386 Z" fill="#fdba74"/>
    <path d="M324 386 L300 420 L360 470 L400 452 Z" fill="#fb923c"/>
    <path d="M476 386 L500 420 L440 470 L400 452 Z" fill="#ea580c"/>
    <path d="M360 470 L400 452 L440 470 L400 540 Z" fill="#fed7aa"/>
    <path d="M360 470 L320 520 L400 540 Z" fill="#fdba74"/>
    <path d="M440 470 L480 520 L400 540 Z" fill="#f97316"/>
  </g>
  <g fill="#1e293b">
    <path d="M356 320 L386 330 L364 344 Z"/><path d="M444 320 L414 330 L436 344 Z"/>
    <path d="M400 380 L420 398 L400 420 L380 398 Z" fill="#0f172a"/>
  </g>
  <g>
    <ellipse cx="400" cy="590" rx="168" ry="38" fill="#0b1024" opacity="0.55"/>
    <path d="M276 566 L524 566 L496 620 L304 620 Z" fill="#e2e8f0"/>
    <path d="M276 566 L400 566 L400 620 L304 620 Z" fill="#cbd5e1"/>
    <rect x="260" y="620" width="280" height="26" rx="8" fill="#94a3b8"/>
  </g>
  <text x="400" y="716" text-anchor="middle" font-family="${FONT}" font-size="66" font-weight="900" letter-spacing="6" fill="#ffffff">LOW POLY</text>
  <text x="400" y="762" text-anchor="middle" font-family="${FONT_SOFT}" font-size="23" letter-spacing="9" fill="#a5f3fc">FIGURA COLECCIONABLE · 12 CM</text>
`);

/* ------------------------------- Generación ------------------------------- */
const svgToPng = async (svg, outPath, size = 800) => {
  await sharp(Buffer.from(svg)).resize(size, size).png({ compressionLevel: 9 }).toFile(outPath);
};

const brandSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8b5cf6"/><stop offset="0.5" stop-color="#d946ef"/><stop offset="1" stop-color="#fb7185"/></linearGradient>
    <linearGradient id="s" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fef08a"/><stop offset="1" stop-color="#f59e0b"/></linearGradient>
  </defs>
  <rect width="512" height="512" rx="124" fill="url(#g)"/>
  <rect x="28" y="28" width="456" height="456" rx="102" fill="none" stroke="#ffffff" stroke-opacity="0.22" stroke-width="6"/>
  <ellipse cx="256" cy="420" rx="170" ry="34" fill="#2e1065" opacity="0.35"/>
  <path d="M152 196 h168 a28 28 0 0 1 28 28 v92 a58 58 0 0 1 -58 58 h-108 a58 58 0 0 1 -58 -58 v-92 a28 28 0 0 1 28 -28 z" fill="#ffffff"/>
  <path d="M350 236 h18 a58 58 0 0 1 0 116 h-18 v-34 h18 a24 24 0 0 0 0 -48 h-18 z" fill="#ffffff"/>
  <path d="M182 166 C168 146 196 132 182 108 M236 166 C222 146 250 132 236 108 M290 166 C276 146 304 132 290 108" fill="none" stroke="#fef9c3" stroke-width="14" stroke-linecap="round"/>
  <path d="M204 266 c24 -18 44 -18 68 0 c-24 18 -44 18 -68 0 z" fill="#7c3aed"/>
  <path d="M170 342 C200 374 306 374 336 342" fill="none" stroke="#ec4899" stroke-width="18" stroke-linecap="round"/>
  <path d="M404 104 L414 132 L442 142 L414 152 L404 180 L394 152 L366 142 L394 132 Z" fill="url(#s)"/>
  <path d="M106 356 L112 372 L128 378 L112 384 L106 400 L100 384 L84 378 L100 372 Z" fill="url(#s)" opacity="0.9"/>
</svg>`;

const genIco = async (svg) => {
  const sizes = [16, 24, 32, 48, 64, 128, 256];
  const pngs = [];
  for (const size of sizes) {
    const buf = await sharp(Buffer.from(svg)).resize(size, size).png().toBuffer();
    pngs.push({ size, buf });
  }
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); header.writeUInt16LE(1, 2); header.writeUInt16LE(pngs.length, 4);
  const entries = [];
  let offset = 6 + 16 * pngs.length;
  for (const { size, buf } of pngs) {
    const e = Buffer.alloc(16);
    e.writeUInt8(size >= 256 ? 0 : size, 0);
    e.writeUInt8(size >= 256 ? 0 : size, 1);
    e.writeUInt8(0, 2); e.writeUInt8(0, 3);
    e.writeUInt16LE(1, 4); e.writeUInt16LE(32, 6);
    e.writeUInt32LE(buf.length, 8); e.writeUInt32LE(offset, 12);
    offset += buf.length;
    entries.push(e);
  }
  return Buffer.concat([header, ...entries, ...pngs.map((p) => p.buf)]);
};

const copyIfExists = (from, to) => {
  if (!fs.existsSync(from)) { console.warn(`No encontrado: ${from}`); return; }
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(from, to);
};

const main = async () => {
  const names = Object.keys(art);
  console.log(`Generando ${names.length} ilustraciones de producto...`);
  for (const name of names) {
    const svg = art[name]();
    fs.writeFileSync(path.join(SRC_PRODUCTS, `${name}.svg`), svg, 'utf8');
    await svgToPng(svg, path.join(OUT_PRODUCTS, `${name}.png`), 800);
  }

  fs.writeFileSync(path.join(OUT_BRAND, 'logo.svg'), brandSvg, 'utf8');
  await svgToPng(brandSvg, path.join(OUT_BRAND, 'logo.png'), 512);
  await svgToPng(brandSvg, path.join(OUT_BRAND, 'logo-192.png'), 192);
  await svgToPng(brandSvg, path.join(OUT_BRAND, 'logo-64.png'), 64);
  fs.writeFileSync(path.join(OUT_BRAND, 'favicon.png'), await sharp(Buffer.from(brandSvg)).resize(64, 64).png().toBuffer());
  fs.writeFileSync(path.join(BUILD_DIR, 'icon.png'), await sharp(Buffer.from(brandSvg)).resize(512, 512).png().toBuffer());
  fs.writeFileSync(path.join(BUILD_DIR, 'icon.ico'), await genIco(brandSvg));
  console.log('Marca e iconos generados.');

  // Fuentes
  const fonts = [
    ['@fontsource/outfit/files/outfit-latin-400-normal.woff2', 'outfit-400.woff2'],
    ['@fontsource/outfit/files/outfit-latin-500-normal.woff2', 'outfit-500.woff2'],
    ['@fontsource/outfit/files/outfit-latin-600-normal.woff2', 'outfit-600.woff2'],
    ['@fontsource/outfit/files/outfit-latin-700-normal.woff2', 'outfit-700.woff2'],
    ['@fontsource/outfit/files/outfit-latin-800-normal.woff2', 'outfit-800.woff2'],
    ['@fontsource/atkinson-hyperlegible/files/atkinson-hyperlegible-latin-400-normal.woff2', 'atkinson-400.woff2'],
    ['@fontsource/atkinson-hyperlegible/files/atkinson-hyperlegible-latin-700-normal.woff2', 'atkinson-700.woff2']
  ];
  for (const [from, to] of fonts) copyIfExists(path.join(ROOT, 'node_modules', from), path.join(OUT_FONTS, to));

  // Librerías de frontend (vendor local, sin CDN)
  copyIfExists(path.join(ROOT, 'node_modules/three/build/three.module.js'), path.join(ROOT, 'public/vendor/three/three.module.js'));
  copyIfExists(path.join(ROOT, 'node_modules/three/build/three.core.js'), path.join(ROOT, 'public/vendor/three/three.core.js'));
  copyIfExists(path.join(ROOT, 'node_modules/three/examples/jsm/controls/OrbitControls.js'), path.join(ROOT, 'public/vendor/three/addons/controls/OrbitControls.js'));
  copyIfExists(path.join(ROOT, 'node_modules/sweetalert2/dist/sweetalert2.all.min.js'), path.join(ROOT, 'public/vendor/sweetalert2/sweetalert2.all.min.js'));
  copyIfExists(path.join(ROOT, 'node_modules/sweetalert2/dist/sweetalert2.min.css'), path.join(ROOT, 'public/vendor/sweetalert2/sweetalert2.min.css'));

  console.log('Recursos, fuentes y librerías copiados en public/.');
};

main().catch((err) => { console.error(err); process.exit(1); });
