/** Plain-language explanations for every property shown in the app. */
export type Better = 'high' | 'low' | 'neither';
export interface Help { title: string; text: string; better: Better; betterNote?: string }

export const HELP: Record<string, Help> = {
  strength: {
    title: 'Strength (XY)',
    text: 'How hard you can pull on a printed part, along its layers, before it breaks. Tensile strength per ISO 527.',
    better: 'high',
  },
  strengthZ: {
    title: 'Strength (Z)',
    text: 'The same pull test, but across the layers. This is where most prints fail, so it often matters more than the XY number.',
    better: 'high',
  },
  stiffness: {
    title: 'Stiffness',
    text: 'How much a part resists bending under load (flexural modulus). Stiff parts hold their shape. Low stiffness means flexible or rubbery.',
    better: 'neither',
    betterNote: 'Higher for brackets and frames; lower when you want flex.',
  },
  elongation: {
    title: 'Elongation at break',
    text: 'How far the material stretches before it snaps, as a percentage of its length. High values mean it bends and deforms instead of shattering. They usually come with lower stiffness.',
    better: 'neither',
    betterNote: 'A trade-off: higher is more forgiving and ductile, lower is more rigid and brittle.',
  },
  toughness: {
    title: 'Toughness',
    text: 'Energy a notched sample absorbs before breaking when struck: notched Charpy (ISO 179) or Izod (ISO 180) impact, which give similar kJ/m² figures. “No break” means the sample bent instead of snapping.',
    better: 'high',
  },
  heat: {
    title: 'Heat resistance',
    text: 'Heat deflection temperature (HDT, ISO 75 at 0.45 MPa): the point where a test bar starts to sag under a light load. Keep parts well below it. This is not the glass transition (Tg), which is listed separately on each datasheet.',
    better: 'high',
  },
  maxUse: {
    title: 'Max use temperature',
    text: 'A rough ceiling for parts that stay warm for a long time without much load. Lower than heat deflection for most rigid plastics.',
    better: 'high',
  },
  cost: {
    title: 'Cost',
    text: 'Typical street price per kilogram for a generic spool. Brand and color move this a lot.',
    better: 'low',
  },
  density: {
    title: 'Density',
    text: 'Weight per volume. The same part weighs more in a denser material, and a 1 kg spool prints fewer parts.',
    better: 'neither',
    betterNote: 'Lower means lighter parts and more parts per spool; higher can be wanted for heft.',
  },
  difficulty: {
    title: 'Print difficulty',
    text: 'An editorial 1–10 judgment of how hard the material is to print well: temperatures, warping, moisture, stringing and tuning.',
    better: 'low',
  },
  nozzle: {
    title: 'Nozzle temperature',
    text: 'The hot-end temperature range the material prints at. Your printer must reach the low end at least.',
    better: 'low',
    betterNote: 'Lower is easier on hardware; it says nothing about part quality.',
  },
  bed: {
    title: 'Bed temperature',
    text: 'Build-plate temperature that keeps the first layers stuck and limits warping.',
    better: 'low',
    betterNote: 'Lower is easier to reach; it says nothing about part quality.',
  },
  shore: { title: 'Shore hardness', text: 'How hard a flexible feels, measured by how far a needle sinks in. The A scale runs soft (60A, a gummy bear) to firm (98A, a shopping-cart wheel); the D scale continues from there (64D, 75D: a hard hat). Softer grades are harder to feed.', better: 'neither' },
  tg: {
    title: 'Glass transition (Tg)',
    text: 'Where the plastic changes from glassy to rubbery. Amorphous plastics such as ABS, PC and PETG sag close to their Tg, so HDT sits just below it. Semi-crystalline plastics such as nylon, PP and PEEK keep their crystals above Tg, so their HDT can be far higher, often after annealing.',
    better: 'neither',
    betterNote: 'Context only. Use heat resistance to judge parts.',
  },
  drying: {
    title: 'Drying',
    text: 'Temperature and time to drive absorbed water out of the spool before printing. Wet filament pops, strings and prints weak.',
    better: 'neither',
  },
  chamber: {
    title: 'Chamber',
    text: 'Whether the printer needs an enclosure, or an actively heated chamber, to stop warping and layer splitting.',
    better: 'neither',
  },
  uv: { title: 'UV resistance', text: 'How well color and strength survive sunlight over months to years. Editorial 1–10 rating.', better: 'high' },
  chemical: { title: 'Chemical resistance', text: 'Resistance to fuels, oils, solvents and cleaners. Editorial 1–10 rating.', better: 'high' },
  creep: { title: 'Creep resistance', text: 'How well a part holds its shape under a constant load over weeks, like a shelf bracket or a clamp. Editorial 1–10 rating.', better: 'high' },
  layerAdhesion: { title: 'Layer adhesion', text: 'How well layers fuse together, which sets strength across layers. Editorial 1–10 rating.', better: 'high' },
  warping: { title: 'Warping', text: 'How strongly corners lift and parts curl as they cool. Editorial 1–10 rating.', better: 'low' },
};

export const BETTER_LABEL: Record<Better, string> = {
  high: 'Higher is better',
  low: 'Lower is better',
  neither: 'Neither: it depends on the part',
};

/** Order and grouping for the Properties legend. */
export const LEGEND: { group: string; keys: string[] }[] = [
  { group: 'Mechanical', keys: ['strength', 'strengthZ', 'stiffness', 'elongation', 'toughness'] },
  { group: 'Thermal', keys: ['heat', 'tg', 'maxUse'] },
  { group: 'Printing', keys: ['nozzle', 'bed', 'chamber', 'drying', 'difficulty'] },
  { group: 'Practical', keys: ['cost', 'density'] },
];
export const LEGEND_SHORT: Record<string, string> = {
  strength: 'Pull force before breaking, along layers', strengthZ: 'Same, across layers, where prints usually fail',
  stiffness: 'Resistance to bending', elongation: 'Stretch before snapping', toughness: 'Impact energy absorbed',
  heat: 'HDT: where parts start to sag (not Tg)', tg: 'Glassy-to-rubbery transition', maxUse: 'Long-term warm-use ceiling',
  nozzle: 'Hot-end range', bed: 'Plate temperature', chamber: 'Enclosure or heated chamber need', drying: 'Dry-before-printing temperature',
  difficulty: 'Editorial 1–10 ease rating', cost: 'Street price per kg', density: 'Weight per volume',
};
