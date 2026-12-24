import type { Enclosure, Filament } from '../data/types';

export interface PrinterProfile {
  /** Printer this profile started from, or 'custom'. Values may be edited afterwards. */
  printer: string;
  maxNozzle: number;
  maxBed: number;
  enclosure: Enclosure;
  /** Max chamber temperature when actively heated (°C). Ignored unless enclosure = 'active'. */
  chamberMax: number;
  hardened: boolean;
  /** Highest temperature your dryer reaches (°C); 0 = no dryer. */
  dryerMax: number;
  overLimit: 'dim' | 'hide';
}

type Spec = Pick<PrinterProfile, 'maxNozzle' | 'maxBed' | 'enclosure' | 'chamberMax' | 'hardened'>;
export interface Printer extends Spec { id: string; brand: string; model: string; note?: string; source?: string; /** Max temperature of a dryer that ships with the printer (°C). */ dryer?: number }

/**
 * Stock configurations, mostly from manufacturer spec pages (checked Dec 2026); `source` links the page used.
 * Rows without a source use widely published specs.
 * `hardened` means a hardened/abrasion-rated nozzle ships as standard.
 */
export const PRINTERS: Printer[] = [
  // Bambu Lab
  P('bambu-a1-mini', 'Bambu Lab', 'A1 mini', 300, 80, 'open', 0, false),
  P('bambu-a1', 'Bambu Lab', 'A1', 300, 100, 'open', 0, false),
  P('bambu-a2l', 'Bambu Lab', 'A2L', 300, 80, 'open', 0, false, undefined, 'https://wiki.bambulab.com/en/a2l/manual/a2l-faq'),
  P('bambu-p1p', 'Bambu Lab', 'P1P', 300, 100, 'open', 0, false),
  P('bambu-p1s', 'Bambu Lab', 'P1S', 300, 100, 'passive', 0, false, 'Hardened nozzle is an upgrade'),
  P('bambu-p2s', 'Bambu Lab', 'P2S', 300, 110, 'passive', 0, false, undefined, 'https://blog.bambulab.com/the-icon-redefined-meet-the-p2s-a-completely-reengineered-version-of-the-ultra-productive-p1-series'),
  P('bambu-x1c', 'Bambu Lab', 'X1 Carbon', 300, 110, 'passive', 0, true),
  P('bambu-x1e', 'Bambu Lab', 'X1E', 320, 120, 'active', 60, true, 'Bed reaches 120 °C on 110 V, 110 °C on 220 V', 'https://bambulab.com/en-in/x1e'),
  P('bambu-x2d', 'Bambu Lab', 'X2D', 300, 120, 'active', 65, true, undefined, 'https://bambulab.com/en/x2d'),
  P('bambu-h2s', 'Bambu Lab', 'H2S', 350, 120, 'active', 65, true, undefined, 'https://wiki.bambulab.com/en/h2/manual/h2s-faq'),
  P('bambu-h2d', 'Bambu Lab', 'H2D', 350, 120, 'active', 65, true, undefined, 'https://bambulab.com/es/h2d/tech-specs'),
  P('bambu-h2d-pro', 'Bambu Lab', 'H2D Pro', 350, 120, 'active', 65, true, 'Tungsten carbide nozzle', 'https://wiki.bambulab.com/en/h2/manual/h2d-pro-faq'),
  { ...P('bambu-h3c', 'Bambu Lab', 'H3C', 350, 120, 'active', 65, true, '9-tool changer; AMS 3H dries at up to 85 °C', 'https://wiki.bambulab.com/en/h3c/manual/faq'), dryer: 85 },
  P('bambu-h2c', 'Bambu Lab', 'H2C', 350, 120, 'active', 65, true, 'Bed and chamber assumed equal to the H2D; check Bambu’s spec page'),
  // Prusa
  P('prusa-mini', 'Prusa', 'MINI+', 280, 100, 'open', 0, false),
  P('prusa-mk3s', 'Prusa', 'MK3S+', 300, 120, 'open', 0, false),
  P('prusa-mk4', 'Prusa', 'MK4', 290, 120, 'open', 0, false, 'Some listings say 300 °C', 'https://www.3printr.com/prusa-mk4-test-loved-by-fans-respected-by-critics-0369695/'),
  P('prusa-mk4s', 'Prusa', 'MK4S', 290, 120, 'open', 0, false, undefined, 'https://www.ifixit.com/Device/Prusa_MK4S'),
  P('prusa-core-one', 'Prusa', 'CORE One / One+', 290, 120, 'passive', 55, false, 'Chamber reaches 55 °C, heated by the bed', 'https://www.prusa3d.com/en/product/prusa-core-one/'),
  P('prusa-core-one-l', 'Prusa', 'CORE One L / L+', 290, 120, 'passive', 60, false, 'Chamber reaches 60 °C, heated by the bed', 'https://www.prusa3d.com/en/product/prusa-core-one-l/'),
  P('prusa-xl', 'Prusa', 'XL / XL+', 290, 120, 'open', 0, false, 'Optional enclosure'),
  P('prusa-ht90', 'Prusa', 'Pro HT90', 500, 155, 'active', 90, false, '500 °C with the high-temperature head, 300 °C with the standard one', 'https://www.prusa3d.com/product/prusa-pro-ht90'),
  // Creality
  P('creality-ender3-pro', 'Creality', 'Ender-3 / Ender-3 Pro', 240, 110, 'open', 0, false, 'Stock hotend', 'https://www.3dsourced.com/3d-printers/creality-ender-3-vs-pro-v2-max/'),
  P('creality-ender3-v2', 'Creality', 'Ender-3 V2', 255, 100, 'open', 0, false, undefined, 'https://all3dp.com/1/creality-ender-3-pro-vs-ender-3-v2-the-differences/'),
  P('creality-ender3-s1-pro', 'Creality', 'Ender-3 S1 Pro', 300, 110, 'open', 0, false, undefined, 'https://www.creality.com/blog/the-differences-of-ender-3-s1-ender-3-s1-pro-ender-3-s1-plus'),
  P('creality-ender3-v3-se', 'Creality', 'Ender-3 V3 SE', 260, 100, 'open', 0, false),
  P('creality-ender3-v3-ke', 'Creality', 'Ender-3 V3 KE', 300, 100, 'open', 0, false, undefined, 'https://creality.com/compare/compare-ender-3-v3-series'),
  P('creality-ender3-v3', 'Creality', 'Ender-3 V3', 300, 100, 'open', 0, false, undefined, 'https://creality.com/compare/compare-ender-3-v3-series'),
  P('creality-hi', 'Creality', 'Hi', 300, 100, 'open', 0, false),
  P('creality-ender5-max', 'Creality', 'Ender-5 Max', 300, 100, 'open', 0, false, undefined, 'https://www.creality.com/products/creality-ender-5-max'),
  P('creality-sparkx-i7', 'Creality', 'SPARKX i7', 300, 100, 'open', 0, true, 'Creality advises against ABS, ASA, nylon and PC', 'https://wiki.creality.com/en/sparkx/i7/faq'),
  P('creality-k1-se', 'Creality', 'K1 SE', 300, 100, 'open', 0, false, undefined, 'https://www.creality.com/support/creality-k1-se-3d-printer'),
  P('creality-k1', 'Creality', 'K1', 300, 100, 'passive', 0, false),
  P('creality-k1c', 'Creality', 'K1C', 300, 100, 'passive', 0, true, undefined, 'https://www.creality.com/support/k1c-carbon-3d-printer'),
  P('creality-k1-max', 'Creality', 'K1 Max', 300, 100, 'passive', 0, true),
  P('creality-k2-se', 'Creality', 'K2 SE', 300, 100, 'open', 0, false, undefined, 'https://www.creality.com/products/k2-se'),
  P('creality-k2', 'Creality', 'K2', 300, 100, 'passive', 0, false, 'Nozzle material not confirmed', 'https://www.creality.com/products/k2-series-3d-printer'),
  P('creality-k2-pro', 'Creality', 'K2 Pro', 300, 110, 'active', 60, true, undefined, 'https://store.creality.com/as/products/creality-k2-pro-combo-3d-printer'),
  P('creality-k2-plus', 'Creality', 'K2 Plus', 350, 120, 'active', 60, true, undefined, 'https://wiki.creality.com/en/k2-flagship-series/k2-plus/chamber-temp'),
  P('creality-k3', 'Creality', 'K3', 300, 100, 'open', 0, false, 'Top cover sold separately; nozzle material not confirmed', 'https://store.creality.com/products/k3-multi-material-multicolor-3d-printer'),
  // Elegoo
  P('elegoo-neptune3-pro', 'Elegoo', 'Neptune 3 Pro', 260, 100, 'open', 0, false, undefined, 'https://www.elegoo.com/blogs/3d-printer-user-guide/neptune-3-series-comparison-pro-vs-plus-vs-max'),
  P('elegoo-neptune4', 'Elegoo', 'Neptune 4', 300, 110, 'open', 0, false, undefined, 'https://help.jaycar.co.nz/hc/en-us/article_attachments/44692694938905'),
  P('elegoo-neptune4-pro', 'Elegoo', 'Neptune 4 Pro', 300, 110, 'open', 0, false),
  P('elegoo-neptune4-plus', 'Elegoo', 'Neptune 4 Plus', 300, 110, 'open', 0, false, undefined, 'https://us.elegoo.com/products/neptune-4-plus-fdm-3d-printer'),
  P('elegoo-neptune4-max', 'Elegoo', 'Neptune 4 Max', 300, 110, 'open', 0, false),
  P('elegoo-centauri', 'Elegoo', 'Centauri', 320, 110, 'open', 0, false, 'Check your nozzle: hardened versions are sold separately', 'https://help.jaycar.co.nz/hc/en-us/article_attachments/44692694938905'),
  P('elegoo-centauri-2', 'Elegoo', 'Centauri 2', 350, 110, 'open', 0, true, 'One listing describes the nozzle as brass', 'https://3dwithus.com/elegoo-centauri-2-combo-overview'),
  P('elegoo-centauri-carbon', 'Elegoo', 'Centauri Carbon', 320, 110, 'passive', 0, true, undefined, 'https://www.elegoo.com/pages/elegoo-centauri-carbon'),
  P('elegoo-centauri-carbon-2', 'Elegoo', 'Centauri Carbon 2', 350, 110, 'passive', 0, true, undefined, 'https://us.elegoo.com/products/centauri-carbon-2'),
  // Anycubic
  P('anycubic-kobra3', 'Anycubic', 'Kobra 3', 300, 110, 'open', 0, false, undefined, 'https://uk.anycubic.com/products/kobra-3'),
  P('anycubic-kobra3-v2', 'Anycubic', 'Kobra 3 V2', 300, 110, 'open', 0, false, undefined, 'https://ca.anycubic.com/products/kobra-3-v2-combo'),
  P('anycubic-kobra3-max-v2', 'Anycubic', 'Kobra 3 Max V2', 350, 90, 'open', 0, false, undefined, 'https://store.anycubic.com/products/kobra-3-max-v2-combo-3d-printer'),
  P('anycubic-kobra4', 'Anycubic', 'Kobra 4', 300, 100, 'open', 0, true, undefined, 'https://us.anycubic3d.com/products/kobra-4-3d-printer'),
  P('anycubic-kobra-x', 'Anycubic', 'Kobra X', 300, 100, 'open', 0, false, undefined, 'https://store.anycubic.com/products/kobra-x'),
  P('anycubic-kobra-s1', 'Anycubic', 'Kobra S1', 320, 120, 'passive', 0, false, undefined, 'https://store.anycubic.com/products/kobra-s1'),
  P('anycubic-kobra-s1-max', 'Anycubic', 'Kobra S1 Max', 350, 120, 'active', 65, true, undefined, 'https://store.anycubic.com/products/kobra-s1-max'),
  // QIDI
  P('qidi-q1-pro', 'QIDI', 'Q1 Pro', 350, 120, 'active', 60, true, 'Discontinued', 'https://eu.qidi3d.com/products/q1-pro-3d-printer'),
  P('qidi-q2c', 'QIDI', 'Q2C', 370, 120, 'passive', 0, true, 'No chamber heater', 'https://us.qidi3d.com/pages/qidi-q2c-techspecs'),
  P('qidi-q2', 'QIDI', 'Q2', 370, 120, 'active', 65, true, undefined, 'https://qidi3d.com/pages/qidi-q2-techspecs'),
  P('qidi-q3d', 'QIDI', 'Q3D', 350, 120, 'active', 70, false, 'On pre-order; nozzle material not confirmed', 'https://us.qidi3d.com/products/q3d'),
  P('qidi-plus4', 'QIDI', 'Plus4', 370, 120, 'active', 65, true, undefined, 'https://qidi3d.com/pages/qidi-plus-4-techspecs'),
  P('qidi-plus5', 'QIDI', 'Plus5', 370, 120, 'active', 65, true, undefined, 'https://us.qidi3d.com/products/plus5'),
  P('qidi-max4', 'QIDI', 'Max4', 370, 120, 'active', 65, true, undefined, 'https://qidi3d.com/pages/qidi-max4-techspecs'),
  P('qidi-x-plus3', 'QIDI', 'X-Plus 3', 350, 120, 'active', 65, true, 'Chamber figure not confirmed', 'https://qidi3d.com/en-br/pages/product-comparison'),
  P('qidi-x-max3', 'QIDI', 'X-Max 3', 350, 120, 'active', 65, true, 'Chamber figure not confirmed', 'https://qidi3d.com/en-br/pages/product-comparison'),
  // Sovol
  P('sovol-sv06-ace', 'Sovol', 'SV06 ACE', 300, 100, 'open', 0, false, undefined, 'https://www.sovol3d.com/products/sovol-sv06-ace'),
  P('sovol-sv06-plus-ace', 'Sovol', 'SV06 Plus ACE', 300, 100, 'open', 0, false, undefined, 'https://www.sovol3d.com/products/sovol-sv06-plus-ace-3d-printer'),
  P('sovol-sv07', 'Sovol', 'SV07 / SV07 Plus', 300, 100, 'open', 0, false, undefined, 'https://simplyprint.io/compatibility/sovol-sv07'),
  P('sovol-sv08', 'Sovol', 'SV08', 300, 100, 'open', 0, false, 'Optional enclosure'),
  P('sovol-sv08-max', 'Sovol', 'SV08 Max', 300, 100, 'open', 0, false, 'Optional enclosure and chamber heater', 'https://www.sovol3d.com/products/sovol-sv08-max-3d-printer'),
  P('sovol-zero', 'Sovol', 'Zero', 350, 120, 'passive', 0, false, 'Nozzle material not confirmed', 'https://sovol3d.com/products/sovol-zero-3d-printer'),
  // Flashforge
  P('flashforge-ad5m', 'Flashforge', 'Adventurer 5M', 280, 110, 'open', 0, false),
  P('flashforge-ad5m-pro', 'Flashforge', 'Adventurer 5M Pro', 280, 100, 'passive', 0, false, 'Sources list the bed at 100 or 110 °C', 'https://www.flashforge.com/products/adventurer-5m-pro-3d-printer'),
  P('flashforge-ad5x', 'Flashforge', 'AD5X', 300, 110, 'open', 0, false, undefined, 'https://wiki.flashforge.com/en/ad5x/manual/intro'),
  P('flashforge-creator5', 'Flashforge', 'Creator 5', 320, 120, 'open', 0, false, 'Enclosure and nozzle material not confirmed', 'https://enterprise.flashforge.com/pages/flashforge-creator-5-4-toolhead-multi-color-3d-printer'),
  P('flashforge-creator5-pro', 'Flashforge', 'Creator 5 Pro', 320, 120, 'active', 65, false, 'Nozzle material not confirmed', 'https://www.flashforge.com/blogs/news/flashforge-creator-5-pro-vs-creator-5'),
  // Snapmaker
  P('snapmaker-u1', 'Snapmaker', 'U1', 300, 100, 'passive', 0, false, undefined, 'https://www.snapmaker.com/snapmaker-u1/specs'),
  P('snapmaker-j1s', 'Snapmaker', 'J1 / J1s', 300, 100, 'passive', 0, false, undefined, 'https://www.snapmaker.com/en/j1s-idex-3d-printer/specs/'),
  P('snapmaker-artisan', 'Snapmaker', 'Artisan', 300, 110, 'open', 0, false, '110 °C in the middle of the bed, 80 °C at the edges', 'https://www.snapmaker.com/en/snapmaker-artisan/specs'),
  // UltiMaker
  P('ultimaker-s5', 'UltiMaker', 'S3 / S5', 280, 140, 'passive', 0, false, 'Open top unless you add the Air Manager', 'https://www.matterhackers.com/store/l/ultimaker-s3-3d-printer-fully-assembled/sk/MX2GCT5F'),
  P('ultimaker-s7', 'UltiMaker', 'S7', 280, 140, 'passive', 0, false, 'Abrasive cores sold separately', 'https://ultimaker.com/printers/ultimaker-s7/'),
  P('ultimaker-s8', 'UltiMaker', 'S8', 340, 120, 'passive', 0, false, 'Abrasive cores sold separately', 'https://www.matterhackers.com/store/l/ultimaker-s8-3d-printer/sk/MVE33T0P'),
  P('ultimaker-factor4', 'UltiMaker', 'Factor 4', 340, 120, 'active', 70, true, '340 °C with the HT print core', 'https://ultimaker.com/3d-printers/factor-series/factor-4/'),
  P('ultimaker-method-xl', 'UltiMaker', 'Method XL', 300, 100, 'active', 100, false, undefined, 'https://www.matterhackers.com/store/l/ultimaker-makerbot-method-xl-3d-printer/sk/MVUQL5QY'),
  // Others
  P('ankermake-m5', 'AnkerMake', 'M5', 260, 100, 'open', 0, false, undefined, 'https://all3dp.com/2/ankermake-m5-vs-m5c-differences/'),
  P('ankermake-m5c', 'AnkerMake', 'M5C', 300, 100, 'open', 0, false, undefined, 'https://www.eufymake.com/au/compare'),
  P('artillery-x4-plus', 'Artillery', 'Sidewinder X4 Pro / Plus', 300, 100, 'open', 0, false, undefined, 'https://all3dp.com/4/artillery-showcases-the-sidewinder-x4-plus-high-speed-3d-printer-ad/'),
  P('flsun-t1-pro', 'FLSUN', 'T1 Pro', 300, 110, 'passive', 0, false, 'Hardened nozzle is an upgrade', 'https://3dprinting.com/reviews/flsun-t1-pro-review/'),
  P('flsun-s1-pro', 'FLSUN', 'S1 Pro', 350, 120, 'passive', 0, true, undefined, 'https://flsun3d.com/pages/s1-pro'),
  P('raise3d-e2cf', 'Raise3D', 'E2CF', 300, 110, 'passive', 0, true, 'Some listings say 330 °C', 'https://www.matterhackers.com/store/l/raise3d-e2-cf-industrial-3d-printer/sk/M9DLVJR5'),
  P('raise3d-e3', 'Raise3D', 'E3', 330, 110, 'passive', 0, false, 'Nozzle material not confirmed', 'https://all3dp.com/4/raise3ds-new-e3-printer-makes-high-temp-idex-printing-more-affordable/'),
  P('raise3d-pro3-hs', 'Raise3D', 'Pro3 HS / Pro3 Plus HS', 320, 120, 'passive', 0, false, 'Nozzle material not confirmed', 'https://www.raise3d.com/pro3/'),
  // Generic
  P('generic-bedslinger', 'Generic', 'Open bedslinger', 260, 100, 'open', 0, false),
  P('generic-corexy', 'Generic', 'Enclosed CoreXY', 300, 110, 'passive', 0, true),
  P('generic-voron', 'Generic', 'Voron 2.4 / Trident (typical build)', 300, 120, 'passive', 0, true, 'Chamber heated by the bed'),
  P('generic-industrial', 'Generic', 'Industrial, heated chamber', 450, 160, 'active', 120, true),
];

function P(id: string, brand: string, model: string, maxNozzle: number, maxBed: number, enclosure: Enclosure, chamberMax: number, hardened: boolean, note?: string, source?: string): Printer {
  return { id, brand, model, maxNozzle, maxBed, enclosure, chamberMax, hardened, note, source };
}
export const printerById = Object.fromEntries(PRINTERS.map((p) => [p.id, p]));
export const printerName = (p: Printer) => (p.brand === 'Generic' ? p.model : `${p.brand} ${p.model}`);

/** The machine in one line: "300 °C nozzle · 110 °C bed · enclosed · hardened". A nozzle that isn't known to be hardened goes unmentioned. */
export const specLine = (p: Spec) => [`${p.maxNozzle} °C nozzle`, `${p.maxBed} °C bed`, p.enclosure === 'active' ? `${p.chamberMax} °C chamber` : p.enclosure === 'passive' ? 'enclosed' : 'open frame', p.hardened && 'hardened'].filter(Boolean).join(' · ');

/** Dryer capability. Examples are manufacturer maximums. */
export const DRYERS: { max: number; label: string; examples?: string }[] = [
  { max: 0, label: 'no dryer' },
  { max: 50, label: 'a 50 °C dryer', examples: 'basic single-spool dryers' },
  { max: 55, label: 'a 55 °C dryer' },
  { max: 65, label: 'a 65 °C dryer', examples: 'Bambu AMS 2 Pro' },
  { max: 70, label: 'a 70 °C dryer', examples: 'Sunlu S4, Creality Space Pi Plus' },
  { max: 85, label: 'an 85 °C dryer', examples: 'Bambu AMS HT and AMS 3H, Sunlu S4 Pro, Creality Space Pi X4' },
  { max: 100, label: 'a 100 °C dryer' },
  { max: 120, label: 'a 120 °C oven', examples: 'lab or convection oven' },
];

export const DEFAULT_PROFILE: PrinterProfile = { printer: 'generic-corexy', ...pick(printerById['generic-corexy']), dryerMax: 70, overLimit: 'dim' };

function pick(p: Printer): Spec {
  return { maxNozzle: p.maxNozzle, maxBed: p.maxBed, enclosure: p.enclosure, chamberMax: p.chamberMax, hardened: p.hardened };
}
/** Picking a printer applies its stock specs. A bundled dryer raises the dryer setting, but never lowers a better one you already have. */
export const fromPrinter = (cur: PrinterProfile, p: Printer): PrinterProfile =>
  ({ ...cur, printer: p.id, ...pick(p), dryerMax: p.dryer ? Math.max(cur.dryerMax, p.dryer) : cur.dryerMax });

/** True when the profile's machine values still equal the chosen printer's stock values. */
export function isStock(p: PrinterProfile): boolean {
  const s = printerById[p.printer];
  return !!s && (Object.keys(pick(s)) as (keyof Spec)[]).every((k) => k === 'chamberMax' && p.enclosure !== 'active' ? true : s[k] === p[k]);
}

/** Fill fields added after a profile was saved (older versions stored `dryer: boolean`). */
export function normalizeProfile(p: Partial<PrinterProfile> & { dryer?: boolean }): PrinterProfile {
  const out = { ...DEFAULT_PROFILE, ...p } as PrinterProfile & { dryer?: boolean };
  if (p.dryerMax === undefined) out.dryerMax = p.dryer === false ? 0 : 70;
  if (p.chamberMax === undefined) out.chamberMax = p.enclosure === 'active' ? 60 : 0;
  if (!p.printer) out.printer = 'custom';
  // Profiles saved before printers carried their bundled dryer (e.g. H3C with the 85 °C AMS 3H).
  const bundled = printerById[out.printer]?.dryer;
  if (bundled && out.dryerMax < bundled) out.dryerMax = bundled;
  delete out.dryer;
  return out;
}

const ENCL_RANK: Record<Enclosure, number> = { open: 0, passive: 1, active: 2 };

export type LimitKind = 'nozzle' | 'bed' | 'enclosure' | 'chamber' | 'hardened' | 'dryer';
export interface Limit { kind: LimitKind; text: string }

/** Everything about this printer that falls short for the material; empty = printable. */
export function limitsFor(f: Filament, p: PrinterProfile): Limit[] {
  const out: Limit[] = [];
  const n = f.print.nozzle[0], b = f.print.bed[0], ch = f.print.chamber;
  if (n > p.maxNozzle) out.push({ kind: 'nozzle', text: `Needs a hotter nozzle: ${n} °C or more (yours reaches ${p.maxNozzle} °C)` });
  if (b > p.maxBed) out.push({ kind: 'bed', text: `Needs a hotter bed: ${b} °C or more (yours reaches ${p.maxBed} °C)` });
  if (ENCL_RANK[ch.type] > ENCL_RANK[p.enclosure])
    out.push({ kind: 'enclosure', text: ch.type === 'active' ? `Needs a heated chamber${ch.temp ? ` at ${ch.temp[0]} °C or more` : ''}; may warp or split without one` : 'Needs an enclosure; may warp or crack in open air' });
  else if (ch.type === 'active' && ch.temp && p.enclosure === 'active' && p.chamberMax < ch.temp[0])
    out.push({ kind: 'chamber', text: `May not print properly: wants a ${ch.temp[0]} °C chamber (yours reaches ${p.chamberMax} °C)` });
  if (f.print.hardenedNozzle && !p.hardened) out.push({ kind: 'hardened', text: 'Needs a hardened nozzle; the fibers wear out brass quickly' });
  if (f.env.moisture === 'high' || f.env.moisture === 'extreme') {
    const need = f.print.drying.temp;
    if (!p.dryerMax) out.push({ kind: 'dryer', text: `Needs a filament dryer (${need} °C); prints badly when damp` });
    // A dryer within 10 °C still works, just slower.
    else if (p.dryerMax < need - 10) out.push({ kind: 'dryer', text: `Needs a hotter dryer: ${need} °C (yours reaches ${p.dryerMax} °C)` });
  }
  return out;
}

export function constraintsFor(f: Filament, p: PrinterProfile): string[] {
  return limitsFor(f, p).map((l) => l.text);
}

const SHORT: Record<LimitKind, string> = { nozzle: 'nozzle', bed: 'bed', chamber: 'chamber', enclosure: 'enclosure', hardened: 'hardened nozzle', dryer: 'dryer' };
/** One compact line for a table cell, e.g. "Needs hotter nozzle, bed + chamber". */
export function limitSummary(ls: Limit[]): string {
  const hot = ls.filter((l) => l.kind === 'nozzle' || l.kind === 'bed' || l.kind === 'chamber' || l.kind === 'dryer').map((l) => SHORT[l.kind]);
  const other = ls.filter((l) => l.kind === 'enclosure' || l.kind === 'hardened').map((l) =>
    l.kind === 'enclosure' ? (l.text.startsWith('Needs a heated') ? 'heated chamber' : 'enclosure') : SHORT[l.kind]);
  const join = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} + ${xs.at(-1)}` : xs[0] ?? '');
  const parts = [hot.length ? `hotter ${join(hot)}` : '', other.length ? join(other) : ''].filter(Boolean);
  return `Needs ${parts.join(' · ')}`;
}

/** Soft warnings: printable, but expect slower drying or a cooler chamber than ideal. */
export function cautionsFor(f: Filament, p: PrinterProfile): string[] {
  const out: string[] = [];
  const need = f.print.drying.temp;
  if (p.dryerMax && p.dryerMax < need && p.dryerMax >= need - 10) out.push(`Your dryer tops out at ${p.dryerMax}°C; this wants ${need}°C, so dry longer`);
  return out;
}
