import type { Filament } from './types';

/**
 * Post-processing guidance per material. Annealing ranges quote the manufacturer sheets
 * named in `source`; steps with no source are general shop practice, worded conservatively.
 */
export interface PostStep {
  kind: 'anneal' | 'smooth' | 'support' | 'finish' | 'caution';
  title: string;
  text: string;
  source?: { label: string; url: string };
}

const BAMBU_PLA = { label: 'Bambu PLA Basic TDS', url: 'https://store.bblcdn.com/s6/default/998fb7f07b4a42cd8b1291385043f4c0/Bambu_PLA_Basic_Technical_Data_Sheet_bf3411ce-be39-4db7-9669-1b4671d2196b.pdf' };
const BAMBU_ABS = { label: 'Bambu ABS TDS', url: 'https://store.bblcdn.com/s7/default/23b4cf2b83d5470bb96d19970b5f3ae8/Bambu_ABS_Technical_Data_Sheet_V3.pdf' };
const BAMBU_ASA = { label: 'Bambu ASA TDS', url: 'https://wiki.bambulab.com/filament-acc/abs-asa-pc/6eaf4c432d1d4014a1975e55a55ed00b.pdf' };
const BAMBU_ABSGF = { label: 'Bambu ABS-GF TDS', url: 'https://wiki.bambulab.com/filament-acc/absgf-pa6gf/2450f3fe0251448c91c5a191b7cb6a1e.pdf' };
const BAMBU_PC = { label: 'Bambu PC TDS', url: 'https://store.bblcdn.eu/s8/default/ab03007d58814bc28a08145719b552de/Bambu_PC_Technical_Data_Sheet.pdf' };
const BAMBU_PETCF = { label: 'Bambu PET-CF TDS', url: 'https://cdn.shopify.com/s/files/1/0224/5205/files/Bambu_PET-CF_Technical_Data_Sheet.pdf' };
const BAMBU_PAHT = { label: 'Bambu PAHT-CF TDS', url: 'https://cdn.shopify.com/s/files/1/0380/5149/files/Bambu_PAHT-CF_Technical_Data_Sheet.pdf' };
const BAMBU_PA6GF = { label: 'Bambu PA6-GF TDS', url: 'https://www.additive-x.com/shop/mpattachments/file/viewonline/id/886/product_id/2694' };
const BAMBU_PPACF = { label: 'Bambu PPA-CF TDS', url: 'https://www.additive-x.com/shop/mpattachments/file/viewonline/id/916/product_id/2729' };
const BAMBU_PPSCF = { label: 'Bambu PPS-CF TDS', url: 'https://www.additive-x.com/shop/mpattachments/file/viewonline/id/918/product_id/2730' };
const FIBERON = { label: 'Polymaker Fiberon comparison', url: 'https://fiberon.polymaker.com/material-comparison/' };
const PM_TABLE = { label: 'Polymaker technical data at a glance', url: 'https://wiki.polymaker.com/polymaker-products/polymaker-filaments/technical-data-at-a-glance' };
const POLYSMOOTH = { label: 'Polymaker PolySmooth', url: 'https://polymaker.com/wp-content/tech-docs/PolySmooth_PIS_EN_V1.1.pdf' };

/** Shown once above the steps whenever a material has an annealing step. */
export const ANNEAL_HOWTO = {
  steps: [
    'Use a forced-air (convection) oven that holds an even temperature. Keep parts away from the heating element; microwaves and most kitchen ovens overshoot.',
    'Start cold, bring the part up to temperature, hold for the time given, then switch off and let it cool inside the oven.',
    'Expect a little shrinkage in X–Y and some growth in Z. Pack thin or tall parts in fine salt or sand, and anneal a test piece before a real one.',
  ],
  source: { label: 'Bambu Lab TDS annealing notes', url: BAMBU_PC.url },
};

const CF_DUST: PostStep = { kind: 'caution', title: 'Sanding dust', text: 'Sanding or cutting fiber-filled parts releases fine carbon or glass dust. Wear a P2/N95 mask or better and wet-sand where you can.' };
const PLA_FINISH: PostStep = { kind: 'finish', title: 'Finishing', text: 'Acetone and isopropyl alcohol barely touch PLA, so there is no easy vapor smoothing. Sand (wet, 220 up to 600 grit or finer), then use filler primer and paint, or brush on a two-part epoxy coat for gloss.' };
const PLA_ANNEAL = (extra = ''): PostStep => ({ kind: 'anneal', title: 'Stress relief', source: BAMBU_PLA,
  text: `Bambu suggests 50–60 °C for 6–12 h, which relaxes printing stress without distorting the part.${extra}` });
const ACETONE = (what: string, extra = ''): PostStep => ({ kind: 'smooth', title: 'Acetone vapor smoothing',
  text: `Acetone vapor melts the surface of ${what} into a glossy skin that hides layer lines. Hang the part in a closed container with acetone-soaked paper towels, check every few minutes, then let it harden for a day. Acetone is highly flammable: no heat or flames, and work with ventilation.${extra}` });
const NO_SOLVENT: PostStep = { kind: 'finish', title: 'Finishing', text: 'No household solvent smooths it; it resists acetone and isopropyl alcohol. Sand and use a plastic primer before paint. A quick pass with a heat gun clears stringing wisps.' };
const FLEX_FINISH: PostStep = { kind: 'finish', title: 'Finishing', text: 'Sanding only fuzzes the surface and there is no practical solvent smoothing. Trim strings with a sharp blade or a brief pass of a heat gun. Rigid paints crack when the part flexes, so use flexible coatings.' };
const POLYOLEFIN: PostStep = { kind: 'finish', title: 'Gluing and paint', text: 'Its low surface energy rejects most glues and paints. Use a polyolefin primer or flame-treat the surface first, or join parts by plastic welding.' };
const NYLON_DYE: PostStep = { kind: 'finish', title: 'Dyeing', text: 'Unfilled nylon takes acid dyes in hot water, coloring the surface evenly. Heat-set inserts hold very well in nylon.' };

const POST: Record<string, PostStep[]> = {
  pla: [PLA_ANNEAL(' Going to 80–100 °C crystallizes the PLA and raises its heat resistance a lot, but parts shrink and warp by 2–5%.'), PLA_FINISH],
  'tough-pla': [PLA_ANNEAL(), PLA_FINISH],
  'hs-pla': [PLA_ANNEAL(), PLA_FINISH],
  'matte-pla': [PLA_FINISH],
  'silk-pla': [{ kind: 'finish', title: 'Finishing', text: 'Sanding removes the silky sheen, so leave show faces as printed. Like all PLA, it shrugs off acetone and isopropyl alcohol.' }],
  'wood-pla': [{ kind: 'finish', title: 'Finishing', text: 'Sands like soft wood and takes wood stain and oil, which hides layer lines. Sand lightly: the surface is only fiber-rich for a fraction of a millimeter.' }],
  'metal-pla': [{ kind: 'finish', title: 'Polishing', text: 'Rub with steel wool or buff with a rotary tool and metal polish to bring the metal filler to a shine. Copper and bronze fills patina over time like the real metal.' }],
  pvb: [{ kind: 'smooth', title: 'Alcohol smoothing', source: POLYSMOOTH,
    text: 'PVB dissolves in isopropyl alcohol and ethanol, so a brief alcohol mist or vapor bath gives a glossy, near-clear surface. That is the main reason to print it. Alcohol vapor is flammable: ventilate and keep away from flames.' }],
  pmma: [{ kind: 'finish', title: 'Polishing', text: 'Wet-sand through progressively finer grits and buff with plastic polish to bring back clarity.' }],
  pcl: [{ kind: 'finish', title: 'Reshaping', text: 'PCL softens in hot water around 60 °C, so printed parts can be bent and reshaped by hand, then set as they cool.' }],
  petg: [NO_SOLVENT],
  pctg: [NO_SOLVENT],
  pet: [NO_SOLVENT],
  'cf-petg': [NO_SOLVENT, CF_DUST],
  'pet-cf': [
    { kind: 'anneal', title: 'Anneal for heat resistance', source: BAMBU_PETCF,
      text: 'Bambu suggests 80–140 °C for 6–12 h; Polymaker uses 120 °C for 10 h; Siraya Tech 90–100 °C for 4–6 h. Siraya measures HDT rising from 87 °C as printed to 176 °C annealed.' },
    CF_DUST,
  ],
  'pet-gf': [{ kind: 'anneal', title: 'Anneal for heat resistance', source: PM_TABLE, text: 'Polymaker anneals its PET-GF test parts before measuring HDT; the high end of the HDT range assumes annealed parts.' }, CF_DUST],
  abs: [ACETONE('ABS', ' Acetone with dissolved ABS scraps also makes a slurry that welds ABS parts together.'), { kind: 'anneal', title: 'Stress relief', source: BAMBU_ABS, text: 'Bambu suggests 80–90 °C for 6–12 h to relax printing stress.' }],
  asa: [ACETONE('ASA'), { kind: 'anneal', title: 'Stress relief', source: BAMBU_ASA, text: 'Bambu suggests 80–90 °C for 6–12 h to relax printing stress.' }],
  'abs-gf': [ACETONE('ABS-GF', ' The glass fibers stay on the surface, so the finish is satin rather than glossy.'), { kind: 'anneal', title: 'Stress relief', source: BAMBU_ABSGF, text: 'Bambu suggests 80–90 °C for 6–12 h.' }, CF_DUST],
  'asa-gf': [ACETONE('ASA-GF', ' The glass fibers stay on the surface, so the finish is satin rather than glossy.'), CF_DUST],
  hips: [{ kind: 'support', title: 'Dissolving in limonene', text: 'HIPS dissolves in d-limonene, which is why it is used as soluble support under ABS: soak the print until the HIPS is gone, often overnight. Limonene also smooths the surface of HIPS parts.' }],
  pc: [{ kind: 'anneal', title: 'Stress relief', source: BAMBU_PC, text: 'Bambu suggests 85–100 °C for 6–12 h to relax printing stress, which reduces cracking around screws and inserts.' },
    { kind: 'finish', title: 'Finishing', text: 'The solvents that smooth PC, such as dichloromethane, are too hazardous for home use. Sand and polish instead.' }],
  'pc-cf': [CF_DUST],
  'pc-pbt': [{ kind: 'finish', title: 'Finishing', text: 'Sand and use a plastic primer before paint. Its chemical resistance means solvents do little.' }],
  pa6: [NYLON_DYE],
  pa12: [NYLON_DYE],
  'pa6-cf': [
    { kind: 'anneal', title: 'Anneal for stiffness at heat', source: FIBERON, text: 'Polymaker anneals its PA6-CF at 100 °C for 16 h. Anneal dry parts; annealing raises crystallinity and stiffness at temperature.' },
    CF_DUST,
  ],
  'pa6-gf': [
    { kind: 'anneal', title: 'Anneal for stiffness at heat', source: BAMBU_PA6GF, text: 'Bambu suggests 80–130 °C for 6–12 h; Polymaker uses 100 °C for 16 h.' },
    CF_DUST,
  ],
  'pa12-cf': [{ kind: 'anneal', title: 'Anneal for stiffness at heat', source: FIBERON, text: 'Polymaker anneals its PA12-CF at 100 °C for 16 h.' }, CF_DUST],
  'paht-cf': [{ kind: 'anneal', title: 'Anneal for stiffness at heat', source: BAMBU_PAHT, text: 'Bambu suggests 80–130 °C for 5–12 h.' }, CF_DUST],
  'ppa-cf': [
    { kind: 'anneal', title: 'Anneal to reach full HDT', source: BAMBU_PPACF, text: 'Bambu suggests 120–140 °C for 6–12 h. It matters: Siraya Tech measures HDT rising from 85 °C as printed to 192 °C annealed.' },
    CF_DUST,
  ],
  'ppa-gf': [{ kind: 'anneal', title: 'Anneal to reach full HDT', text: 'Like PPA-CF, printed parts are largely amorphous until annealed; the HDT shown assumes annealed parts. Follow your spool’s sheet for temperature and time.' }, CF_DUST],
  pps: [{ kind: 'anneal', title: 'Anneal to crystallize', text: 'Printed PPS is largely amorphous. Annealing at 120–150 °C for about 4 h crystallizes it; the top of the HDT range assumes it.' }],
  'pps-cf': [{ kind: 'anneal', title: 'Anneal to crystallize', source: BAMBU_PPSCF, text: 'Bambu suggests 180–220 °C for 6–12 h; Polymaker uses 125 °C for 16 h. The HDT shown assumes annealed parts.' }, CF_DUST],
  peek: [{ kind: 'anneal', title: 'Anneal to crystallize', text: 'A stepped anneal up to about 200 °C crystallizes PEEK. The top of the HDT range and the 250 °C use rating assume crystallized parts.' }],
  'cf-peek': [{ kind: 'anneal', title: 'Anneal to crystallize', text: 'A stepped anneal up to about 200 °C. The top of the HDT range assumes it.' }, CF_DUST],
  'tpu-95a': [FLEX_FINISH], 'tpu-85a': [FLEX_FINISH], 'tpu-64d': [FLEX_FINISH], tpe: [FLEX_FINISH], sebs: [FLEX_FINISH], obc: [FLEX_FINISH],
  pp: [POLYOLEFIN], 'pp-gf': [POLYOLEFIN, CF_DUST], hdpe: [POLYOLEFIN],
  pom: [{ kind: 'finish', title: 'Gluing', text: 'Almost nothing bonds to POM. Design for screws, clips or press fits. It sands and machines cleanly to a slick finish.' }],
  pvdf: [{ kind: 'finish', title: 'Gluing', text: 'Chemically inert, so adhesives barely hold. Join parts mechanically or by welding.' }],
  pva: [{ kind: 'support', title: 'Dissolving supports', text: 'Soak in water; warm water (about 40 °C) and stirring speed it up. Change the water as it turns syrupy, then rinse and dry the part.' }],
  bvoh: [{ kind: 'support', title: 'Dissolving supports', text: 'Dissolves in plain water, usually faster than PVA. Rinse and dry the part afterwards.' }],
  breakaway: [{ kind: 'support', title: 'Removing supports', text: 'Peels away from the part by hand. Use flush cutters or pliers in tight pockets.' }],
};

export function postFor(f: Filament): PostStep[] {
  return POST[f.id] ?? (f.print.annealing.note ? [{ kind: 'anneal', title: 'Annealing', text: f.print.annealing.note }] : []);
}
