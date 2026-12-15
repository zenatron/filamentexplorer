import type { Sheet, Estimable } from './sources';
/** [min, typical, max] — generic values span published datasheets for printed XY specimens. */
export type Range = [min: number, typ: number, max: number];
export type MinMax = [min: number, max: number];

export type Family =
  | 'pla'
  | 'polyester'
  | 'styrene'
  | 'polyamide'
  | 'polycarbonate'
  | 'elastomer'
  | 'polyolefin'
  | 'specialty'
  | 'superpolymer'
  | 'support'
  | 'metal';

/** Properties that change how a material is printed or what it is for, beyond the numbers. */
export type Trait =
  | 'foaming' // foams in the nozzle: temperature sets density
  | 'special-bed' // won't stick to standard plates
  | 'sinter' // green part must be debound and sintered
  | 'brittle' // the strand snaps in tight bends (AMS, long Bowden tubes)
  | 'esd' // static-dissipative
  | 'conductive' // electrically conductive
  | 'flame-retardant' // self-extinguishing, UL 94 V-0 class
  | 'soluble'; // dissolves away (water or limonene)

export type Enclosure = 'open' | 'passive' | 'active';
export type Moisture = 'low' | 'medium' | 'high' | 'extreme';
export type Hazard = 'low' | 'moderate' | 'high' | 'extreme';

/** 1–10 editorial judgments. Shown as EDITORIAL in the UI, never as measurements. */
export interface Ratings {
  layerAdhesion: number;
  creep: number;
  uv: number;
  chemical: number;
  difficulty: number;
  warping: number;
}

export interface BrandDatum {
  brand: string;
  product: string;
  tensileXY?: number;
  hdt?: number;
  standard?: string;
  url: string;
}

export interface Alternative {
  id: string;
  kind: 'easier' | 'cheaper' | 'upgrade' | 'sidegrade';
  note: string;
}

export interface Filament {
  id: string;
  code: string;
  name: string;
  chemicalName: string;
  family: Family;
  morphology: 'amorphous' | 'semi-crystalline' | 'elastomeric' | 'water-soluble' | 'metal-filled';
  /** Trade names and other words people search for (PLA+, Ultem, Nylon…). */
  aliases?: string[];
  traits?: Trait[];
  /** Shore hardness for flexibles, as sold (e.g. '95A', '64D'). */
  shore?: string;
  summary: string;
  pros: string[];
  cons: string[];
  bestUseCases: string[];
  avoidFor: string[];

  mech: {
    tensileXY: Range; // MPa
    tensileZ: Range | null; // MPa
    flexModulus: Range; // MPa
    elongation: Range; // %
    izod: Range | null; // kJ/m², notched Charpy (ISO 179) or Izod (ISO 180); null = no break
  };
  thermal: {
    hdt: Range | null; // °C @ 0.45 MPa; null = not meaningful (elastomers)
    tg: number; // °C
    maxUse: number; // °C continuous
  };
  print: {
    nozzle: MinMax;
    bed: MinMax;
    chamber: { type: Enclosure; temp?: MinMax };
    hardenedNozzle: boolean;
    directDrive: boolean;
    drying: { temp: number; hours: number };
    annealing: { recommended: boolean; note?: string };
  };
  env: {
    cost: MinMax; // USD/kg
    density: number; // g/cm³
    moisture: Moisture;
    fumes: { level: Hazard; note: string };
  };
  ratings: Ratings;
  alternatives: Alternative[];
  brands?: BrandDatum[];
  /** draft = representative values, not yet checked against datasheets; sourced = see `sources`. */
  dataStatus: 'draft' | 'reviewed' | 'sourced';
  /** Manufacturer datasheets the ranges are computed from (src/data/sources.ts). */
  sources?: Sheet[];
  /** Fields no cited sheet reports, so they are still estimates. */
  estimated?: Estimable[];
}

export const FAMILIES: Record<Family, { label: string; short: string }> = {
  pla: { label: 'Polylactides', short: 'PLA' },
  polyester: { label: 'Polyesters', short: 'PET' },
  styrene: { label: 'Styrenes', short: 'STY' },
  polyamide: { label: 'Polyamides', short: 'PA' },
  polycarbonate: { label: 'Polycarbonates', short: 'PC' },
  elastomer: { label: 'Elastomers', short: 'TPE' },
  polyolefin: { label: 'Polyolefins', short: 'PO' },
  specialty: { label: 'Specialty', short: 'SPC' },
  superpolymer: { label: 'High-performance', short: 'HPP' },
  support: { label: 'Supports', short: 'SUP' },
  metal: { label: 'Sinterable metals', short: 'MTL' },
};
