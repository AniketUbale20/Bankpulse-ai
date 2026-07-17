import type { BankRecord } from './parse';
import { valueCounts } from './stats';

export interface ModelWeights {
  baseRate: number;
  ageWeights: Record<string, number>;
  jobWeights: Record<string, number>;
  contactWeights: Record<string, number>;
  monthWeights: Record<string, number>;
  poutcomeWeights: Record<string, number>;
  educationWeights: Record<string, number>;
  durationThreshold: number;
  durationBonus: number;
  campaignPenalty: number;
  previousBonus: number;
  euriborWeight: number;
}

export interface PredictionInput {
  age: number;
  job: string;
  education: string;
  contact: string;
  month: string;
  duration: number;
  campaign: number;
  previous: number;
  poutcome: string;
  euribor3m: number;
}

export interface PredictionResult {
  probability: number;
  label: 'yes' | 'no';
  contributions: { feature: string; value: string; impact: number }[];
}

function rateMap(records: BankRecord[], field: keyof BankRecord): Record<string, number> {
  const entries = valueCounts(records, field);
  const out: Record<string, number> = {};
  for (const e of entries) out[e.key] = e.rate;
  return out;
}

export function trainModel(records: BankRecord[]): ModelWeights {
  const yesCount = records.filter((r) => r.y === 'yes').length;
  const baseRate = yesCount / records.length;
  const ageBuckets: Record<string, { count: number; yes: number }> = {};
  for (const r of records) {
    const bucket = ageBucket(r.age);
    const e = ageBuckets[bucket] ?? { count: 0, yes: 0 };
    e.count++;
    if (r.y === 'yes') e.yes++;
    ageBuckets[bucket] = e;
  }
  const ageWeights: Record<string, number> = {};
  for (const [k, v] of Object.entries(ageBuckets)) ageWeights[k] = v.yes / v.count;
  const durations = records.map((r) => r.duration).sort((a, b) => a - b);
  const durationThreshold = durations[Math.floor(durations.length * 0.5)];
  return {
    baseRate,
    ageWeights,
    jobWeights: rateMap(records, 'job'),
    contactWeights: rateMap(records, 'contact'),
    monthWeights: rateMap(records, 'month'),
    poutcomeWeights: rateMap(records, 'poutcome'),
    educationWeights: rateMap(records, 'education'),
    durationThreshold,
    durationBonus: 0.35,
    campaignPenalty: 0.04,
    previousBonus: 0.08,
    euriborWeight: -0.15,
  };
}

export function ageBucket(age: number): string {
  if (age < 30) return '<30';
  if (age < 40) return '30-39';
  if (age < 50) return '40-49';
  if (age < 60) return '50-59';
  return '60+';
}

function sigmoid(x: number): number {
  return 1 / (1 + Math.exp(-x));
}

export function predict(input: PredictionInput, w: ModelWeights): PredictionResult {
  const logBase = Math.log(w.baseRate / (1 - w.baseRate));
  const contributions: { feature: string; value: string; impact: number }[] = [];
  const ageB = ageBucket(input.age);
  const ageRate = w.ageWeights[ageB] ?? w.baseRate;
  const ageImpact = Math.log((ageRate + 1e-6) / (1 - ageRate + 1e-6)) - logBase;
  contributions.push({ feature: 'Age Group', value: ageB, impact: ageImpact });
  const jobRate = w.jobWeights[input.job] ?? w.baseRate;
  const jobImpact = Math.log((jobRate + 1e-6) / (1 - jobRate + 1e-6)) - logBase;
  contributions.push({ feature: 'Job', value: input.job, impact: jobImpact });
  const eduRate = w.educationWeights[input.education] ?? w.baseRate;
  const eduImpact = Math.log((eduRate + 1e-6) / (1 - eduRate + 1e-6)) - logBase;
  contributions.push({ feature: 'Education', value: input.education, impact: eduImpact });
  const contactRate = w.contactWeights[input.contact] ?? w.baseRate;
  const contactImpact = Math.log((contactRate + 1e-6) / (1 - contactRate + 1e-6)) - logBase;
  contributions.push({ feature: 'Contact Method', value: input.contact, impact: contactImpact });
  const monthRate = w.monthWeights[input.month] ?? w.baseRate;
  const monthImpact = Math.log((monthRate + 1e-6) / (1 - monthRate + 1e-6)) - logBase;
  contributions.push({ feature: 'Month', value: input.month, impact: monthImpact });
  const poutcomeRate = w.poutcomeWeights[input.poutcome] ?? w.baseRate;
  const poutcomeImpact = Math.log((poutcomeRate + 1e-6) / (1 - poutcomeRate + 1e-6)) - logBase;
  contributions.push({ feature: 'Previous Outcome', value: input.poutcome, impact: poutcomeImpact });
  const durationImpact = input.duration > w.durationThreshold ? w.durationBonus : -0.1;
  contributions.push({ feature: 'Call Duration', value: `${input.duration}s`, impact: durationImpact });
  const campaignImpact = -Math.max(0, input.campaign - 1) * w.campaignPenalty;
  contributions.push({ feature: 'Campaign Contacts', value: String(input.campaign), impact: campaignImpact });
  const previousImpact = input.previous > 0 ? w.previousBonus * Math.min(input.previous, 4) : 0;
  contributions.push({ feature: 'Previous Contacts', value: String(input.previous), impact: previousImpact });
  const euriborImpact = (input.euribor3m - 4) * w.euriborWeight;
  contributions.push({ feature: 'Euribor Rate', value: input.euribor3m.toFixed(2), impact: euriborImpact });
  const logit = logBase + ageImpact + jobImpact + eduImpact + contactImpact + monthImpact + poutcomeImpact + durationImpact + campaignImpact + previousImpact + euriborImpact;
  const probability = sigmoid(logit);
  return {
    probability,
    label: probability >= 0.5 ? 'yes' : 'no',
    contributions: contributions.sort((a, b) => Math.abs(b.impact) - Math.abs(a.impact)),
  };
}

export interface ModelMetrics {
  accuracy: number;
  precision: number;
  recall: number;
  f1: number;
  auc: number;
  confusion: { tp: number; fp: number; tn: number; fn: number };
}

export function evaluateModel(records: BankRecord[], w: ModelWeights): ModelMetrics {
  let tp = 0, fp = 0, tn = 0, fn = 0;
  const probs: { p: number; y: number }[] = [];
  for (const r of records) {
    const res = predict(
      {
        age: r.age,
        job: r.job,
        education: r.education,
        contact: r.contact,
        month: r.month,
        duration: r.duration,
        campaign: r.campaign,
        previous: r.previous,
        poutcome: r.poutcome,
        euribor3m: r.euribor3m,
      },
      w
    );
    probs.push({ p: res.probability, y: r.y === 'yes' ? 1 : 0 });
    if (res.label === 'yes' && r.y === 'yes') tp++;
    else if (res.label === 'yes' && r.y === 'no') fp++;
    else if (res.label === 'no' && r.y === 'no') tn++;
    else fn++;
  }
  const accuracy = (tp + tn) / records.length;
  const precision = tp + fp > 0 ? tp / (tp + fp) : 0;
  const recall = tp + fn > 0 ? tp / (tp + fn) : 0;
  const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;
  const auc = computeAUC(probs);
  return { accuracy, precision, recall, f1, auc, confusion: { tp, fp, tn, fn } };
}

function computeAUC(items: { p: number; y: number }[]): number {
  const sorted = [...items].sort((a, b) => b.p - a.p);
  const pos = items.filter((i) => i.y === 1).length;
  const neg = items.length - pos;
  if (pos === 0 || neg === 0) return 0;
  let tp = 0, fp = 0, prevFp = 0, prevTp = 0, area = 0;
  for (const it of sorted) {
    if (it.y === 1) tp++;
    else fp++;
    if (fp !== prevFp) {
      area += (trapezoid(tp, prevTp, fp, prevFp));
      prevTp = tp;
      prevFp = fp;
    }
  }
  return area / (pos * neg);
}

function trapezoid(tp: number, prevTp: number, fp: number, prevFp: number): number {
  return ((tp - prevTp) * (fp + prevFp)) / 2;
}
