export type StepId = 'power' | 'aero' | 'colours' | 'wheels' | 'interior' | 'finish';

export interface PaintOption {
  id: string;
  num: string;
  name: string;
  dot: string;
  tone: string;
  sideUrl: string;
  topUrl: string;
}

export interface WheelOption {
  id: string;
  num: string;
  name: string;
  sub: string;
  hubX: number;
  hubY: number;
}

export interface MaterialOption {
  id: string;
  num: string;
  line1: string;
  line2: string;
  fullName: string;
  url: string;
}

export const RESIZER = (url: string, w: number): string =>
  `https://images.higgs.ai/?default=1&output=webp&url=${encodeURIComponent(url)}&w=${w}&q=85`;

export const PAINTS: PaintOption[] = [
  {
    id: 'crimson',
    num: '01',
    name: 'Crimson',
    dot: '#b3171d',
    tone: '#1a0809',
    sideUrl: RESIZER(
      'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261205_062437_2a8444f8-f6f6-4207-8a98-89a8abfe8f20.png',
      3840
    ),
    topUrl: RESIZER(
      'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261205_062439_5628c6a1-be6d-4042-9ca3-4f1740da7b18.png',
      2000
    ),
  },
  {
    id: 'ember',
    num: '02',
    name: 'Ember',
    dot: '#5a2a1e',
    tone: '#1c0e08',
    sideUrl: RESIZER(
      'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261205_062536_f2ef62ae-678c-4bbe-8709-72a2b92d65c3.png',
      3840
    ),
    topUrl: RESIZER(
      'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261205_062540_a7c18593-44fc-4826-bdd9-86bdebb7ad04.png',
      2000
    ),
  },
  {
    id: 'carbon',
    num: '03',
    name: 'Carbon',
    dot: '#3a3838',
    tone: '#111214',
    sideUrl: RESIZER(
      'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261205_062537_5960ed82-0103-42e9-b21f-70447b19c036.png',
      3840
    ),
    topUrl: RESIZER(
      'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261205_062541_875bfe39-024f-403d-82c6-c86fe4100f11.png',
      2000
    ),
  },
  {
    id: 'bone',
    num: '04',
    name: 'Bone',
    dot: '#b2aba3',
    tone: '#27231f',
    sideUrl: RESIZER(
      'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261205_062538_dc38f3f7-adb0-4614-844f-1db89777eb04.png',
      3840
    ),
    topUrl: RESIZER(
      'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261205_062543_baee512f-6629-4405-a392-60c2748f8b08.png',
      2000
    ),
  },
];

export const WHEEL_SHEET_URL = RESIZER(
  'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261205_062442_a369c22f-07bd-424c-9224-afc99d191f94.png',
  2688
);

export const WHEELS: WheelOption[] = [
  { id: 'aero', num: '01', name: 'Aero Spoke', sub: 'Forged Aluminium', hubX: 477, hubY: 545 },
  { id: 'mesh', num: '02', name: 'Track Mesh', sub: 'Forged Aluminium', hubX: 1343, hubY: 535 },
  { id: 'turbine', num: '03', name: 'Turbine', sub: 'Forged Aluminium', hubX: 2200, hubY: 525 },
];

export const MATERIALS: MaterialOption[] = [
  {
    id: 'carbon',
    num: '01',
    line1: 'Carbon Fibre',
    line2: 'Racing Buckets',
    fullName: 'Carbon Fibre Racing Buckets',
    url: RESIZER(
      'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261205_062440_a0501d36-5f4e-4989-a442-0e135e3a190c.png',
      2688
    ),
  },
  {
    id: 'leather',
    num: '02',
    line1: 'Leather',
    line2: 'Sport Seats',
    fullName: 'Leather Sport Seats',
    url: RESIZER(
      'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261205_062544_3b1ec3d5-5f77-4a44-b066-60c164b2b966.png',
      2688
    ),
  },
  {
    id: 'alcantara',
    num: '03',
    line1: 'Alcantara',
    line2: 'Track Package',
    fullName: 'Alcantara Track Package',
    url: RESIZER(
      'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261205_062546_1bcd073a-21dc-4136-8987-3b376b5aa645.png',
      2688
    ),
  },
  {
    id: 'nappa',
    num: '04',
    line1: 'Nappa Leather',
    line2: 'Luxury Seats',
    fullName: 'Nappa Leather Luxury Seats',
    url: RESIZER(
      'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261205_062625_5d775aee-fd95-44ed-9bb3-0bcf480e6b33.png',
      2688
    ),
  },
  {
    id: 'mix',
    num: '05',
    line1: 'Leather + Alcantara',
    line2: 'Performance Trim',
    fullName: 'Leather + Alcantara Performance Trim',
    url: RESIZER(
      'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261205_062627_143b26f2-346a-4e17-8b67-9cfb8f01bcd0.png',
      2688
    ),
  },
];

export interface PowerOption {
  id: string;
  num: string;
  name: string;
  spec: string;
  rangeKm: string;
  priceDelta: number;
}

export interface AeroOption {
  id: string;
  num: string;
  name: string;
  spec: string;
  priceDelta: number;
}

export const POWER_OPTIONS: PowerOption[] = [
  { id: 'standard', num: '01', name: 'Standard Drive', spec: '640 hp · 620 km', rangeKm: '620 km', priceDelta: 0 },
  { id: 'track', num: '02', name: 'Track Calibration', spec: '695 hp · 585 km', rangeKm: '585 km', priceDelta: 8500 },
  { id: 'endurance', num: '03', name: 'Endurance Spec', spec: '610 hp · 660 km', rangeKm: '660 km', priceDelta: 4000 },
];

export const AERO_OPTIONS: AeroOption[] = [
  { id: 'splitter', num: '01', name: 'Active Splitter', spec: 'Street Aero · −12 kg', priceDelta: 0 },
  { id: 'handling', num: '02', name: 'Track Handling Package', spec: '+15 hp / −20 kg', priceDelta: 0 },
  { id: 'gtwing', num: '03', name: 'Carbon GT Wing', spec: '+180 kg DF · −28 kg', priceDelta: 12000 },
];

export const TABS: Array<{ label: string; step: StepId }> = [
  { label: 'Power', step: 'power' },
  { label: 'Aero', step: 'aero' },
  { label: 'Colours', step: 'colours' },
  { label: 'Wheels', step: 'wheels' },
  { label: 'Interior', step: 'interior' },
  { label: 'Finish', step: 'finish' },
];

export const STEP_TO_TAB_INDEX: Record<StepId, number> = {
  power: 0,
  aero: 1,
  colours: 2,
  wheels: 3,
  interior: 4,
  finish: 5,
};

// Car geometry constants (in 3840x2160 space)
export const CAR_IMG_W = 3840;
export const CAR_IMG_H = 2160;
export const CAR_SPAN_W = 3526 - 230; // 3296
export const CAR_SPAN_H = 961;
export const CAR_CX = 1878;
export const CAR_CY = 1104;
export const WHEEL_BOTTOM_Y = 1601;
export const REAR_HUB_X = 903;
export const FRONT_HUB_X = 2920;
export const HUB_Y = 1333;
export const RIM_RADIUS = 220;
export const DISC_R = (220 * 340) / 322;

// Easing functions
export const outCubic = (t: number): number => 1 - Math.pow(1 - t, 3);
export const inOutCubic = (t: number): number =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
export const inOutQuart = (t: number): number =>
  t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2;

function cubicBezier(x1: number, y1: number, x2: number, y2: number): (t: number) => number {
  const sampleX = (u: number) => {
    const inv = 1 - u;
    return 3 * inv * inv * u * x1 + 3 * inv * u * u * x2 + u * u * u;
  };
  const sampleY = (u: number) => {
    const inv = 1 - u;
    return 3 * inv * inv * u * y1 + 3 * inv * u * u * y2 + u * u * u;
  };
  return (t: number) => {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 16; i++) {
      const mid = (lo + hi) * 0.5;
      if (sampleX(mid) < t) lo = mid;
      else hi = mid;
    }
    return sampleY((lo + hi) * 0.5);
  };
}

export const tickerEase = cubicBezier(0.6, 0, 0.2, 1);

const WIPE_TABLE: Array<[number, number]> = [
  [0, 0],
  [0.03, 0.03],
  [0.086, 0.26],
  [0.157, 0.53],
  [0.229, 0.68],
  [0.3, 0.77],
  [0.371, 0.85],
  [0.443, 0.895],
  [0.57, 0.945],
  [0.72, 0.975],
  [1, 1],
];

export const wipeEase = (t: number): number => {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  for (let i = 1; i < WIPE_TABLE.length; i++) {
    const [t1, v1] = WIPE_TABLE[i];
    if (t <= t1) {
      const [t0, v0] = WIPE_TABLE[i - 1];
      const u = (t - t0) / (t1 - t0);
      return v0 + (v1 - v0) * u;
    }
  }
  return 1;
};

// Radius table interpolation in log space
export function sampleLogTable(table: Array<[number, number]>, timeSec: number): number {
  if (timeSec <= table[0][0]) return table[0][1];
  const last = table[table.length - 1];
  if (timeSec >= last[0]) return last[1];
  for (let i = 1; i < table.length; i++) {
    const [t1, r1] = table[i];
    if (timeSec <= t1) {
      const [t0, r0] = table[i - 1];
      const u = (timeSec - t0) / (t1 - t0);
      return Math.exp(Math.log(r0) + (Math.log(r1) - Math.log(r0)) * u);
    }
  }
  return last[1];
}

export const COLOUR_CIRCLE_TABLE: Array<[number, number]> = [
  [0, 15],
  [0.25, 64],
  [0.53, 316],
];

export const INTERIOR_CIRCLE_TABLE: Array<[number, number]> = [
  [0, 9],
  [0.07, 14],
  [0.15, 19],
  [0.22, 25],
  [0.28, 29],
  [0.37, 38],
  [0.43, 62],
  [0.52, 110],
  [0.58, 200],
  [0.65, 330],
];

export const MATERIAL_CIRCLE_TABLE: Array<[number, number]> = [
  [0, 2.6],
  [0.15, 5],
  [0.22, 9],
  [0.3, 14],
  [0.39, 21],
  [0.45, 28],
  [0.54, 40],
  [0.62, 57],
  [0.69, 80],
  [0.77, 130],
  [0.84, 190],
  [0.92, 260],
  [0.99, 350],
];
