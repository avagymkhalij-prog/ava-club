// Generates public/images/hero-ava.png — a people-free fitness still life:
// warm golden-sunset sky gradient over navy, dumbbells, mat, sneakers silhouette,
// water bottle & headphones on a wooden deck. No text, no people.
// Theme: navy #0A192F, turquoise #06B6D4, crimson #881337.
const sharp = require("sharp");
const path = require("path");
const fs = require("fs");

const W = 1600, H = 900;

// Sky: warm golden sunset blending into deep navy at the top
const sky = `<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#0A192F"/>
      <stop offset="35%" stop-color="#1b2a4a"/>
      <stop offset="58%" stop-color="#b4562f"/>
      <stop offset="72%" stop-color="#e8913f"/>
      <stop offset="85%" stop-color="#f4c069"/>
      <stop offset="100%" stop-color="#f7d98a"/>
    </linearGradient>
    <radialGradient id="sun" cx="0.5" cy="0.62" r="0.42">
      <stop offset="0%" stop-color="#fff3c4" stop-opacity="0.95"/>
      <stop offset="40%" stop-color="#f4a95c" stop-opacity="0.55"/>
      <stop offset="100%" stop-color="#f4c069" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="sunCore" cx="0.5" cy="0.665" r="0.09">
      <stop offset="0%" stop-color="#fff8d9"/>
      <stop offset="70%" stop-color="#ffd98a"/>
      <stop offset="100%" stop-color="#ffd98a" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="crimsonGlow" cx="0.14" cy="0.58" r="0.3">
      <stop offset="0%" stop-color="#881337" stop-opacity="0.35"/>
      <stop offset="100%" stop-color="#881337" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="deck" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#3a2a20"/>
      <stop offset="100%" stop-color="#241a13"/>
    </linearGradient>
    <linearGradient id="dumb" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#8fa3bd"/>
      <stop offset="45%" stop-color="#4a5a72"/>
      <stop offset="100%" stop-color="#101d33"/>
    </linearGradient>
    <linearGradient id="bottle" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#22d3ee"/>
      <stop offset="50%" stop-color="#06B6D4"/>
      <stop offset="100%" stop-color="#0e7490"/>
    </linearGradient>
    <linearGradient id="mat" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#9f1239"/>
      <stop offset="100%" stop-color="#881337"/>
    </linearGradient>
    <linearGradient id="shoe" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#e2e8f0"/>
      <stop offset="100%" stop-color="#94a3b8"/>
    </linearGradient>
  </defs>

  <rect width="${W}" height="${H}" fill="url(#sky)"/>
  <rect width="${W}" height="${H}" fill="url(#sun)"/>
  <rect width="${W}" height="${H}" fill="url(#sunCore)"/>
  <rect width="${W}" height="${H}" fill="url(#crimsonGlow)"/>

  <!-- distant treeline / horizon -->
  <path d="M0,540 Q200,505 420,535 T900,528 T1400,538 T1600,530 L1600,600 L0,600 Z" fill="#101d33" opacity="0.85"/>

  <!-- wooden deck floor -->
  <rect x="0" y="600" width="${W}" height="${H - 600}" fill="url(#deck)"/>
  <g stroke="#120c08" stroke-width="4" opacity="0.6">
    <line x1="0" y1="680" x2="${W}" y2="672"/>
    <line x1="0" y1="770" x2="${W}" y2="758"/>
    <line x1="0" y1="860" x2="${W}" y2="842"/>
    <line x1="260" y1="600" x2="180" y2="${H}"/>
    <line x1="620" y1="600" x2="590" y2="${H}"/>
    <line x1="1000" y1="600" x2="1030" y2="${H}"/>
    <line x1="1360" y1="600" x2="1440" y2="${H}"/>
  </g>

  <!-- yoga mat, rolled, lying on deck (crimson) -->
  <ellipse cx="1180" cy="800" rx="230" ry="46" fill="#000" opacity="0.35"/>
  <rect x="960" y="742" width="440" height="62" rx="31" fill="url(#mat)"/>
  <ellipse cx="1400" cy="773" rx="31" ry="31" fill="#a4153f"/>
  <ellipse cx="1400" cy="773" rx="14" ry="14" fill="#6d0e2b"/>
  <rect x="960" y="742" width="26" height="62" rx="13" fill="#6d0e2b"/>

  <!-- dumbbell pair, center-left -->
  <g>
    <ellipse cx="430" cy="812" rx="260" ry="34" fill="#000" opacity="0.35"/>
    <rect x="260" y="740" width="360" height="26" rx="13" fill="url(#dumb)"/>
    <rect x="240" y="686" width="78" height="136" rx="20" fill="url(#dumb)"/>
    <rect x="330" y="700" width="26" height="108" rx="12" fill="url(#dumb)"/>
    <rect x="524" y="700" width="26" height="108" rx="12" fill="url(#dumb)"/>
    <rect x="562" y="686" width="78" height="136" rx="20" fill="url(#dumb)"/>
    <!-- second smaller dumbbell behind -->
    <rect x="600" y="742" width="200" height="16" rx="8" fill="#2c3b55"/>
    <rect x="588" y="706" width="46" height="88" rx="14" fill="#2c3b55"/>
    <rect x="766" y="706" width="46" height="88" rx="14" fill="#2c3b55"/>
  </g>

  <!-- sneakers pair, front-right of dumbbells -->
  <g>
    <ellipse cx="880" cy="836" rx="180" ry="26" fill="#000" opacity="0.35"/>
    <path d="M760,830 q10,-52 58,-58 q44,-6 66,22 q20,26 60,32 l-4,10 q-90,10 -180,0 Z" fill="url(#shoe)"/>
    <path d="M760,830 l180,6 q6,10 -2,16 l-176,-4 q-8,-10 -2,-18 Z" fill="#0A192F"/>
    <path d="M806,782 l40,40 M826,772 l38,42 M848,766 l34,44" stroke="#0A192F" stroke-width="7" stroke-linecap="round" opacity="0.8"/>
    <path d="M980,838 q8,-44 50,-50 q40,-6 60,20 q18,24 54,30 l-4,10 q-84,8 -160,-2 Z" fill="#cbd5e1" transform="translate(0,4) scale(0.92)" opacity="0.95"/>
    <path d="M980,838 l166,4 q6,10 -2,15 l-162,-4 q-7,-9 -2,-15 Z" fill="#13233f" transform="translate(0,4) scale(0.92)"/>
  </g>

  <!-- water bottle (turquoise) + headphones, right on mat edge -->
  <g>
    <ellipse cx="1120" cy="856" rx="90" ry="18" fill="#000" opacity="0.35"/>
    <path d="M1092,742 q-6,-26 14,-30 l28,0 q20,4 14,30 l6,96 q0,18 -34,18 q-34,0 -34,-18 Z" fill="url(#bottle)"/>
    <rect x="1094" y="700" width="52" height="20" rx="9" fill="#0e7490"/>
    <rect x="1102" y="688" width="36" height="16" rx="7" fill="#155e75"/>
    <rect x="1098" y="770" width="44" height="6" rx="3" fill="#67e8f9" opacity="0.7"/>
    <!-- headphones resting beside bottle -->
    <path d="M1196,846 a44,44 0 0 1 88,0" fill="none" stroke="#112240" stroke-width="16" stroke-linecap="round"/>
    <rect x="1186" y="834" width="24" height="36" rx="11" fill="#1e3a5f"/>
    <rect x="1268" y="834" width="24" height="36" rx="11" fill="#1e3a5f"/>
    <rect x="1192" y="842" width="12" height="20" rx="6" fill="#06B6D4"/>
    <rect x="1274" y="842" width="12" height="20" rx="6" fill="#06B6D4"/>
  </g>

  <!-- soft warm light wash from the sun over everything -->
  <rect width="${W}" height="${H}" fill="#f4c069" opacity="0.08"/>
  <rect y="600" width="${W}" height="${H - 600}" fill="#e8913f" opacity="0.10"/>
</svg>`;

const out = path.join(__dirname, "..", "public", "images", "hero-ava.png");
fs.mkdirSync(path.dirname(out), { recursive: true });

sharp(Buffer.from(sky))
  .png({ compressionLevel: 9 })
  .toFile(out)
  .then((info) => console.log("Written:", out, info.size, "bytes"))
  .catch((e) => { console.error(e); process.exit(1); });
