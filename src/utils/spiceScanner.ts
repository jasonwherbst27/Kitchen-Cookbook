import { ALL_SPICE_RACK_ITEMS } from '../config';
import { CustomSpiceItem, CustomSpiceKind } from '../types';

export interface PreparedScanPhoto {
  id: string;
  name: string;
  previewUrl: string;
  base64: string;
  mimeType: string;
  width: number;
  height: number;
}

export interface SpiceScanProgress {
  phase: 'preparing' | 'ai_vision' | 'ocr_init' | 'ocr_photo';
  message: string;
  percent?: number;
}

export interface SpiceScanResult {
  method: 'ai_vision' | 'local_ocr';
  matchedBuiltIn: string[];
  customItems: CustomSpiceItem[];
  photoCount: number;
  fallbackReason?: string;
}

export class SpiceScanError extends Error {
  canOfferLocalFallback: boolean;
  constructor(message: string, canOfferLocalFallback = false) {
    super(message);
    this.name = 'SpiceScanError';
    this.canOfferLocalFallback = canOfferLocalFallback;
  }
}

export const MAX_SCAN_PHOTOS = 8;
const MAX_LONG_EDGE_PX = 1400;
const JPEG_QUALITY = 0.86;

export function foldSpiceText(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['’`]/g, "'")
    .replace(/[^a-z0-9'\-\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const BUILT_IN_BY_FOLDED = new Map<string, string>();
for (const item of ALL_SPICE_RACK_ITEMS) {
  BUILT_IN_BY_FOLDED.set(foldSpiceText(item), item);
}

/**
 * Common spice jar, dried chile bag, and pantry label aliases mapped to
 * canonical built-in Spice & Chile Rack entries.
 */
const SPICE_OCR_ALIASES: Record<string, string> = {
  // Herbs
  'dried basil': 'basil',
  'sweet basil': 'basil',
  'basil leaves': 'basil',
  'bay leaves': 'bay leaf',
  'whole bay leaves': 'bay leaf',
  'laurel leaves': 'bay leaf',
  'dried chives': 'chives',
  'chive': 'chives',
  'dried cilantro': 'cilantro',
  'cilantro leaves': 'cilantro',
  'curry leaves': 'curry leaf',
  'dill weed': 'dill',
  'dill seed': 'dill',
  'dillweed': 'dill',
  'dried dill': 'dill',
  'lemon grass': 'lemongrass',
  'dried marjoram': 'marjoram',
  'peppermint': 'mint',
  'spearmint': 'mint',
  'dried mint': 'mint',
  'dried oregano': 'oregano',
  'mexican oregano': 'oregano',
  'greek oregano': 'oregano',
  'mediterranean oregano': 'oregano',
  'oregano leaves': 'oregano',
  'parsley flakes': 'parsley',
  'dried parsley': 'parsley',
  'dried rosemary': 'rosemary',
  'crushed rosemary': 'rosemary',
  'rosemary leaves': 'rosemary',
  'rubbed sage': 'sage',
  'ground sage': 'sage',
  'dried sage': 'sage',
  'summer savory': 'savory',
  'winter savory': 'savory',
  'dried tarragon': 'tarragon',
  'tarragon leaves': 'tarragon',
  'dried thyme': 'thyme',
  'ground thyme': 'thyme',
  'thyme leaves': 'thyme',

  // Warm & Baking
  'ground allspice': 'allspice',
  'whole allspice': 'allspice',
  'all spice': 'allspice',
  'anise seed': 'anise',
  'aniseed': 'anise',
  'caraway seed': 'caraway',
  'caraway seeds': 'caraway',
  'ground cardamom': 'cardamom',
  'green cardamom': 'cardamom',
  'black cardamom': 'cardamom',
  'cardamom pods': 'cardamom',
  'cardamom seed': 'cardamom',
  'ground cinnamon': 'cinnamon',
  'ceylon cinnamon': 'cinnamon',
  'saigon cinnamon': 'cinnamon',
  'cinnamon sticks': 'cinnamon',
  'cassia': 'cinnamon',
  'ground cloves': 'cloves',
  'whole cloves': 'cloves',
  'clove': 'cloves',
  'ground coriander': 'coriander',
  'coriander seed': 'coriander',
  'coriander seeds': 'coriander',
  'fennel seeds': 'fennel seed',
  'whole fennel': 'fennel seed',
  'ground fennel': 'fennel seed',
  'ground ginger': 'ginger',
  'ginger powder': 'ginger',
  'dried ginger': 'ginger',
  'ground mace': 'mace',
  'mahaleb': 'mahlab',
  'ground nutmeg': 'nutmeg',
  'whole nutmeg': 'nutmeg',
  'poppy seeds': 'poppy seed',
  'saffron threads': 'saffron',
  'whole star anise': 'star anise',
  'vanilla extract': 'vanilla',
  'vanilla bean': 'vanilla',
  'vanilla beans': 'vanilla',
  'vanilla paste': 'vanilla',

  // Peppers & Ground Heat
  'aleppo': 'aleppo pepper',
  'aleppo chili': 'aleppo pepper',
  'black peppercorns': 'black pepper',
  'black peppercorn': 'black pepper',
  'cracked black pepper': 'black pepper',
  'ground black pepper': 'black pepper',
  'coarse black pepper': 'black pepper',
  'tellicherry pepper': 'black pepper',
  'cayenne pepper': 'cayenne',
  'ground cayenne': 'cayenne',
  'red cayenne': 'cayenne',
  'chilli powder': 'chili powder',
  'chile powder': 'chili powder',
  'red pepper flakes': 'crushed red pepper',
  'crushed red pepper flakes': 'crushed red pepper',
  'chili flakes': 'crushed red pepper',
  'chilli flakes': 'crushed red pepper',
  'crushed red chilies': 'crushed red pepper',
  'green peppercorns': 'green peppercorn',
  'mustard seeds': 'mustard seed',
  'yellow mustard seed': 'mustard seed',
  'brown mustard seed': 'mustard seed',
  'ground mustard': 'mustard seed',
  'dry mustard': 'mustard seed',
  'mustard powder': 'mustard seed',
  'sweet paprika': 'paprika',
  'hungarian paprika': 'paprika',
  'spanish paprika': 'paprika',
  'pink peppercorns': 'pink peppercorn',
  'smoked sweet paprika': 'smoked paprika',
  'hot smoked paprika': 'smoked paprika',
  'pimenton': 'smoked paprika',
  'urfa': 'urfa biber',
  'isot pepper': 'urfa biber',
  'urfa chili': 'urfa biber',
  'white peppercorns': 'white pepper',
  'ground white pepper': 'white pepper',

  // Mexican & Latin Chiles
  'aji amarillo': 'ají amarillo',
  'ancho': 'ancho chile',
  'ancho chili': 'ancho chile',
  'chiles anchos': 'ancho chile',
  'california chili': 'california chile',
  'cascabel chile': 'cascabel',
  'chile cascabel': 'cascabel',
  'chile arbol': 'chile de árbol',
  'chiles de arbol': 'chile de árbol',
  'arbol chile': 'chile de árbol',
  'arbol chili': 'chile de árbol',
  'chile de arbol': 'chile de árbol',
  'chiltepin chile': 'chiltepin',
  'chipotle powder': 'chipotle',
  'chipotle pepper': 'chipotle',
  'chipotle chili': 'chipotle',
  'chipotles in adobo': 'chipotle',
  'smoked jalapeno': 'chipotle',
  'costeno': 'costeño chile',
  'costeno chile': 'costeño chile',
  'guajillo chile': 'guajillo',
  'guajillo chili': 'guajillo',
  'chiles guajillos': 'guajillo',
  'guero chile': 'güero chile',
  'chile guero': 'güero chile',
  'habanero pepper': 'habanero',
  'habanero powder': 'habanero',
  'jalapeno': 'jalapeño',
  'jalapenos': 'jalapeño',
  'jalapeno pepper': 'jalapeño',
  'manzano': 'manzano chile',
  'morita': 'morita chile',
  'chile morita': 'morita chile',
  'mulato': 'mulato chile',
  'chile mulato': 'mulato chile',
  'new mexico chili': 'new mexico chile',
  'new mexican chile': 'new mexico chile',
  'pasilla chile': 'pasilla',
  'pasilla chili': 'pasilla',
  'chile pasilla': 'pasilla',
  'pasilla negro': 'pasilla',
  'pequin': 'pequin chile',
  'piquin': 'pequin chile',
  'chile pequin': 'pequin chile',
  'poblano pepper': 'poblano',
  'puya': 'puya chile',
  'chile puya': 'puya chile',
  'rocoto pepper': 'rocoto',
  'scotch bonnet pepper': 'scotch bonnet',
  'serrano pepper': 'serrano',
  'tajin': 'tajín',
  'tajin clasico': 'tajín',

  // Asian Hot Peppers & Pastes
  'birds eye chili': "bird's eye chili",
  'bird eye chili': "bird's eye chili",
  'thai chili': "bird's eye chili",
  'thai bird chili': "bird's eye chili",
  'byadgi': 'byadgi chili',
  'cheongyang': 'cheongyang chili',
  'chili oil crisp': 'chili crisp',
  'chilli crisp': 'chili crisp',
  'lao gan ma': 'chili crisp',
  'douban': 'doubanjiang',
  'pixian doubanjiang': 'doubanjiang',
  'broad bean chili paste': 'doubanjiang',
  'erjingtiao': 'erjingtiao chili',
  'facing heaven': 'facing heaven chili',
  'bhut jolokia': 'ghost pepper',
  'ghost chili': 'ghost pepper',
  'korean chili flakes': 'gochugaru',
  'korean red pepper flakes': 'gochugaru',
  'korean chili paste': 'gochujang',
  'guntur': 'guntur chili',
  'ichimi': 'ichimi togarashi',
  'kashmiri mirch': 'kashmiri chili',
  'kashmiri red chili': 'kashmiri chili',
  'kashmiri chilli': 'kashmiri chili',
  'sambal': 'sambal oelek',
  'shichimi': 'shichimi togarashi',
  'togarashi': 'shichimi togarashi',
  'seven spice': 'shichimi togarashi',
  'shishito pepper': 'shishito',
  'sichuan pepper': 'szechuan peppercorn',
  'sichuan peppercorn': 'szechuan peppercorn',
  'sichuan peppercorns': 'szechuan peppercorn',
  'szechwan pepper': 'szechuan peppercorn',
  'szechuan pepper': 'szechuan peppercorn',
  'tien tsin': 'tien tsin chili',

  // Earthy, Savory & Global
  'achiote': 'annatto',
  'annatto seed': 'annatto',
  'hing': 'asafoetida',
  'asafetida': 'asafoetida',
  'celery seeds': 'celery seed',
  'ground cumin': 'cumin',
  'cumin seed': 'cumin',
  'cumin seeds': 'cumin',
  'comino': 'cumin',
  'jeera': 'cumin',
  'fenugreek seed': 'fenugreek',
  'methi': 'fenugreek',
  'granulated garlic': 'garlic powder',
  'garlic granules': 'garlic powder',
  'minced garlic': 'garlic powder',
  'juniper berries': 'juniper berry',
  'culinary lavender': 'lavender',
  'kalonji': 'nigella seed',
  'nigella seeds': 'nigella seed',
  'black onion seed': 'nigella seed',
  'nooch': 'nutritional yeast',
  'granulated onion': 'onion powder',
  'onion granules': 'onion powder',
  'minced onion': 'onion powder',
  'dried onion': 'onion powder',
  'onion flakes': 'onion powder',
  'flaky sea salt': 'sea salt',
  'coarse sea salt': 'sea salt',
  'fine sea salt': 'sea salt',
  'sesame seeds': 'sesame seed',
  'toasted sesame': 'sesame seed',
  'hickory smoked salt': 'smoked salt',
  'applewood smoked salt': 'smoked salt',
  'ground sumac': 'sumac',
  'ground turmeric': 'turmeric',
  'tumeric': 'turmeric',
  'haldi': 'turmeric',

  // Blends & Seasonings
  'cajun': 'cajun seasoning',
  'five spice': 'chinese five-spice',
  'five spice powder': 'chinese five-spice',
  '5 spice': 'chinese five-spice',
  'madras curry': 'curry powder',
  'yellow curry powder': 'curry powder',
  'everything but the bagel': 'everything bagel',
  'everything bagel seasoning': 'everything bagel',
  'herbs de provence': 'herbes de provence',
  'italian herb': 'italian seasoning',
  'italian herbs': 'italian seasoning',
  'lemon pepper seasoning': 'lemon pepper',
  'old bay seasoning': 'old bay',
  'ras el-hanout': 'ras el hanout',
  'taco': 'taco seasoning',
  'zaatar': "za'atar",
  'zatar': "za'atar",
  'za atar': "za'atar",
};

/**
 * Curated common real-world custom spices, blends, and peppers not in the
 * built-in catalog so on-device OCR can still recognize popular jar labels
 * cleanly without false-positive noise.
 */
const RECOGNIZED_CUSTOM_CATALOG: ReadonlyArray<{
  name: string;
  kind: CustomSpiceKind;
  aliases: readonly string[];
}> = [
  { name: 'adobo seasoning', kind: 'spice', aliases: ['adobo seasoning', 'goya adobo', 'adobo'] },
  { name: 'creole seasoning', kind: 'spice', aliases: ['creole seasoning', 'tony chachere', 'tony chacheres'] },
  { name: 'sazón', kind: 'spice', aliases: ['sazon', 'sazon goya'] },
  { name: 'seasoned salt', kind: 'spice', aliases: ['seasoned salt', 'lawrys', 'seasoning salt'] },
  { name: 'montreal steak seasoning', kind: 'spice', aliases: ['montreal steak', 'steak seasoning'] },
  { name: 'jerk seasoning', kind: 'spice', aliases: ['jerk seasoning', 'jamaican jerk'] },
  { name: 'harissa', kind: 'pepper', aliases: ['harissa', 'harissa spice', 'harissa paste'] },
  { name: 'hatch chile', kind: 'pepper', aliases: ['hatch chile', 'hatch chili', 'hatch green chile'] },
  { name: 'carolina reaper', kind: 'pepper', aliases: ['carolina reaper', 'reaper pepper'] },
  { name: 'trinidad scorpion', kind: 'pepper', aliases: ['trinidad scorpion', 'scorpion pepper'] },
  { name: 'fresno chile', kind: 'pepper', aliases: ['fresno chile', 'fresno chili', 'fresno pepper'] },
  { name: 'anaheim chile', kind: 'pepper', aliases: ['anaheim chile', 'anaheim chili', 'anaheim pepper'] },
  { name: 'calabrian chili', kind: 'pepper', aliases: ['calabrian chili', 'calabrian chile', 'calabrian pepper'] },
  { name: 'espelette pepper', kind: 'pepper', aliases: ['espelette', 'piment despelette'] },
  { name: 'peri peri', kind: 'pepper', aliases: ['peri peri', 'piri piri'] },
  { name: 'tajín habanero', kind: 'pepper', aliases: ['tajin habanero'] },
  { name: 'chili lime seasoning', kind: 'spice', aliases: ['chili lime', 'chile lime'] },
  { name: 'fajita seasoning', kind: 'spice', aliases: ['fajita seasoning'] },
  { name: 'ranch seasoning', kind: 'spice', aliases: ['ranch seasoning'] },
  { name: 'greek seasoning', kind: 'spice', aliases: ['greek seasoning', 'cavenders'] },
  { name: 'bbq rub', kind: 'spice', aliases: ['bbq rub', 'barbecue rub', 'grill mates'] },
  { name: 'blackening seasoning', kind: 'spice', aliases: ['blackening seasoning', 'blackened seasoning'] },
  { name: 'baharat', kind: 'spice', aliases: ['baharat'] },
  { name: 'dukkah', kind: 'spice', aliases: ['dukkah', 'dukka'] },
  { name: 'chaat masala', kind: 'spice', aliases: ['chaat masala', 'chat masala'] },
  { name: 'tandoori masala', kind: 'spice', aliases: ['tandoori masala'] },
  { name: 'amchur', kind: 'spice', aliases: ['amchur', 'amchoor', 'mango powder'] },
  { name: 'kasuri methi', kind: 'spice', aliases: ['kasuri methi', 'fenugreek leaves'] },
  { name: 'black garlic powder', kind: 'spice', aliases: ['black garlic'] },
  { name: 'mushroom powder', kind: 'spice', aliases: ['mushroom powder', 'umami seasoning', 'porcini powder'] },
  { name: 'truffle salt', kind: 'spice', aliases: ['truffle salt'] },
  { name: 'pink himalayan salt', kind: 'spice', aliases: ['himalayan salt', 'pink salt', 'himalayan pink'] },
  { name: 'kaffir lime leaf', kind: 'spice', aliases: ['kaffir lime', 'makrut lime'] },
  { name: 'galangal', kind: 'spice', aliases: ['galangal'] },
  { name: 'chimichurri seasoning', kind: 'spice', aliases: ['chimichurri'] },
  { name: 'msg', kind: 'spice', aliases: ['accent seasoning', 'monosodium glutamate', 'ajinomoto'] },
];

function escapeRegex(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function containsWholePhrase(haystack: string, phrase: string): boolean {
  const re = new RegExp(`(?:^|\\s)${escapeRegex(phrase)}(?:\\s|$)`, 'i');
  return re.test(haystack);
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  const la = a.length;
  const lb = b.length;
  if (Math.abs(la - lb) > 2) return 3;
  const prev = new Array<number>(lb + 1);
  const curr = new Array<number>(lb + 1);
  for (let j = 0; j <= lb; j++) prev[j] = j;
  for (let i = 1; i <= la; i++) {
    curr[0] = i;
    for (let j = 1; j <= lb; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= lb; j++) prev[j] = curr[j];
  }
  return prev[lb];
}

/**
 * Matches raw OCR text from spice jars and pepper bags against the built-in
 * Spice & Chile Rack catalog plus common custom spices/peppers.
 */
export function matchOcrTextToSpices(rawText: string): {
  matchedBuiltIn: string[];
  customItems: CustomSpiceItem[];
} {
  const folded = foldSpiceText(rawText);
  if (!folded) {
    return { matchedBuiltIn: [], customItems: [] };
  }

  const matchedBuiltIn = new Set<string>();
  const customByFolded = new Map<string, CustomSpiceItem>();

  // 1. Direct phrase match against all built-in catalog entries
  for (const [foldedName, canonical] of BUILT_IN_BY_FOLDED.entries()) {
    if (containsWholePhrase(folded, foldedName)) {
      matchedBuiltIn.add(canonical);
    }
  }

  // 2. Alias dictionary match against jar/bag label phrasings
  for (const [alias, canonical] of Object.entries(SPICE_OCR_ALIASES)) {
    if (containsWholePhrase(folded, alias)) {
      matchedBuiltIn.add(canonical);
    }
  }

  // 3. Careful fuzzy single-token & bigram match for OCR typos (e.g. "TURMERlC", "OREGAN0")
  const tokens = folded.split(' ').filter((t) => t.length >= 4);
  const candidates: string[] = [...tokens];
  for (let i = 0; i < tokens.length - 1; i++) {
    candidates.push(`${tokens[i]} ${tokens[i + 1]}`);
  }

  for (const cand of candidates) {
    if (cand.length < 5) continue;
    const maxDist = cand.length >= 8 ? 2 : 1;
    for (const [foldedName, canonical] of BUILT_IN_BY_FOLDED.entries()) {
      if (matchedBuiltIn.has(canonical)) continue;
      if (foldedName.length < 5) continue;
      if (Math.abs(foldedName.length - cand.length) > maxDist) continue;
      if (levenshtein(cand, foldedName) <= maxDist) {
        matchedBuiltIn.add(canonical);
        break;
      }
    }
  }

  // 4. Match curated custom spices & peppers not in the built-in catalog
  for (const entry of RECOGNIZED_CUSTOM_CATALOG) {
    const hit = entry.aliases.some((alias) =>
      containsWholePhrase(folded, foldSpiceText(alias)),
    );
    if (hit) {
      const key = foldSpiceText(entry.name);
      if (!BUILT_IN_BY_FOLDED.has(key) && !customByFolded.has(key)) {
        customByFolded.set(key, { name: entry.name, kind: entry.kind });
      }
    }
  }

  return {
    matchedBuiltIn: Array.from(matchedBuiltIn).sort((a, b) =>
      a.localeCompare(b),
    ),
    customItems: Array.from(customByFolded.values()).sort((a, b) =>
      a.name.localeCompare(b.name),
    ),
  };
}

function loadImageElement(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode image file.'));
    img.src = url;
  });
}

/**
 * Downscales a camera or gallery photo to at most 1400px on the long edge
 * as a clean JPEG for fast upload and crisp OCR readability.
 */
export async function preparePhotoForScan(
  file: File,
): Promise<PreparedScanPhoto> {
  const sourceUrl = URL.createObjectURL(file);
  try {
    const img = await loadImageElement(sourceUrl);
    const naturalW = img.naturalWidth || img.width || 1;
    const naturalH = img.naturalHeight || img.height || 1;
    const longEdge = Math.max(naturalW, naturalH);
    const scale = longEdge > MAX_LONG_EDGE_PX ? MAX_LONG_EDGE_PX / longEdge : 1;
    const targetW = Math.max(1, Math.round(naturalW * scale));
    const targetH = Math.max(1, Math.round(naturalH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Browser canvas is unavailable for image processing.');
    }
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const dataUrl = canvas.toDataURL('image/jpeg', JPEG_QUALITY);
    const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;

    const previewBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', 0.8),
    );
    const previewUrl = previewBlob
      ? URL.createObjectURL(previewBlob)
      : dataUrl;

    return {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      name: file.name || 'Spice photo',
      previewUrl,
      base64,
      mimeType: 'image/jpeg',
      width: targetW,
      height: targetH,
    };
  } finally {
    URL.revokeObjectURL(sourceUrl);
  }
}

export function revokePreparedPhotos(photos: PreparedScanPhoto[]): void {
  for (const photo of photos) {
    if (photo.previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(photo.previewUrl);
    }
  }
}

async function runOnDeviceOcr(
  photos: PreparedScanPhoto[],
  onProgress?: (progress: SpiceScanProgress) => void,
  fallbackReason?: string,
): Promise<SpiceScanResult> {
  onProgress?.({
    phase: 'ocr_init',
    message: 'Loading on-device label reader…',
    percent: 5,
  });

  const tesseract = await import('tesseract.js');
  const worker = await tesseract.createWorker('eng', 1, {
    logger: (info: { status?: string; progress?: number }) => {
      if (info.status === 'loading tesseract core' || info.status === 'loading language traineddata') {
        const pct = Math.round((info.progress ?? 0) * 100);
        onProgress?.({
          phase: 'ocr_init',
          message: `Preparing on-device OCR (${pct}%)…`,
          percent: Math.min(25, Math.max(5, Math.round(pct * 0.25))),
        });
      }
    },
  });

  try {
    const combinedBuiltIn = new Set<string>();
    const combinedCustom = new Map<string, CustomSpiceItem>();

    for (let i = 0; i < photos.length; i++) {
      const photo = photos[i];
      const basePct = 25 + Math.round((i / photos.length) * 70);
      onProgress?.({
        phase: 'ocr_photo',
        message: `Reading labels in photo ${i + 1} of ${photos.length} on this device…`,
        percent: basePct,
      });

      const dataUrl = `data:${photo.mimeType};base64,${photo.base64}`;
      const { data } = await worker.recognize(dataUrl);
      const parsed = matchOcrTextToSpices(data?.text || '');

      for (const item of parsed.matchedBuiltIn) {
        combinedBuiltIn.add(item);
      }
      for (const custom of parsed.customItems) {
        const key = foldSpiceText(custom.name);
        if (!combinedCustom.has(key)) {
          combinedCustom.set(key, custom);
        }
      }
    }

    onProgress?.({
      phase: 'ocr_photo',
      message: 'Combining detected spices & peppers…',
      percent: 100,
    });

    return {
      method: 'local_ocr',
      matchedBuiltIn: Array.from(combinedBuiltIn).sort((a, b) =>
        a.localeCompare(b),
      ),
      customItems: Array.from(combinedCustom.values()).sort((a, b) =>
        a.name.localeCompare(b.name),
      ),
      photoCount: photos.length,
      fallbackReason,
    };
  } finally {
    await worker.terminate();
  }
}

interface ServerScanPayload {
  method?: string;
  matchedBuiltIn?: unknown;
  customItems?: unknown;
  error?: string;
  code?: string;
}

/**
 * Hybrid Spice & Pepper Scanner:
 * 1. Tries server-side Gemini Vision (/api/scan-spices) first.
 * 2. Automatically falls back to on-device browser OCR (tesseract.js) when
 *    hosted statically (e.g. GitHub Pages 404/HTML) or offline.
 * 3. Surfaces real server errors clearly while allowing manual OCR retry.
 */
export async function scanSpicePhotos(
  photos: PreparedScanPhoto[],
  onProgress?: (progress: SpiceScanProgress) => void,
  options?: { forceLocalOcr?: boolean },
): Promise<SpiceScanResult> {
  if (photos.length === 0) {
    throw new SpiceScanError('Please add at least one photo before scanning.');
  }

  if (options?.forceLocalOcr) {
    return runOnDeviceOcr(photos, onProgress, 'Scanned on this device');
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return runOnDeviceOcr(
      photos,
      onProgress,
      'Offline mode — scanned locally on this device',
    );
  }

  onProgress?.({
    phase: 'ai_vision',
    message:
      photos.length === 1
        ? 'Analyzing spice & pepper photo with AI Vision…'
        : `Analyzing ${photos.length} photos with AI Vision…`,
    percent: 45,
  });

  let response: Response;
  try {
    response = await fetch('./api/scan-spices', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        images: photos.map((p) => ({ data: p.base64, mimeType: p.mimeType })),
      }),
    });
  } catch {
    // Network unreachable or offline static environment -> seamless on-device OCR
    return runOnDeviceOcr(
      photos,
      onProgress,
      'No server connection — scanned on this device',
    );
  }

  const contentType = (response.headers.get('content-type') || '').toLowerCase();
  const isHtml = contentType.includes('text/html');

  // Static hosts like GitHub Pages return 404, 405, or an HTML page for /api/*
  if (response.status === 404 || response.status === 405 || isHtml) {
    return runOnDeviceOcr(
      photos,
      onProgress,
      'Static hosting detected — scanned on this device with OCR',
    );
  }

  let payload: ServerScanPayload = {};
  try {
    payload = (await response.json()) as ServerScanPayload;
  } catch {
    if (!response.ok) {
      throw new SpiceScanError(
        `Vision scan failed (HTTP ${response.status}).`,
        true,
      );
    }
  }

  if (response.status === 503 && payload.code === 'AI_UNAVAILABLE') {
    return runOnDeviceOcr(
      photos,
      onProgress,
      'AI Vision unavailable on this host — scanned on this device',
    );
  }

  if (!response.ok) {
    throw new SpiceScanError(
      payload.error || `AI Vision scan failed (HTTP ${response.status}).`,
      true,
    );
  }

  const matchedBuiltInSet = new Set<string>();
  const customByFolded = new Map<string, CustomSpiceItem>();

  if (Array.isArray(payload.matchedBuiltIn)) {
    for (const entry of payload.matchedBuiltIn) {
      if (typeof entry !== 'string') continue;
      const canonical = BUILT_IN_BY_FOLDED.get(foldSpiceText(entry));
      if (canonical) matchedBuiltInSet.add(canonical);
    }
  }

  if (Array.isArray(payload.customItems)) {
    for (const entry of payload.customItems) {
      if (!entry || typeof entry !== 'object') continue;
      const obj = entry as { name?: unknown; kind?: unknown };
      if (typeof obj.name !== 'string') continue;
      const cleaned = obj.name.trim().toLowerCase().replace(/\s+/g, ' ');
      if (!cleaned) continue;
      const folded = foldSpiceText(cleaned);
      const canonical = BUILT_IN_BY_FOLDED.get(folded);
      if (canonical) {
        matchedBuiltInSet.add(canonical);
        continue;
      }
      if (!customByFolded.has(folded)) {
        customByFolded.set(folded, {
          name: cleaned,
          kind: obj.kind === 'pepper' ? 'pepper' : 'spice',
        });
      }
    }
  }

  return {
    method: 'ai_vision',
    matchedBuiltIn: Array.from(matchedBuiltInSet).sort((a, b) =>
      a.localeCompare(b),
    ),
    customItems: Array.from(customByFolded.values()).sort((a, b) =>
      a.name.localeCompare(b.name),
    ),
    photoCount: photos.length,
  };
}
