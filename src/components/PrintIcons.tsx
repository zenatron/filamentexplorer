import { Wind, Droplets, Flame, Box, Gem, Spline, ThermometerSun, Bubbles, Layers2, Factory, Zap, Cable, ShieldCheck, GlassWater, Magnet, Radiation, Heater, Cog, createLucideIcon, type LucideIcon } from 'lucide-react';
import type { Trait } from '../data/types';

/** A part whose ends curl up off the bed. Lucide has no warping glyph. */
const Warp = createLucideIcon('warp', [
  ['path', { d: 'M3 11.5h8.5c3 0 5.3-1.8 6.7-5', key: 'top' }],
  ['path', { d: 'M3 15.5h9c3.6 0 6.3-2.2 8-6', key: 'under' }],
  ['path', { d: 'M18.2 6.5l1.8 3M3 11.5v4', key: 'ends' }],
  ['path', { d: 'M2 20h20', key: 'bed' }],
]);

/** A filament strand (cylinder) sheared through on a diagonal, the halves slipped apart. Lucide has no glyph for brittle filament. */
const Snap = createLucideIcon('snap', [
  ['path', { d: 'M7 4.5v7.4l8-2.8V4.5', key: 'top' }],
  ['ellipse', { cx: '11', cy: '4.5', rx: '4', ry: '1.5', key: 'cap' }],
  ['path', { d: 'M9 15.6l8-2.8v6.6a4 1.5 0 0 1-8 0z', key: 'bottom' }],
]);

const has = (f: Filament, t: Trait) => !!f.traits?.includes(t);

/** Warping rating at or above which a material gets the warp icon. */
export const WARP_AT = 6;
import type { Filament } from '../data/types';

/** GHS06-style pictogram (acute toxicity). Fixed black-on-white like the real label, in both themes. */
export function ToxicMark({ size = 16 }: { size?: number }) {
  return (
    <svg className="ghs" width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <path d="M12 1.6 22.4 12 12 22.4 1.6 12Z" fill="#fff" stroke="#d1261b" strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M12 6.2c-2.5 0-4.2 1.7-4.2 4 0 1.3.6 2.3 1.5 2.9v1.5h5.4v-1.5c.9-.6 1.5-1.6 1.5-2.9 0-2.3-1.7-4-4.2-4Z" fill="#111" />
      <circle cx="10.4" cy="10.3" r="1" fill="#fff" /><circle cx="13.6" cy="10.3" r="1" fill="#fff" />
      <path d="m8.6 15.6 6.8 2.6m0-2.6-6.8 2.6" stroke="#111" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export interface PrintIcon {
  id: string;
  /** Not a printing requirement: shown on the datasheet, not in table rows. */
  optional?: boolean;
  /** What the material is for (ESD, flame-retardant…), not what printing it needs. Listed after the requirements. */
  feature?: boolean;
  /** Lucide icon, or null for the GHS mark. */
  Icon: LucideIcon | null;
  word: string;
  legend: string;
  /** Extra words the search box matches to suggest this property as a filter. */
  keywords: string;
  test: (f: Filament) => boolean;
  title: (f: Filament) => string;
}

/**
 * Every printing symbol, in display order. Each has its own hue (CSS --pi-<id>) tied to
 * what it stands for: water blue, heat orange, gas green. Amber stays reserved for
 * "your printer can't", red for the toxic pictogram.
 */
export const PRINT_ICONS: PrintIcon[] = [
  { id: 'toxic', Icon: null, word: 'Toxic fumes', keywords: 'toxic fumes hazard poison styrene formaldehyde', legend: 'Fumes are hazardous. Print with extraction or a sealed, filtered enclosure, away from people and pets.',
    test: (f) => f.env.fumes.level === 'high' || f.env.fumes.level === 'extreme', title: (f) => `Toxic fumes: ${f.env.fumes.note}` },
  { id: 'fumes', Icon: Wind, word: 'Ventilate', keywords: 'ventilate fumes voc smell odor', legend: 'Noticeable fumes or VOCs. Ventilate the room or use a filtered enclosure.',
    test: (f) => f.env.fumes.level === 'moderate', title: (f) => `Ventilate: ${f.env.fumes.note}` },
  { id: 'dry', Icon: Droplets, word: 'Dry first', keywords: 'dry drying hygroscopic moisture wet dryer', legend: 'Hygroscopic: Dry the spool before printing and keep it sealed.',
    test: (f) => f.env.moisture === 'high' || f.env.moisture === 'extreme', title: (f) => `Very hygroscopic: Dry ${f.print.drying.temp} °C for ${f.print.drying.hours} h before printing` },
  { id: 'chamber', Icon: Flame, word: 'Heated chamber', keywords: 'heated chamber hot chamber', legend: 'Needs an actively heated chamber to stop warping and layer splits.',
    test: (f) => f.print.chamber.type === 'active', title: (f) => `Needs a heated chamber${f.print.chamber.temp ? ` (${f.print.chamber.temp[0]}–${f.print.chamber.temp[1]} °C)` : ''}` },
  { id: 'enclosure', Icon: Box, word: 'Enclosure', keywords: 'enclosure enclosed cover draft', legend: 'Needs an enclosure (unheated is fine) to keep drafts off the part.',
    test: (f) => f.print.chamber.type === 'passive', title: () => 'Needs an enclosure' },
  { id: 'warp', Icon: Warp, word: 'Warps', keywords: 'warp warping curl lift shrink', legend: 'Corners lift and large flat parts curl. Use a brim, a well-prepared bed and an enclosure, and keep drafts off the print.',
    test: (f) => f.ratings.warping >= WARP_AT, title: (f) => `Warps (${f.ratings.warping}/10): brim, enclosure, no drafts` },
  { id: 'abrasive', Icon: Gem, word: 'Abrasive', keywords: 'abrasive hardened nozzle steel ruby fiber filled carbon glass', legend: 'Filled with fiber or particles that wear brass. Use a hardened-steel or ruby nozzle.',
    test: (f) => f.print.hardenedNozzle, title: () => 'Abrasive: needs a hardened nozzle' },
  { id: 'flex', Icon: Spline, word: 'Flexible', keywords: 'flexible direct drive soft rubber bowden', legend: 'Soft and stretchy. Use a direct-drive extruder and print slowly; Bowden setups jam.',
    test: (f) => f.print.directDrive, title: () => 'Flexible: direct-drive extruder recommended' },
  { id: 'foam', Icon: Bubbles, word: 'Foams', keywords: 'foam foaming lightweight aero', legend: 'Foams in the nozzle: hotter prints come out lighter and weaker. Lower the flow to match, and expect stringing.',
    test: (f) => has(f, 'foaming'), title: () => 'Foams: temperature sets density, calibrate flow' },
  { id: 'bed', Icon: Layers2, word: 'Special bed', keywords: 'bed adhesion pp tape plate stick special bed', legend: 'Won’t stick to standard plates. Use PP tape, a PP or garolite sheet, or the maker’s adhesive.',
    test: (f) => has(f, 'special-bed'), title: () => 'Needs a special bed surface (PP tape, PP sheet or dedicated glue)' },
  { id: 'brittle', Icon: Snap, word: 'Brittle strand', keywords: 'brittle snap ams bowden breaks strand', legend: 'The filament snaps in tight bends. Feed it from an external spool on a short, gentle path, not through an AMS or a long Bowden tube.',
    test: (f) => has(f, 'brittle'), title: () => 'Brittle strand: external spool, short gentle path' },
  { id: 'sinter', Icon: Factory, word: 'Sinter after', keywords: 'sinter sintering furnace debind metal steel', legend: 'Prints a “green” part that must be debound and sintered in a furnace, usually by a service. It shrinks about 16–20%.',
    test: (f) => has(f, 'sinter'), title: () => 'Must be debound and sintered after printing (shrinks ~16–20%)' },
  { id: 'esd', feature: true, Icon: Zap, word: 'ESD-safe', keywords: 'esd static antistatic dissipative electronics', legend: 'Static-dissipative: bleeds off charge slowly instead of sparking. Safe around sensitive electronics.',
    test: (f) => has(f, 'esd'), title: () => 'ESD-safe: static-dissipative' },
  { id: 'conductive', feature: true, Icon: Cable, word: 'Conductive', keywords: 'conductive electric electrical circuit touch sensor', legend: 'Conducts electricity. Carbon-filled plastics have high resistance (touch sensors, low current); sintered metals conduct like solid steel.',
    test: (f) => has(f, 'conductive'), title: (f) => (f.family === 'metal' ? 'Conductive once sintered, like solid stainless steel' : 'Electrically conductive (high resistance)') },
  { id: 'fr', feature: true, Icon: ShieldCheck, word: 'Flame-retardant', keywords: 'flame fire retardant v0 v-0 ul94 self extinguishing', legend: 'Self-extinguishing (UL 94 V-0 class). Check the exact grade’s certificate if you need compliance.',
    test: (f) => has(f, 'flame-retardant'), title: () => 'Flame-retardant: self-extinguishing (UL 94 V-0 class)' },
  { id: 'soluble', feature: true, Icon: GlassWater, word: 'Dissolves', keywords: 'soluble dissolve dissolvable water limonene support', legend: 'Dissolves away after printing: PVA and BVOH in water, HIPS in limonene. Used as removable support.',
    test: (f) => has(f, 'soluble'), title: (f) => (f.id === 'hips' ? 'Dissolves in limonene' : f.id === 'alkali-support' ? 'Dissolves in a warm caustic bath' : f.family === 'support' ? 'Dissolves in water' : 'Part of it dissolves in water') },
  { id: 'slide', feature: true, Icon: Cog, word: 'Self-lubricating', keywords: 'low friction slippery self lubricating bearing bushing gear wear tribo ptfe teflon', legend: 'Made for sliding parts such as bushings, gears and slides. Runs without oil and wears slowly.',
    test: (f) => has(f, 'low-friction'), title: () => 'Self-lubricating or wear-resistant: for bushings, gears and slides' },
  { id: 'thermal', feature: true, Icon: Heater, word: 'Conducts heat', keywords: 'thermally conductive heat sink heatsink cooling', legend: 'Moves heat far better than ordinary plastic, mostly along the print lines. Still well below metal.',
    test: (f) => has(f, 'thermal'), title: () => 'Thermally conductive' },
  { id: 'magnetic', feature: true, Icon: Magnet, word: 'Magnetic', keywords: 'magnetic magnet iron ferrite metal detectable detector', legend: 'Attracted to magnets, or picked up by metal detectors. It is not a magnet itself.',
    test: (f) => has(f, 'magnetic'), title: () => 'Attracted to magnets or metal-detectable' },
  { id: 'shield', feature: true, Icon: Radiation, word: 'Blocks radiation', keywords: 'radiation shielding x-ray xray gamma neutron tungsten lead', legend: 'Attenuates X-rays, gamma rays or neutrons. How much depends on thickness and filler, so measure before relying on it.',
    test: (f) => has(f, 'shielding'), title: () => 'Attenuates X-rays, gamma or neutrons' },
  { id: 'anneal', optional: true, Icon: ThermometerSun, word: 'Can anneal', keywords: 'anneal annealing bake oven', legend: 'Optional: baking the finished part raises its heat resistance and stiffness.',
    test: (f) => f.print.annealing.recommended, title: (f) => `Can be annealed${f.print.annealing.note ? `: ${f.print.annealing.note}` : ''}` },
];

export function PrintGlyph({ icon, size = 14 }: { icon: PrintIcon; size?: number }) {
  return icon.Icon ? <icon.Icon size={size} aria-hidden /> : <ToxicMark size={size + 2} />;
}

/** Small, labeled warnings: icon + word, never color alone. */
export function Hazards({ f, words = false, size = 14, optional = false }: { f: Filament; words?: boolean; size?: number; optional?: boolean }) {
  return (
    <span className="hzs">
      {PRINT_ICONS.filter((i) => i.test(f) && (optional || !i.optional)).map((i) => (
        <span key={i.id} className="hz" data-pi={i.id} title={i.title(f)} aria-label={i.word}>
          <PrintGlyph icon={i} size={size} />{words && i.word}
        </span>
      ))}
    </span>
  );
}
