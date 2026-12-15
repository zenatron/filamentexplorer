import type { Filament, MinMax, Range } from './types';

/**
 * Manufacturer datasheet values, copied as published, for printed test specimens unless noted.
 * A number is the reported typical value; [value, sd] keeps the ± the sheet gives.
 * Ranges shown in the app are computed from these in applySources(), never typed by hand:
 * min/max span every cited value (± its spread), typ is the median of the cited values.
 * Fields no sheet reports keep the earlier estimate and are listed in `estimated`.
 */
type V = number | [number, number];

export interface Sheet {
  by: string;
  product: string;
  url: string;
  /** Anything a reader needs to compare like with like. */
  note?: string;
  tensileXY?: V;
  tensileZ?: V;
  /** Flexural (bending) modulus, MPa. */
  flexModulus?: V;
  /** Elongation at break, XY, %. */
  elongation?: V;
  /** Notched impact, kJ/m², XY. Charpy (ISO 179) unless impactTest says Izod. */
  impact?: V;
  impactTest?: 'charpy' | 'izod';
  /** HDT at 0.45 MPa, °C. */
  hdt?: number;
  tg?: number;
  density?: number;
  nozzle?: MinMax;
  bed?: MinMax;
  /** Drying temperature °C and hours. */
  dry?: [number, number];
}

const BAMBU = 'Bambu Lab';
const PM = 'Polymaker';
const SIR = 'Siraya Tech';
const SIR_NOTE = 'Siraya does not say how specimens were made; its Charpy figures are not marked notched, so impact is not used.';

const PR = 'Prusament';
const PM_TABLE = 'https://wiki.polymaker.com/polymaker-products/polymaker-filaments/technical-data-at-a-glance';
const PM_NOTE = 'Polymaker summary table: XY tensile, XY notched Charpy, HDT 0.45 MPa, density only.';
const PM_ANNEALED = 'Polymaker summary table, annealed specimens: XY tensile, XY notched Charpy, HDT 0.45 MPa, density only.';
const PR_NOTE = 'Horizontal specimens; tensile is yield strength, impact is edgewise notched Charpy. Prusament reports no Z tensile.';

export const SOURCES: Record<string, Sheet[]> = {
  pla: [
    { by: BAMBU, product: 'PLA Basic TDS V3.0', url: 'https://store.bblcdn.com/s6/default/998fb7f07b4a42cd8b1291385043f4c0/Bambu_PLA_Basic_Technical_Data_Sheet_bf3411ce-be39-4db7-9669-1b4671d2196b.pdf',
      tensileXY: [35, 4], tensileZ: [31, 3], flexModulus: [2750, 160], elongation: [12.2, 1.8], impact: [7.9, 1.2], hdt: 57, tg: 60, density: 1.24, nozzle: [190, 230], bed: [35, 45], dry: [50, 8] },
    { by: PM, product: 'PolyLite PLA', url: PM_TABLE, note: PM_NOTE, tensileXY: 52.3, impact: 3.3, hdt: 60, density: 1.17 },
    { by: PR, product: 'Prusament PLA TDS 1.1', url: 'https://www.prusa3d.com/file/808277/prusament-pla-technical-data-sheet.pdf', note: PR_NOTE,
      tensileXY: [51, 3], flexModulus: [3100, 100], hdt: 55, density: 1.24, nozzle: [200, 220], bed: [40, 60] },
  ],
  'tough-pla': [
    { by: BAMBU, product: 'PLA Tough+ TDS V3.0', url: 'https://store.bblcdn.com/s1/default/788ce5d74ab94508a6e3fcfee11159a5/Bambu_PLA_Tough_Technical_Data_Sheet.pdf',
      tensileXY: [34.9, 1], tensileZ: [20.9, 1], flexModulus: [2140, 80], elongation: [5.1, 0.6], impact: [72.3, 6.1], hdt: 61, tg: 61, density: 1.21, nozzle: [220, 250], bed: [35, 65], dry: [55, 8] },
    { by: PM, product: 'PolyLite PLA Pro', url: PM_TABLE, note: PM_NOTE, tensileXY: 49.8, impact: 17.1, hdt: 59, density: 1.23 },
  ],
  'hs-pla': [
    { by: PM, product: 'PolySonic PLA', url: PM_TABLE, note: PM_NOTE, tensileXY: 46, impact: 5, hdt: 53, density: 1.23 },
  ],
  'matte-pla': [
    { by: BAMBU, product: 'PLA Matte TDS V2.0', url: 'https://www.additive-x.com/shop/mpattachments/file/viewonline/id/513/product_id/2261', note: 'Copy of the Bambu sheet hosted by a reseller.',
      tensileXY: [32, 3], tensileZ: [25, 2], flexModulus: [2360, 250], elongation: [32.8, 4.3], impact: [6.3, 1.5], hdt: 58, tg: 61, density: 1.31, nozzle: [190, 230], bed: [35, 45] },
    { by: PM, product: 'Panchroma PLA Matte', url: PM_TABLE, note: PM_NOTE, tensileXY: 23.2, impact: 10, density: 1.37 },
  ],
  'silk-pla': [
    { by: BAMBU, product: 'PLA Silk TDS V3.0', url: 'https://cdn.shopify.com/s/files/1/0584/7236/6216/files/Bambu_PLA_Silk_Dual_Color_Technical_Data_Sheet.pdf',
      tensileXY: [27, 4], tensileZ: [18, 4], flexModulus: [2370, 150], elongation: [3.5, 0.6], impact: [8.2, 0.5], hdt: 53, tg: 57, density: 1.32, nozzle: [210, 240], bed: [35, 45], dry: [55, 8] },
    { by: PM, product: 'Panchroma PLA Silk', url: PM_TABLE, note: PM_NOTE, tensileXY: 41.1, impact: 13.8, density: 1.24 },
  ],
  'wood-pla': [
    { by: BAMBU, product: 'PLA Wood TDS V1.0', url: 'https://cdn.shopify.com/s/files/1/0584/7236/6216/files/Bambus_PLA_Wood_Technical_Data_Sheet_f0077fb2-f58a-4dee-bd33-6c71dd43b8da.pdf',
      tensileXY: [26, 5], tensileZ: [15, 4], flexModulus: [2780, 120], elongation: [15.3, 3.1], impact: [6.3, 2.2], hdt: 60, tg: 54, density: 1.21, nozzle: [190, 240], bed: [35, 45], dry: [55, 8] },
  ],
  pvb: [
    { by: PR, product: 'Prusament PVB TDS 1.1', url: 'https://prusament.com/wp-content/uploads/2022/10/PVB_Prusament_TDS_2021_10_EN.pdf', note: PR_NOTE,
      tensileXY: [50, 5], flexModulus: [2200, 100], impact: [7, 1], hdt: 63, density: 1.1, nozzle: [205, 225], bed: [70, 80], dry: [60, 4] },
  ],
  petg: [
    { by: BAMBU, product: 'PETG HF TDS V1.0', url: 'https://store.bblcdn.com/3a230e260a3a47c2b0db0156e07eef91.pdf',
      tensileXY: [34, 4], tensileZ: [23, 4], flexModulus: [2050, 120], elongation: [8.6, 1.2], impact: [6.2, 1.8], hdt: 69, tg: 66, density: 1.28, nozzle: [230, 260], bed: [65, 75], dry: [65, 8] },
    { by: PM, product: 'PolyLite PETG', url: PM_TABLE, note: PM_NOTE, tensileXY: 50.8, impact: 2.6, hdt: 78, density: 1.25 },
    { by: PR, product: 'Prusament PETG TDS 1.1', url: 'https://www.prusa3d.com/file/3464616/prusament-petg-technical-data-sheet.pdf', note: PR_NOTE,
      tensileXY: [47, 2], flexModulus: [1700, 100], impact: [6, 1], hdt: 68, density: 1.27, nozzle: [240, 260], bed: [70, 90] },
  ],
  pctg: [
    { by: 'Essentium', product: 'PCTG-Z TDS', url: 'https://nexa3d.com/wp-content/uploads/2024/07/TDS-Essentium-PCTG-Z.pdf', note: 'Flat (XY) tensile; Z is the upright (ZX) specimen. Impact is notched Izod (ISO 180).',
      tensileXY: [45, 0.5], tensileZ: [33.3, 7.3], flexModulus: [1720, 30], impact: [7, 0.6], impactTest: 'izod', hdt: 76, tg: 76, nozzle: [250, 270], bed: [70, 80] },
  ],
  'cf-petg': [
    { by: BAMBU, product: 'PETG-CF TDS V2.0', url: 'https://cdn.shopify.com/s/files/1/0380/5149/files/Bambu_PETG-CF_Technical_Data_Sheet.pdf',
      tensileXY: [59, 4], tensileZ: [38, 3], flexModulus: [2890, 130], elongation: [10.4, 0.6], impact: [15.7, 1.6], hdt: 74, tg: 68, density: 1.25, nozzle: [240, 270], bed: [65, 75], dry: [65, 8] },
    { by: PM, product: 'Fiberon PETG-rCF08', url: PM_TABLE, note: PM_NOTE, tensileXY: 59.8, impact: 4, hdt: 68.6, density: 1.3 },
  ],
  abs: [
    { by: BAMBU, product: 'ABS TDS V3.0', url: 'https://store.bblcdn.com/s7/default/23b4cf2b83d5470bb96d19970b5f3ae8/Bambu_ABS_Technical_Data_Sheet_V3.pdf',
      tensileXY: [33, 3], tensileZ: [28, 2], flexModulus: [1880, 110], elongation: [10.5, 1], impact: [21.5, 2.2], hdt: 87, density: 1.05, nozzle: [240, 270], bed: [80, 100], dry: [80, 8] },
    { by: PM, product: 'PolyLite ABS', url: PM_TABLE, note: PM_NOTE, tensileXY: 33.4, impact: 18, hdt: 100, density: 1.04 },
  ],
  'abs-gf': [
    { by: BAMBU, product: 'ABS-GF TDS V1.0', url: 'https://wiki.bambulab.com/filament-acc/absgf-pa6gf/2450f3fe0251448c91c5a191b7cb6a1e.pdf',
      tensileXY: [36, 3], tensileZ: [29, 3], flexModulus: [2860, 130], elongation: [6.3, 1.2], impact: [4.2, 1.1], hdt: 99, density: 1.08, nozzle: [240, 280], bed: [80, 100], dry: [80, 8] },
    { by: SIR, product: 'Fibreheart ABS-GF TDS', url: 'https://siraya.tech/pages/fibreheart-abs-gf-filament-tds', note: `HDT listed as 93/97 °C for Method A/B; 97 °C is taken as the 0.45 MPa value. ${SIR_NOTE}`,
      tensileXY: [44, 3], flexModulus: 2705, elongation: 3, hdt: 97, tg: 101, density: 1.08, nozzle: [250, 270], bed: [100, 110], dry: [65, 4] },
  ],
  asa: [
    { by: BAMBU, product: 'ASA TDS V3.0', url: 'https://wiki.bambulab.com/filament-acc/abs-asa-pc/6eaf4c432d1d4014a1975e55a55ed00b.pdf',
      tensileXY: [37, 3], tensileZ: [31, 4], flexModulus: [1920, 130], elongation: [9.2, 1.4], impact: [19.6, 1.8], hdt: 100, density: 1.05, nozzle: [240, 270], bed: [80, 100], dry: [80, 8] },
    { by: PM, product: 'Polymaker ASA', url: PM_TABLE, note: PM_NOTE, tensileXY: 43.8, impact: 10.3, hdt: 103, density: 1.13 },
  ],
  pc: [
    { by: BAMBU, product: 'PC TDS V3.0', url: 'https://store.bblcdn.eu/s8/default/ab03007d58814bc28a08145719b552de/Bambu_PC_Technical_Data_Sheet.pdf',
      tensileXY: [55, 4], tensileZ: [34, 3], flexModulus: [2310, 70], elongation: [3.8, 0.3], impact: [7.5, 1.3], hdt: 112, tg: 145, density: 1.2, nozzle: [260, 280], bed: [90, 110], dry: [80, 8] },
    { by: PM, product: 'PolyLite PC', url: PM_TABLE, note: PM_NOTE, tensileXY: 69.1, impact: 4.1, hdt: 111, density: 1.19 },
    { by: PR, product: 'Prusament PC Blend TDS 1.1', url: 'https://www.prusa3d.com/file/690443/technical-data-sheet-prusament_pcblend.pdf', note: PR_NOTE,
      tensileXY: [63, 1], flexModulus: [2100, 100], impact: [12, 1], hdt: 113, density: 1.22, nozzle: [265, 285], bed: [100, 120] },
  ],
  'pc-cf': [
    { by: PR, product: 'Prusament PC Blend Carbon Fiber TDS 2.0', url: 'https://www.prusa3d.com/file/1150061/technical-data-sheet.pdf', note: PR_NOTE,
      tensileXY: [64, 3], flexModulus: [3500, 200], impact: [12, 1], hdt: 114, density: 1.22, nozzle: [275, 295], bed: [100, 120] },
  ],
  'pet-cf': [
    { by: BAMBU, product: 'PET-CF TDS V3.0', url: 'https://cdn.shopify.com/s/files/1/0224/5205/files/Bambu_PET-CF_Technical_Data_Sheet.pdf', note: 'Specimens annealed before testing.',
      tensileXY: [74, 6], tensileZ: [35, 5], flexModulus: [5320, 270], elongation: [4.5, 1.2], impact: [8.6, 0.5], hdt: 205, tg: 75, density: 1.29, nozzle: [260, 290], bed: [80, 100], dry: [80, 8] },
    { by: PM, product: 'Fiberon PET-CF17', url: PM_TABLE, note: PM_ANNEALED, tensileXY: 65.9, impact: 5.1, hdt: 147.5, density: 1.34 },
    { by: SIR, product: 'Fibreheart PET-CF TDS', url: 'https://siraya.tech/pages/siraya-tech-fibreheart-pet-cf-tds', note: `Annealed column (HDT 87 °C as printed); Z tensile is as printed. ${SIR_NOTE}`,
      tensileXY: 73, tensileZ: 35, flexModulus: 5900, elongation: 1.5, hdt: 176, tg: 80, density: 1.3, nozzle: [280, 320], bed: [70, 90], dry: [90, 4] },
  ],
  'pet-gf': [
    { by: PM, product: 'Fiberon PET-GF15', url: PM_TABLE, note: PM_ANNEALED, tensileXY: 59.9, impact: 8.7, hdt: 133.7, density: 1.43 },
  ],
  'pa6-cf': [
    { by: PM, product: 'PolyMide PA6-CF TDS V5.2', url: 'https://cdn.shopify.com/s/files/1/0548/7299/7945/files/PolyMide_PA6_CF_TDS_V5.2.pdf', note: 'Dry specimens. The same sheet gives lower values after moisture conditioning.',
      tensileXY: [105, 5], tensileZ: [67.7, 4.7], flexModulus: [8339, 369], elongation: [3, 0.3], impact: [13.34, 0.5], hdt: 215, tg: 74.2, density: 1.17, nozzle: [280, 300] },
    { by: PM, product: 'Fiberon PA6-CF20', url: PM_TABLE, note: PM_ANNEALED, tensileXY: 109.3, impact: 11, hdt: 215, density: 1.17 },
  ],
  'pa6-gf': [
    { by: BAMBU, product: 'PA6-GF TDS V1.0', url: 'https://www.additive-x.com/shop/mpattachments/file/viewonline/id/886/product_id/2694', note: 'Copy of the Bambu sheet hosted by a reseller.',
      tensileXY: [75, 6], tensileZ: [27, 5], flexModulus: [3670, 140], elongation: [3.9, 0.8], impact: [7.2, 2.3], hdt: 182, tg: 67, density: 1.14, nozzle: [260, 290], bed: [80, 100], dry: [80, 8] },
    { by: PM, product: 'PolyMide PA6-GF TDS V5.1', url: 'https://cdn.shopify.com/s/files/1/0548/7299/7945/files/PolyMide_PA6_GF_TDS_V5.1.pdf', note: 'Dry specimens.',
      tensileXY: [84.5, 2.1], tensileZ: [61.4, 3.9], flexModulus: [4637, 293], elongation: [3.4, 0.3], impact: [16.5, 1.5], hdt: 191, tg: 70.4, density: 1.2, nozzle: [280, 300] },
  ],
  'pa12-cf': [
    { by: PM, product: 'Fiberon PA12-CF10', url: PM_TABLE, note: PM_ANNEALED, tensileXY: 77.4, impact: 9.9, hdt: 131, density: 1.06 },
  ],
  'paht-cf': [
    { by: BAMBU, product: 'PAHT-CF TDS V2.0', url: 'https://cdn.shopify.com/s/files/1/0380/5149/files/Bambu_PAHT-CF_Technical_Data_Sheet.pdf', note: 'Specimens annealed and dried before testing.',
      tensileXY: [88, 7], tensileZ: [64, 3], flexModulus: [4120, 290], elongation: [10.4, 0.7], impact: [22.8, 1.8], hdt: 194, tg: 70, density: 1.06, nozzle: [260, 290], bed: [80, 100] },
  ],
  'ppa-cf': [
    { by: BAMBU, product: 'PPA-CF TDS V1.0', url: 'https://www.additive-x.com/shop/mpattachments/file/viewonline/id/916/product_id/2729', note: 'Copy of the Bambu sheet hosted by a reseller. Specimens annealed and dried.',
      tensileXY: [168, 4], tensileZ: [57, 5], flexModulus: [9860, 480], elongation: [3.2, 0.4], impact: [6.5, 2.3], hdt: 227, tg: 85, density: 1.25, nozzle: [280, 310], bed: [100, 120], dry: [100, 8] },
    { by: SIR, product: 'Fibreheart PPA-CF TDS (15% CF)', url: 'https://siraya.tech/pages/siraya-tech-fibreheart-paht-cf-ppa-based-tds', note: `Annealed column, orientation not stated (HDT 85 °C as printed). ${SIR_NOTE}`,
      tensileXY: 98, flexModulus: 7350, elongation: 1.6, hdt: 192, tg: 80, density: 1.2, nozzle: [300, 320], bed: [70, 90], dry: [100, 4] },
    { by: SIR, product: 'Fibreheart PPA-CF Core TDS (25% CF)', url: 'https://siraya.tech/pages/siraya-tech-fibreheart-ppa-cf-core-tds', note: `Annealed column, orientation not stated (HDT 97 °C as printed). ${SIR_NOTE}`,
      tensileXY: 121, flexModulus: 9510, elongation: 1.6, hdt: 199, tg: 80, density: 1.23, nozzle: [280, 320], bed: [80, 80], dry: [80, 4] },
  ],
  'pps-cf': [
    { by: BAMBU, product: 'PPS-CF TDS V1.0', url: 'https://www.additive-x.com/shop/mpattachments/file/viewonline/id/918/product_id/2730', note: 'Copy of the Bambu sheet hosted by a reseller. Specimens annealed.',
      tensileXY: [87, 5], tensileZ: [24, 3], flexModulus: [7160, 280], elongation: [1.2, 0.4], impact: [6.2, 1.6], hdt: 264, tg: 100, density: 1.26, nozzle: [310, 340], bed: [100, 120], dry: [100, 8] },
    { by: PM, product: 'Fiberon PPS-CF10', url: PM_TABLE, note: PM_ANNEALED, tensileXY: 59.4, impact: 5.3, hdt: 252.5, density: 1.29 },
  ],
  'tpu-95a': [
    { by: BAMBU, product: 'TPU 95A TDS V3.0', url: 'https://cdn.shopify.com/s/files/1/0645/5876/0155/files/Bambu_TPU_95A_Technical_Data_Sheet.pdf',
      tensileXY: [29.6, 0.6], tensileZ: [23.2, 0.5], density: 1.2, nozzle: [220, 240], bed: [30, 35], dry: [70, 8] },
    { by: PM, product: 'PolyFlex TPU95-HF TDS V5.5', url: 'https://polymaker.com/wp-content/uploads/TDS_Polymaker_PolyFlex-TPU95-HF_V5.5_2025-12-29_EN.pdf', note: 'Tensile per ISO 37 (rubber).',
      tensileXY: [26.6, 0.6], elongation: [495.8, 16.2], density: 1.16, nozzle: [200, 230], bed: [25, 50], dry: [70, 8] },
    { by: SIR, product: 'Fibreheart Flex TPU 95A TDS', url: 'https://siraya.tech/pages/siraya-tech-fibreheart-flex-tpu-95a-tds', note: 'XY tensile and elongation. Specimen preparation not stated.',
      tensileXY: [32, 3], elongation: 500, density: 1.16, nozzle: [200, 230], bed: [20, 50], dry: [50, 4] },
    { by: 'NinjaTek', product: 'Cheetah 95A technical specifications', url: 'https://ninjatek.com/support/technical-specs/', note: 'Ultimate tensile, ASTM D638. The comparison table does not say whether specimens were printed.',
      tensileXY: 39, elongation: 580, density: 1.22, nozzle: [225, 250] },
  ],
  'tpu-64d': [
    { by: 'BASF Forward AM', product: 'Ultrafuse TPU 64D TDS v1.1', url: 'https://cdn.shopify.com/s/files/1/0264/8791/4555/files/Ultrafuse_TPU_64D_TDS_EN_v1.1.pdf', note: 'XY values; the upright (ZX) specimen is far weaker (19 MPa, 115 %).',
      tensileXY: 37, tensileZ: 19, elongation: 399, impact: 115, tg: -26, density: 1.157, nozzle: [230, 255], bed: [40, 60], dry: [70, 5] },
    { by: SIR, product: 'Flex TPU 64D TDS', url: 'https://siraya.tech/pages/flex-tpu-64d-filament-tds', note: 'Orientation and specimen preparation not stated.',
      tensileXY: 39, elongation: 395, density: 1.23, nozzle: [240, 270], bed: [45, 45], dry: [50, 4] },
  ],
  'tpu-85a': [
    { by: SIR, product: 'Fibreheart Flex TPU 85A TDS', url: 'https://siraya.tech/pages/siraya-tech-fibreheart-flex-tpu-85a-tds', note: 'XY tensile and elongation. Specimen preparation not stated.',
      tensileXY: [24, 3], elongation: 580, density: 1.16, nozzle: [200, 225], bed: [20, 50], dry: [50, 4] },
    { by: 'NinjaTek', product: 'NinjaFlex 85A technical specifications', url: 'https://ninjatek.com/support/technical-specs/', note: 'Ultimate tensile, ASTM D638. The comparison table does not say whether specimens were printed.',
      tensileXY: 25.5, elongation: 660, density: 1.19, nozzle: [225, 250] },
  ],
  peek: [
    { by: 'Victrex', product: 'VICTREX AM 450 filament TDS', url: 'https://www.victrex.com/-/media/downloads/datasheets/tds-am-450-fil.pdf', note: 'Printed tensile given as a range (XY 60–80, ZX 20–85 MPa); modulus and impact are injection molded, so not used.',
      tensileXY: [70, 10], tensileZ: [52.5, 32.5], density: 1.3, dry: [120, 5] },
    { by: 'Zortrax', product: 'Z-PEEK TDS', url: 'https://cdn.shopify.com/s/files/1/1339/4265/files/Z-PEEK_Technical_Data_Sheet_eng.pdf',
      tensileXY: 100, flexModulus: 2700, tg: 143, density: 1.3 },
  ],
  'pei-1010': [
    { by: 'Stratasys', product: 'ULTEM 1010 resin MDS 0524a', url: 'https://prod-cms.stratasys.com/contentassets/cf5233651e104c96a9298560bc831e5a/mds_fdm_ultem-1010-resin_0524a.pdf',
      note: 'On-edge (XZ) and upright (ZX) specimens, ASTM. Notched Izod 26.6 J/m converted at 10.16 mm to 2.6 kJ/m².',
      tensileXY: [79.2, 4.9], tensileZ: [28.2, 8.8], flexModulus: [2910, 49], elongation: [4, 0.42], impact: [2.6, 0.3], impactTest: 'izod', hdt: 214, tg: 209, density: 1.29 },
  ],
  // ── Coverage pass, Dec 2026 ──
  'pla-cf': [
    { by: PM, product: 'PolyLite PLA-CF TDS V5.4', url: 'https://cdn.shopify.com/s/files/1/0548/7299/7945/files/PolyLite_PLA-CF_TDS_EN_V5.4.pdf?v=1731948953',
      note: 'Read from the Polymaker wiki copy of the sheet. Printed at 230 °C, 100% infill; ISO 527/178/179, HDT ISO 75 at 0.45 MPa.',
      tensileXY: [31.2, 0.7], tensileZ: [15.1, 0.7], flexModulus: 3380, elongation: 13.2, impact: [5.5, 0.2], hdt: 54, tg: 62, density: 1.29, nozzle: [190, 230], bed: [25, 60], dry: [55, 6] },
  ],
  'lw-pla': [
    { by: PM, product: 'PolyLite LW-PLA TDS V7.0', url: 'https://cdn.shopify.com/s/files/1/0548/7299/7945/files/PolyLite_LW-PLA_TDS_US_V5.4.pdf?v=1775842318',
      note: 'Foamed specimens at the sheet’s 0.9 g/cm³. Hotter printing foams more and lowers every value. ISO 527/179, HDT ISO 75 at 0.45 MPa.',
      tensileXY: [24.4, 0.3], tensileZ: [20.8, 0.9], flexModulus: [1959, 73], elongation: [8.8, 0.3], impact: [2.4, 0.3], hdt: 54, tg: 59, density: 0.9, nozzle: [190, 210] },
  ],
  'petg-esd': [
    { by: PM, product: 'Fiberon PETG-ESD TDS V1.1', url: 'https://fiberon.polymaker.com/wp-content/uploads/TDS_FIBERON-PETG-ESD_V1.1_EN.pdf',
      note: 'Specimens printed at 290 °C. Surface resistance falls with nozzle temperature: about 10⁷ Ω at 250 °C, 10⁵ Ω at 270 °C, under 10⁴ Ω at 290 °C. UL 94 HB.',
      tensileXY: [36.1, 0.9], tensileZ: 20.7, flexModulus: [1651, 141], elongation: [7.3, 0.7], impact: [5.7, 0.5], hdt: 76, tg: 77, density: 1.24, nozzle: [250, 290], bed: [70, 80], dry: [65, 3] },
  ],
  'abs-esd': [
    { by: 'Stratasys', product: 'ABS-ESD7 MDS 1026a', url: 'https://www.stratasys.com/siteassets/materials/materials-catalog/fdm-materials/abs-esd7/mds_fdm_absesd7_1026a.pdf?v=4ab4da',
      note: 'Fortus-printed, 0.25 mm layers. Tensile is on-edge (XZ) yield, Z is upright (ZX) break. Surface resistance 10⁴–10⁹ Ω.',
      tensileXY: [33.3, 0.7], tensileZ: [23.2, 0.3], elongation: [2.4, 0.2], hdt: 105, tg: 106, density: 1.07 },
  ],
  'pc-abs': [
    { by: PM, product: 'Polymaker PC-ABS TDS V5.4', url: 'https://cdn.shopify.com/s/files/1/0548/7299/7945/files/Polymaker_PC_ABS_TDS_EN_V5.4.pdf?v=1731958089',
      note: 'Read from the Polymaker wiki copy. Printed at 260 °C with a 90 °C chamber; ISO 527/178/179, HDT ISO 75 at 0.45 MPa.',
      tensileXY: [39.9, 1], tensileZ: [22.9, 1.2], flexModulus: 2081, elongation: 4.2, impact: [25.8, 1.3], hdt: 112, tg: 109, density: 1.1, nozzle: [250, 270], bed: [90, 105], dry: [75, 6] },
    { by: 'Stratasys', product: 'PC-ABS MDS 0823a', url: 'https://www.stratasys.com/siteassets/materials/materials-catalog/fdm-materials/pc-abs/pc-abs-redesign/mds_fdm_pc-abs_0823a.pdf?v=48d8a5',
      note: 'Fortus-printed. Tensile is on-edge (XZ) yield, Z is upright (ZX) break; HDT is the flat (XY) value at 66 psi.',
      tensileXY: [36.5, 0.7], tensileZ: [25.9, 1.6], elongation: [4.7, 0.8], hdt: 118, tg: 105, density: 1.1 },
  ],
  'pc-fr': [
    { by: PM, product: 'PolyMax PC-FR TDS V5.4', url: 'https://cdn.shopify.com/s/files/1/0548/7299/7945/files/PolyMax_PC_FR_TDS_EN_V5.4.pdf?v=1731958090',
      note: 'Discontinued by Polymaker; values kept as reference. Read from the wiki copy. UL 94 V-0. Printed at 260 °C with a 90 °C chamber; ISO 527/178/179/75.',
      tensileXY: [67, 4.5], tensileZ: [46, 4.8], flexModulus: 2518, elongation: [3.5, 0.7], impact: 11.7, hdt: 110, tg: 115, density: 1.2, nozzle: [250, 270], bed: [90, 105], dry: [75, 6] },
  ],
  pa6: [
    { by: PM, product: 'PolyMide CoPA TDS V5.4', url: 'https://cdn.shopify.com/s/files/1/0548/7299/7945/files/PolyMide_CoPA_TDS_V5.4.pdf?v=1731960892',
      note: 'PA6/66 copolymer. Dry, annealed (80 °C, 6 h) specimens; wet values drop to 34 MPa tensile. ISO 527/178/179/75.',
      tensileXY: [78, 0.7], tensileZ: [45.8, 1.5], flexModulus: 2510, elongation: 12.7, impact: 6.9, hdt: 111, tg: 66, density: 1.12, nozzle: [250, 270], bed: [25, 50], dry: [100, 8] },
  ],
  'pa11-cf': [
    { by: PR, product: 'Prusament PA11 Carbon Fiber TDS 1.0', url: 'https://prusament.com/wp-content/uploads/2022/08/TDS_PA11CFB.pdf', note: PR_NOTE,
      tensileXY: [42, 1], flexModulus: [3000, 100], impact: [12, 2], hdt: 192, density: 1.11, nozzle: [280, 290], bed: [100, 120] },
  ],
  'pa612-cf': [
    { by: PM, product: 'Fiberon PA612-CF15', url: PM_TABLE, note: PM_ANNEALED, tensileXY: 91.9, impact: 8.1, hdt: 175, density: 1.03 },
  ],
  'tpu-90a': [
    { by: PM, product: 'PolyFlex TPU90 TDS V5.4', url: 'https://cdn.shopify.com/s/files/1/0548/7299/7945/files/PolyFlex_TPU90_TDS_EN_V5.4.pdf?v=1731956392',
      note: 'Shore 90A. Tensile and elongation per ISO 37 (rubber method), printed specimens.',
      tensileXY: [30.1, 2.4], elongation: 592, density: 1.12, nozzle: [210, 230], bed: [25, 60], dry: [70, 8] },
  ],
  'tpu-75d': [
    { by: 'NinjaTek', product: 'Armadillo 75D technical specifications', url: 'https://ninjatek.com/wp-content/uploads/Armadillo-TDS.pdf',
      note: 'Printed specimens (ASTM D638 type IV, 100% fill). Ultimate tensile; yield is 27 MPa. Impact is notched Izod with the notch cut after printing.',
      tensileXY: 48, elongation: 295, impact: 3, impactTest: 'izod', hdt: 41, tg: -10, density: 1.18, nozzle: [210, 230] },
  ],
  ppsu: [
    { by: 'Stratasys', product: 'PPSF MDS 0618a', url: 'https://www.stratasys.com/contentassets/4a9e5b1984204b84af8c200210dda4aa/mds_fdm_fortusppsf_0618a.pdf?v=4aa41b',
      note: 'Fortus-printed on the long edge (XZ). HDT is only given at 1.82 MPa (189 °C), so it is not used. Notched Izod 59 J/m.',
      tensileXY: 55, flexModulus: 2200, elongation: 3, tg: 230, density: 1.28 },
  ],
  pva: [
    { by: BAMBU, product: 'PVA TDS V1.0', url: 'https://www.additive-x.com/shop/mpattachments/file/viewonline/id/844/product_id/2601', note: 'Print settings and density only; Bambu publishes no mechanical values for PVA.',
      density: 1.27, nozzle: [220, 250], bed: [35, 45], dry: [80, 8] },
  ],
};

export type Estimable = 'tensileXY' | 'tensileZ' | 'flexModulus' | 'elongation' | 'izod' | 'hdt' | 'tg' | 'density';

const val = (v: V) => (Array.isArray(v) ? v[0] : v);
const lo = (v: V) => (Array.isArray(v) ? v[0] - v[1] : v);
const hi = (v: V) => (Array.isArray(v) ? v[0] + v[1] : v);
const sig = (n: number) => (Math.abs(n) >= 20 ? Math.round(n) : Math.round(n * 10) / 10);
function median(xs: number[]) {
  const s = [...xs].sort((a, b) => a - b), m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}
function range(vs: V[]): Range {
  return [sig(Math.max(0, Math.min(...vs.map(lo)))), sig(median(vs.map(val))), sig(Math.max(...vs.map(hi)))];
}

/** Replace estimates with values computed from the cited sheets. */
export function applySources(f: Filament): Filament {
  const sheets = SOURCES[f.id];
  if (!sheets?.length) return { ...f, estimated: [] };
  const pick = <K extends keyof Sheet>(k: K) => sheets.map((s) => s[k]).filter((x): x is NonNullable<Sheet[K]> => x != null);
  const estimated: Estimable[] = [];
  const mech = { ...f.mech };
  const num = (k: 'tensileXY' | 'tensileZ' | 'flexModulus' | 'elongation') => {
    const vs = pick(k) as V[];
    if (vs.length) mech[k] = range(vs) as never;
    else if (mech[k]) estimated.push(k);
  };
  num('tensileXY'); num('tensileZ'); num('flexModulus'); num('elongation');
  const imp = pick('impact') as V[];
  if (imp.length) mech.izod = range(imp);
  else if (mech.izod) estimated.push('izod');

  const thermal = { ...f.thermal };
  const hdts = pick('hdt') as number[];
  if (hdts.length) thermal.hdt = range(hdts);
  else if (thermal.hdt) estimated.push('hdt');
  const tgs = pick('tg') as number[];
  if (tgs.length) thermal.tg = sig(median(tgs));
  else estimated.push('tg');
  // Continuous use stays editorial, but never above what the cited HDT supports.
  if (thermal.hdt && thermal.maxUse > thermal.hdt[0]) thermal.maxUse = Math.floor(thermal.hdt[0] / 5) * 5;

  const env = { ...f.env };
  const dens = pick('density') as number[];
  if (dens.length) env.density = Math.round(median(dens) * 100) / 100;
  else estimated.push('density');

  const print = { ...f.print };
  const noz = pick('nozzle') as MinMax[];
  if (noz.length) print.nozzle = [Math.min(...noz.map((n) => n[0])), Math.max(...noz.map((n) => n[1]))];
  const beds = pick('bed') as MinMax[];
  if (beds.length) print.bed = [Math.min(...beds.map((n) => n[0])), Math.max(...beds.map((n) => n[1]))];
  const dries = pick('dry') as [number, number][];
  if (dries.length) {
    const d = dries.reduce((a, b) => (b[0] < a[0] ? b : a));
    print.drying = { temp: d[0], hours: d[1] };
  }

  return { ...f, mech, thermal, env, print, sources: sheets, estimated, dataStatus: 'sourced' };
}
