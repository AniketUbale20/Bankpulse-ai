import type { BankRecord } from './parse';

export interface CountEntry {
  key: string;
  count: number;
  yes: number;
  rate: number;
}

export function valueCounts(records: BankRecord[], field: keyof BankRecord): CountEntry[] {
  const map = new Map<string, { count: number; yes: number }>();
  for (const r of records) {
    const k = String(r[field]);
    const e = map.get(k) ?? { count: 0, yes: 0 };
    e.count++;
    if (r.y === 'yes') e.yes++;
    map.set(k, e);
  }
  return Array.from(map.entries())
    .map(([key, v]) => ({ key, count: v.count, yes: v.yes, rate: v.yes / v.count }))
    .sort((a, b) => b.count - a.count);
}

export function histogram(records: BankRecord[], field: keyof BankRecord, bins: number = 10) {
  const values = records.map((r) => Number(r[field])).filter((v) => !Number.isNaN(v));
  if (values.length === 0) return [];
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const width = span / bins;
  const buckets = Array.from({ length: bins }, (_, i) => ({
    x0: min + i * width,
    x1: min + (i + 1) * width,
    count: 0,
    yes: 0,
  }));
  for (const r of records) {
    const v = Number(r[field]);
    if (Number.isNaN(v)) continue;
    let idx = Math.floor((v - min) / width);
    if (idx >= bins) idx = bins - 1;
    if (idx < 0) idx = 0;
    buckets[idx].count++;
    if (r.y === 'yes') buckets[idx].yes++;
  }
  return buckets.map((b) => ({
    label: `${formatNum(b.x0)}–${formatNum(b.x1)}`,
    count: b.count,
    yes: b.yes,
    rate: b.count ? b.yes / b.count : 0,
  }));
}

export function formatNum(n: number): string {
  if (Math.abs(n) >= 1000) return n.toFixed(0);
  if (Math.abs(n) >= 10) return n.toFixed(1);
  return n.toFixed(2);
}

export function formatPct(n: number, digits = 1): string {
  return `${(n * 100).toFixed(digits)}%`;
}

export function formatInt(n: number): string {
  return n.toLocaleString('en-US');
}

export function mean(values: number[]): number {
  if (!values.length) return 0;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

export function median(values: number[]): number {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

export function stdDev(values: number[]): number {
  if (values.length < 2) return 0;
  const m = mean(values);
  const variance = values.reduce((a, b) => a + (b - m) ** 2, 0) / values.length;
  return Math.sqrt(variance);
}

export function pearson(x: number[], y: number[]): number {
  const n = Math.min(x.length, y.length);
  if (n === 0) return 0;
  const mx = mean(x.slice(0, n));
  const my = mean(y.slice(0, n));
  let num = 0;
  let dx = 0;
  let dy = 0;
  for (let i = 0; i < n; i++) {
    const a = x[i] - mx;
    const b = y[i] - my;
    num += a * b;
    dx += a * a;
    dy += b * b;
  }
  const den = Math.sqrt(dx * dy);
  return den === 0 ? 0 : num / den;
}

export const MONTH_ORDER = [
  'jan', 'feb', 'mar', 'apr', 'may', 'jun',
  'jul', 'aug', 'sep', 'oct', 'nov', 'dec',
];

export const NUMERIC_FIELDS: (keyof BankRecord)[] = [
  'age',
  'duration',
  'campaign',
  'pdays',
  'previous',
  'empVarRate',
  'consPriceIdx',
  'consConfIdx',
  'euribor3m',
  'nrEmployed',
];

export const CATEGORICAL_FIELDS: (keyof BankRecord)[] = [
  'job',
  'marital',
  'education',
  'default',
  'housing',
  'loan',
  'contact',
  'month',
  'dayOfWeek',
  'poutcome',
];

export const FIELD_LABELS: Record<keyof BankRecord, string> = {
  age: 'Age',
  job: 'Job',
  marital: 'Marital Status',
  education: 'Education',
  default: 'Credit Default',
  housing: 'Housing Loan',
  loan: 'Personal Loan',
  contact: 'Contact Method',
  month: 'Contact Month',
  dayOfWeek: 'Day of Week',
  duration: 'Call Duration (s)',
  campaign: 'Campaign Contacts',
  pdays: 'Days Since Last Contact',
  previous: 'Previous Contacts',
  poutcome: 'Previous Outcome',
  empVarRate: 'Employment Variation Rate',
  consPriceIdx: 'Consumer Price Index',
  consConfIdx: 'Consumer Confidence Index',
  euribor3m: 'Euribor 3-Month Rate',
  nrEmployed: 'Number Employed',
  y: 'Subscribed',
};
