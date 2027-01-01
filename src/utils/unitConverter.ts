import type { UnitSystem } from '../types';

const UNICODE_FRAC_MAP: Record<string, number> = {
  '¼': 0.25,
  '½': 0.5,
  '¾': 0.75,
  '⅐': 1 / 7,
  '⅑': 1 / 9,
  '⅒': 0.1,
  '⅓': 1 / 3,
  '⅔': 2 / 3,
  '⅕': 0.2,
  '⅖': 0.4,
  '⅗': 0.6,
  '⅘': 0.8,
  '⅙': 1 / 6,
  '⅚': 5 / 6,
  '⅛': 0.125,
  '⅜': 0.375,
  '⅝': 0.625,
  '⅞': 0.875,
};

function parseQtyToken(raw: string): number | null {
  const s = raw.trim().replace(/\u00a0/g, ' ');
  if (!s) return null;

  // Mixed unicode fraction e.g. "1 ½" or "1½"
  const mixedUni = s.match(/^(\d+)\s*([¼½¾⅐⅑⅒⅓⅔⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞])$/);
  if (mixedUni) {
    return parseFloat(mixedUni[1]) + (UNICODE_FRAC_MAP[mixedUni[2]] ?? 0);
  }

  // Single unicode fraction
  if (s.length === 1 && UNICODE_FRAC_MAP[s] !== undefined) {
    return UNICODE_FRAC_MAP[s];
  }

  // Mixed ASCII fraction e.g. "1 1/2"
  const mixedAscii = s.match(/^(\d+)\s+(\d+)\s*\/\s*(\d+)$/);
  if (mixedAscii) {
    const den = parseFloat(mixedAscii[3]);
    if (den > 0) return parseFloat(mixedAscii[1]) + parseFloat(mixedAscii[2]) / den;
  }

  // Simple ASCII fraction e.g. "3/4"
  const simpleAscii = s.match(/^(\d+)\s*\/\s*(\d+)$/);
  if (simpleAscii) {
    const den = parseFloat(simpleAscii[2]);
    if (den > 0) return parseFloat(simpleAscii[1]) / den;
  }

  // Decimal or integer
  if (/^\d+(?:\.\d+)?$/.test(s)) {
    return parseFloat(s);
  }

  return null;
}

function formatKitchenFraction(val: number): string {
  if (val <= 0) return '0';
  const whole = Math.floor(val);
  const rem = val - whole;

  const fracs: Array<[number, string]> = [
    [0, ''],
    [1 / 8, '⅛'],
    [1 / 4, '¼'],
    [1 / 3, '⅓'],
    [3 / 8, '⅜'],
    [1 / 2, '½'],
    [5 / 8, '⅝'],
    [2 / 3, '⅔'],
    [3 / 4, '¾'],
    [7 / 8, '⅞'],
    [1, '1'],
  ];

  let bestDiff = Infinity;
  let bestLabel = '';
  for (const [f, label] of fracs) {
    const diff = Math.abs(rem - f);
    if (diff < bestDiff) {
      bestDiff = diff;
      bestLabel = label;
    }
  }

  if (bestLabel === '1') {
    return String(whole + 1);
  }
  if (whole === 0) {
    return bestLabel || (val < 0.1 ? '⅛' : '¼');
  }
  return bestLabel ? `${whole} ${bestLabel}` : String(whole);
}

function roundTo(val: number, step: number): number {
  return Math.round(val / step) * step;
}

function formatCleanDecimal(val: number, decimals = 1): string {
  const fixed = val.toFixed(decimals);
  return fixed.replace(/\.0+$/, '').replace(/(\.\d*?)0+$/, '$1');
}

function cToF(c: number): string {
  const f = (c * 9) / 5 + 32;
  // Preserve precision for sous vide / low-temp water baths or decimal inputs
  if (c < 100 || !Number.isInteger(c)) {
    const rounded = roundTo(f, 0.5);
    return `${formatCleanDecimal(rounded, 1)}°F`;
  }
  return `${Math.round(roundTo(f, 5))}°F`;
}

function fToC(f: number): string {
  const c = ((f - 32) * 5) / 9;
  // Preserve precision for sous vide / low temperatures
  if (f < 215 || !Number.isInteger(f)) {
    const rounded = roundTo(c, 0.5);
    return `${formatCleanDecimal(rounded, 1)}°C`;
  }
  return `${Math.round(roundTo(c, 5))}°C`;
}

/**
 * Converts temperature expressions (°C ↔ °F) cleanly without double-converting
 * dual-unit strings like "180°C / 350°F" or "350°F (175°C)".
 */
export function convertTempText(text: string, target: UnitSystem): string {
  if (!text || target === 'original') return text;

  let out = text;

  // 1. Resolve dual-temp pairs first, e.g. "180°C / 350°F", "350°F (175°C)", "130°F / 54.5°C"
  out = out.replace(
    /(\d+(?:\.\d+)?)\s*°\s*([CF])\s*(?:\/|\bor\b)\s*(\d+(?:\.\d+)?)\s*°\s*([CF])/gi,
    (match, n1, u1, n2, u2) => {
      const unit1 = u1.toUpperCase();
      const unit2 = u2.toUpperCase();
      if (unit1 === unit2) return match;
      if (target === 'us') {
        return unit1 === 'F' ? `${n1}°F` : `${n2}°F`;
      }
      return unit1 === 'C' ? `${n1}°C` : `${n2}°C`;
    },
  );

  out = out.replace(
    /(\d+(?:\.\d+)?)\s*°\s*([CF])\s*\(\s*(\d+(?:\.\d+)?)\s*°\s*([CF])\s*\)/gi,
    (match, n1, u1, n2, u2) => {
      const unit1 = u1.toUpperCase();
      const unit2 = u2.toUpperCase();
      if (unit1 === unit2) return match;
      if (target === 'us') {
        return unit1 === 'F' ? `${n1}°F` : `${n2}°F`;
      }
      return unit1 === 'C' ? `${n1}°C` : `${n2}°C`;
    },
  );

  // 2. Convert temperature ranges e.g. "180-200°C" or "350 to 375°F"
  if (target === 'us') {
    out = out.replace(
      /(\d+(?:\.\d+)?)\s*(?:[-–—]|\bto\b)\s*(\d+(?:\.\d+)?)\s*(?:°\s*C|degrees?\s*C(?:elsius)?)\b/gi,
      (_m, a, b) => {
        const fa = cToF(parseFloat(a)).replace('°F', '');
        const fb = cToF(parseFloat(b));
        return `${fa}–${fb}`;
      },
    );
    out = out.replace(
      /(\d+(?:\.\d+)?)\s*(?:°\s*C|degrees?\s*C(?:elsius)?)\b/gi,
      (_m, a) => cToF(parseFloat(a)),
    );
  } else if (target === 'metric') {
    out = out.replace(
      /(\d+(?:\.\d+)?)\s*(?:[-–—]|\bto\b)\s*(\d+(?:\.\d+)?)\s*(?:°\s*F|degrees?\s*F(?:ahrenheit)?)\b/gi,
      (_m, a, b) => {
        const ca = fToC(parseFloat(a)).replace('°C', '');
        const cb = fToC(parseFloat(b));
        return `${ca}–${cb}`;
      },
    );
    out = out.replace(
      /(\d+(?:\.\d+)?)\s*(?:°\s*F|degrees?\s*F(?:ahrenheit)?)\b/gi,
      (_m, a) => fToC(parseFloat(a)),
    );
  }

  return out;
}

const QTY_PATTERN =
  '(?:\\d+\\s+\\d+\\s*\\/\\s*\\d+|\\d+\\s*[¼½¾⅐⅑⅒⅓⅔⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞]|\\d+\\s*\\/\\s*\\d+|[¼½¾⅐⅑⅒⅓⅔⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞]|\\d+(?:\\.\\d+)?)';

const METRIC_UNIT_RE = '(?:kilograms?|kg|grams?|g|litres?|liters?|l|millilitres?|milliliters?|ml|cm)';
const US_UNIT_RE =
  '(?:fl\\.?\\s*oz|fluid\\s+ounces?|pounds?|lbs?|lb|ounces?|oz|cups?|tablespoons?|tbsp\\.?|tbs\\.?|teaspoons?|tsp\\.?|pints?|quarts?|qt|inches?)';

function formatMetricToUs(val: number, unit: string): string {
  const u = unit.toLowerCase().replace(/\.$/, '');
  if (u === 'kg' || u.startsWith('kilogram')) {
    const lb = val * 2.20462;
    return `${formatCleanDecimal(roundTo(lb, 0.25), 2)} lb`;
  }
  if (u === 'g' || u.startsWith('gram')) {
    if (val >= 454) {
      const lb = val / 453.592;
      return `${formatCleanDecimal(roundTo(lb, 0.25), 2)} lb`;
    }
    const oz = val / 28.3495;
    if (oz < 1) return `${formatCleanDecimal(roundTo(oz, 0.25), 2)} oz`;
    return `${formatCleanDecimal(roundTo(oz, 0.5), 1)} oz`;
  }
  if (u === 'l' || u.startsWith('liter') || u.startsWith('litre')) {
    const cups = val * 4.22675;
    return `${formatKitchenFraction(cups)} ${cups > 1.05 ? 'cups' : 'cup'}`;
  }
  if (u === 'ml' || u.startsWith('millilit')) {
    if (val < 15) {
      const tsp = val / 4.92892;
      return `${formatKitchenFraction(tsp)} tsp`;
    }
    if (val < 60) {
      const tbsp = val / 14.7868;
      return `${formatKitchenFraction(tbsp)} tbsp`;
    }
    const cups = val / 236.588;
    return `${formatKitchenFraction(cups)} ${cups > 1.05 ? 'cups' : 'cup'}`;
  }
  if (u === 'cm') {
    const inches = val / 2.54;
    return `${formatKitchenFraction(inches)} in`;
  }
  return `${formatCleanDecimal(val)} ${unit}`;
}

function formatUsToMetric(val: number, unit: string): string {
  const u = unit.toLowerCase().replace(/\./g, '').replace(/\s+/g, ' ').trim();
  if (u === 'lb' || u === 'lbs' || u.startsWith('pound')) {
    const g = val * 453.592;
    if (g >= 1000) {
      return `${formatCleanDecimal(roundTo(g / 1000, 0.05), 2)} kg`;
    }
    return `${Math.round(roundTo(g, 5))} g`;
  }
  if (u === 'oz' || u.startsWith('ounce')) {
    const g = val * 28.3495;
    if (g >= 25) return `${Math.round(roundTo(g, 5))} g`;
    return `${Math.max(1, Math.round(g))} g`;
  }
  if (u === 'fl oz' || u.startsWith('fluid ounce')) {
    const ml = val * 29.5735;
    return `${Math.round(roundTo(ml, 5))} ml`;
  }
  if (u.startsWith('cup')) {
    const ml = val * 240;
    if (ml >= 1000) {
      return `${formatCleanDecimal(roundTo(ml / 1000, 0.05), 2)} L`;
    }
    return `${Math.round(roundTo(ml, 5))} ml`;
  }
  if (u === 'tbsp' || u === 'tbs' || u.startsWith('tablespoon')) {
    const ml = val * 15;
    return `${Math.round(ml)} ml`;
  }
  if (u === 'tsp' || u.startsWith('teaspoon')) {
    const ml = val * 5;
    return `${formatCleanDecimal(roundTo(ml, 0.5), 1)} ml`;
  }
  if (u.startsWith('pint')) {
    const ml = val * 475;
    return `${Math.round(roundTo(ml, 5))} ml`;
  }
  if (u === 'qt' || u.startsWith('quart')) {
    const ml = val * 950;
    if (ml >= 950) {
      return `${formatCleanDecimal(roundTo(ml / 1000, 0.05), 2)} L`;
    }
    return `${Math.round(roundTo(ml, 5))} ml`;
  }
  if (u.startsWith('inch')) {
    const cm = val * 2.54;
    return `${formatCleanDecimal(roundTo(cm, 0.5), 1)} cm`;
  }
  return `${formatCleanDecimal(val)} ${unit}`;
}

/**
 * Converts weight, volume, length, and temperature measurements in an ingredient line
 * to US Customary or Metric while cleaning up dual-unit lines like "200g / 7 oz".
 */
export function convertIngredientLine(line: string, target: UnitSystem): string {
  if (!line || target === 'original') return line;

  let out = convertTempText(line, target);

  // 1. Clean dual-unit patterns first so we pick the requested side cleanly
  // e.g. "200g / 7 oz" or "200 g (7 oz)"
  const metricThenUs = new RegExp(
    `(${QTY_PATTERN}\\s*${METRIC_UNIT_RE})\\s*(?:\\/|\\(\\s*)(${QTY_PATTERN}\\s*${US_UNIT_RE})\\s*\\)?`,
    'gi',
  );
  out = out.replace(metricThenUs, (_m, metricPart, usPart) =>
    target === 'metric' ? metricPart.trim() : usPart.trim(),
  );

  // e.g. "1 cup / 240 ml" or "1 lb (450g)"
  const usThenMetric = new RegExp(
    `(${QTY_PATTERN}\\s*${US_UNIT_RE})\\s*(?:\\/|\\(\\s*)(${QTY_PATTERN}\\s*${METRIC_UNIT_RE})\\s*\\)?`,
    'gi',
  );
  out = out.replace(usThenMetric, (_m, usPart, metricPart) =>
    target === 'us' ? usPart.trim() : metricPart.trim(),
  );

  if (target === 'us') {
    // Convert metric ranges like "200-250g" or "100 to 150 ml"
    const metricRangeRe = new RegExp(
      `\\b(${QTY_PATTERN})\\s*(?:[-–—]|to)\\s*(${QTY_PATTERN})\\s*(${METRIC_UNIT_RE})\\b`,
      'gi',
    );
    out = out.replace(metricRangeRe, (match, q1, q2, unit) => {
      const v1 = parseQtyToken(q1);
      const v2 = parseQtyToken(q2);
      if (v1 === null || v2 === null) return match;
      return `${formatMetricToUs(v1, unit)}–${formatMetricToUs(v2, unit)}`;
    });

    // Convert single metric quantities like "250g", "1.5 kg", "500 ml", "1 l"
    const metricSingleRe = new RegExp(
      `(^|[\\s(])(${QTY_PATTERN})\\s*(${METRIC_UNIT_RE})(?=[\\s,.;:)/]|$)`,
      'gi',
    );
    out = out.replace(metricSingleRe, (match, pre, q, unit) => {
      const val = parseQtyToken(q);
      if (val === null) return match;
      // Guard against single-letter "l" matching "1 large"
      if (unit.toLowerCase() === 'l' && match.trim().length > 4) return match;
      return `${pre}${formatMetricToUs(val, unit)}`;
    });
  } else if (target === 'metric') {
    // Convert US ranges like "1-2 cups" or "2 to 3 tbsp"
    const usRangeRe = new RegExp(
      `(^|[\\s(])(${QTY_PATTERN})\\s*(?:[-–—]|to)\\s*(${QTY_PATTERN})\\s*(${US_UNIT_RE})(?=[\\s,.;:)/]|$)`,
      'gi',
    );
    out = out.replace(usRangeRe, (match, pre, q1, q2, unit) => {
      const v1 = parseQtyToken(q1);
      const v2 = parseQtyToken(q2);
      if (v1 === null || v2 === null) return match;
      return `${pre}${formatUsToMetric(v1, unit)}–${formatUsToMetric(v2, unit)}`;
    });

    // Convert single US quantities like "1 ½ cups", "8 oz", "2 tbsp"
    const usSingleRe = new RegExp(
      `(^|[\\s(])(${QTY_PATTERN})\\s*(${US_UNIT_RE})(?=[\\s,.;:)/]|$)`,
      'gi',
    );
    out = out.replace(usSingleRe, (match, pre, q, unit) => {
      const val = parseQtyToken(q);
      if (val === null) return match;
      return `${pre}${formatUsToMetric(val, unit)}`;
    });
  }

  return out;
}
