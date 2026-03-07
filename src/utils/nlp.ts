// ─── Italian month names ──────────────────────────────────────────────────────
const IT_MONTHS: Record<string, number> = {
  gennaio: 1, gen: 1,
  febbraio: 2, feb: 2,
  marzo: 3, mar: 3,
  aprile: 4, apr: 4,
  maggio: 5, mag: 5,
  giugno: 6, giu: 6,
  luglio: 7, lug: 7,
  agosto: 8, ago: 8,
  settembre: 9, set: 9,
  ottobre: 10, ott: 10,
  novembre: 11, nov: 11,
  dicembre: 12, dic: 12,
};

const MONTH_NAMES_IT = [
  '', 'gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno',
  'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre',
];

// ─── Italian national fixed holidays ─────────────────────────────────────────
const ITALIAN_HOLIDAYS: { keywords: string[]; month: number; day: number }[] = [
  { keywords: ['capodanno', 'primo gennaio', 'anno nuovo'], month: 1, day: 1 },
  { keywords: ['epifania', 'befana'], month: 1, day: 6 },
  { keywords: ['liberazione', 'anniversario liberazione'], month: 4, day: 25 },
  { keywords: ['festa del lavoro', 'primo maggio'], month: 5, day: 1 },
  { keywords: ['festa della repubblica', 'due giugno'], month: 6, day: 2 },
  { keywords: ['ferragosto', 'assunzione'], month: 8, day: 15 },
  { keywords: ['ognissanti', 'tutti i santi'], month: 11, day: 1 },
  { keywords: ['immacolata', 'immacolata concezione'], month: 12, day: 8 },
  { keywords: ['natale', 'buon natale', 'vigilia di natale'], month: 12, day: 25 },
  { keywords: ['santo stefano'], month: 12, day: 26 },
];

const HOLIDAY_KEYWORDS = ITALIAN_HOLIDAYS.flatMap(h => h.keywords);
const MONTH_KEYS = Object.keys(IT_MONTHS);

// ─── Public: detect if input contains date keywords ──────────────────────────
export function containsDateKeywords(input: string): boolean {
  const lower = input.toLowerCase();
  if (/\b(19[9]\d|20[0-2]\d)\b/.test(lower)) return true;          // 4-digit year
  if (/\b\d{1,2}[\/\-]\d{1,2}[\/\-]\d{4}\b/.test(lower)) return true; // dd/mm/yyyy
  if (MONTH_KEYS.some(k => new RegExp(`\\b${k}\\b`).test(lower))) return true;
  if (HOLIDAY_KEYWORDS.some(k => lower.includes(k))) return true;
  return false;
}

// ─── Internal: replace holiday keywords with canonical date string ────────────
function replaceHolidays(text: string): string {
  const lower = text.toLowerCase();
  for (const h of ITALIAN_HOLIDAYS) {
    for (const kw of h.keywords) {
      if (lower.includes(kw)) {
        return text.replace(new RegExp(kw, 'gi'), `${h.day} ${MONTH_NAMES_IT[h.month]}`);
      }
    }
  }
  return text;
}

// ─── Internal: parse Italian date from lowercase string ──────────────────────
interface DateMatch {
  startDate: Date;
  endDate: Date;     // same as startDate for single day; last day of month for month-only
  monthOnly: boolean;
  tokenStart: number; // index in lower string where the date starts
  tokenEnd: number;   // exclusive end index
}

function tryParseItalianDate(lower: string): DateMatch | null {
  // Pattern 0a: "dal dd al dd mese yyyy" — e.g. "dal 10 al 20 agosto 2025"
  const p0a = /\bdal\s+(\d{1,2})\s+al\s+(\d{1,2})\s+([\wàèéìòùü]+)\s+(\d{4})\b/.exec(lower);
  if (p0a) {
    const monthNum = IT_MONTHS[p0a[3]];
    if (monthNum) {
      const y = parseInt(p0a[4]);
      const start = new Date(y, monthNum - 1, parseInt(p0a[1]), 12, 0, 0);
      const end   = new Date(y, monthNum - 1, parseInt(p0a[2]), 12, 0, 0);
      if (!isNaN(start.getTime()) && start.getMonth() === monthNum - 1) {
        return { startDate: start, endDate: end, monthOnly: false, tokenStart: p0a.index, tokenEnd: p0a.index + p0a[0].length };
      }
    }
  }

  // Pattern 0b: "dal dd mese al dd mese yyyy" — cross-month, e.g. "dal 20 luglio al 5 agosto 2025"
  const p0b = /\bdal\s+(\d{1,2})\s+([\wàèéìòùü]+)\s+al\s+(\d{1,2})\s+([\wàèéìòùü]+)\s+(\d{4})\b/.exec(lower);
  if (p0b) {
    const m1 = IT_MONTHS[p0b[2]], m2 = IT_MONTHS[p0b[4]];
    if (m1 && m2) {
      const y = parseInt(p0b[5]);
      const start = new Date(y, m1 - 1, parseInt(p0b[1]), 12, 0, 0);
      const end   = new Date(y, m2 - 1, parseInt(p0b[3]), 12, 0, 0);
      if (!isNaN(start.getTime())) {
        return { startDate: start, endDate: end, monthOnly: false, tokenStart: p0b.index, tokenEnd: p0b.index + p0b[0].length };
      }
    }
  }

  // Pattern 1: dd/mm/yyyy or dd-mm-yyyy
  const p1 = /\b(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})\b/.exec(lower);
  if (p1) {
    const d = parseInt(p1[1]), mo = parseInt(p1[2]), y = parseInt(p1[3]);
    const date = new Date(y, mo - 1, d, 12, 0, 0); // noon to avoid UTC offset shifting day
    if (!isNaN(date.getTime()) && date.getMonth() === mo - 1) {
      return { startDate: date, endDate: date, monthOnly: false, tokenStart: p1.index, tokenEnd: p1.index + p1[0].length };
    }
  }

  // Pattern 2: dd mese yyyy  (e.g. "15 agosto 2025")
  const p2re = /\b(\d{1,2})\s+([\wàèéìòùü]+)\s+(\d{4})\b/g;
  let p2: RegExpExecArray | null;
  while ((p2 = p2re.exec(lower)) !== null) {
    const monthNum = IT_MONTHS[p2[2]];
    if (!monthNum) continue;
    const date = new Date(parseInt(p2[3]), monthNum - 1, parseInt(p2[1]), 12, 0, 0);
    if (!isNaN(date.getTime()) && date.getMonth() === monthNum - 1) {
      return { startDate: date, endDate: date, monthOnly: false, tokenStart: p2.index, tokenEnd: p2.index + p2[0].length };
    }
  }

  // Pattern 3: mese yyyy  (e.g. "agosto 2025") — entire month
  const p3re = /\b([\wàèéìòùü]+)\s+(\d{4})\b/g;
  let p3: RegExpExecArray | null;
  while ((p3 = p3re.exec(lower)) !== null) {
    const monthNum = IT_MONTHS[p3[1]];
    if (!monthNum) continue;
    const y = parseInt(p3[2]);
    const start = new Date(y, monthNum - 1, 1, 12, 0, 0);
    const end = new Date(y, monthNum, 0, 12, 0, 0);
    if (!isNaN(start.getTime())) {
      return { startDate: start, endDate: end, monthOnly: true, tokenStart: p3.index, tokenEnd: p3.index + p3[0].length };
    }
  }

  // Pattern 4: dd mese  (e.g. "15 agosto") — use current year
  const p4re = /\b(\d{1,2})\s+([\wàèéìòùü]+)\b/g;
  let p4: RegExpExecArray | null;
  while ((p4 = p4re.exec(lower)) !== null) {
    const monthNum = IT_MONTHS[p4[2]];
    if (!monthNum) continue;
    const year = new Date().getFullYear();
    const date = new Date(year, monthNum - 1, parseInt(p4[1]), 12, 0, 0);
    if (!isNaN(date.getTime()) && date.getMonth() === monthNum - 1) {
      return { startDate: date, endDate: date, monthOnly: false, tokenStart: p4.index, tokenEnd: p4.index + p4[0].length };
    }
  }

  return null;
}

// ─── Internal: extract city from text by removing the date portion ────────────
function extractCity(original: string, tokenStart: number, tokenEnd: number): string {
  const before = original.slice(0, tokenStart).trim();
  const after = original.slice(tokenEnd).trim();
  return [before, after]
    .filter(Boolean)
    .join(' ')
    .replace(/\b\d{4}\b/g, '')   // remove stray 4-digit years
    .replace(/\b\d{1,2}\b/g, '') // remove stray day numbers
    .replace(/\s+/g, ' ')
    .trim();
}

// ─── Public types ─────────────────────────────────────────────────────────────
export interface ParsedInput {
  cityQuery: string;
  startDate: Date | null;
  endDate: Date | null;
  monthOnly: boolean;
  ambiguous: boolean;   // true if date or city is missing (not an error)
  error?: string;
}

export function formatDateHint(d: Date, monthOnly = false): string {
  if (monthOnly) return d.toLocaleDateString('it-IT', { month: 'long', year: 'numeric' });
  return d.toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
}

const MIN_DATE = new Date('1990-01-01');

// ─── Main parse function ──────────────────────────────────────────────────────
export function parseNaturalInput(input: string): ParsedInput {
  const trimmed = input.trim();
  if (!trimmed) return { cityQuery: '', startDate: null, endDate: null, monthOnly: false, ambiguous: true };

  // 1. Replace holiday keywords
  const withHoliday = replaceHolidays(trimmed);
  const lower = withHoliday.toLowerCase();

  // 2. Try to parse a date
  const match = tryParseItalianDate(lower);

  if (!match) {
    return { cityQuery: trimmed, startDate: null, endDate: null, monthOnly: false, ambiguous: true };
  }

  // 3. Extract city from remaining text
  const cityQuery = extractCity(withHoliday, match.tokenStart, match.tokenEnd);

  // 4. Validate dates
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  yesterday.setHours(23, 59, 59, 999);

  if (match.startDate < MIN_DATE) {
    return {
      cityQuery,
      startDate: null, endDate: null, monthOnly: false,
      ambiguous: false,
      error: 'Spiacenti, abbiamo i dati solo dal 1° gennaio 1990.',
    };
  }

  if (match.startDate > yesterday) {
    return {
      cityQuery,
      startDate: null, endDate: null, monthOnly: false,
      ambiguous: false,
      error: 'Puoi cercare solo date nel passato (fino a ieri).',
    };
  }

  const endDate = match.endDate > yesterday ? yesterday : match.endDate;

  return {
    cityQuery,
    startDate: match.startDate,
    endDate,
    monthOnly: match.monthOnly,
    ambiguous: false,
  };
}
