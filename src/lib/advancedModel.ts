import type { BankRecord } from './parse';
import { stdDev } from './stats';

export interface ROCCurve {
  fpr: number[];
  tpr: number[];
  auc: number;
}

export interface PRCurve {
  precision: number[];
  recall: number[];
  ap: number;
}

export interface FeatureImportance {
  feature: string;
  label: string;
  importance: number;
  direction: 'positive' | 'negative' | 'mixed';
}

export interface ModelComparison {
  name: string;
  accuracy: number;
  precision: number;
  recall: number;
  f1: number;
  auc: number;
  color: string;
}

export function computeROC(probs: { p: number; y: number }[]): ROCCurve {
  const sorted = [...probs].sort((a, b) => b.p - a.p);
  const pos = probs.filter((p) => p.y === 1).length;
  const neg = probs.length - pos;
  if (pos === 0 || neg === 0) return { fpr: [0, 1], tpr: [0, 1], auc: 0.5 };

  const fpr: number[] = [0];
  const tpr: number[] = [0];
  let tp = 0, fp = 0;
  let area = 0;
  let prevFpr = 0, prevTpr = 0;

  for (const item of sorted) {
    if (item.y === 1) tp++;
    else fp++;
    const curTpr = tp / pos;
    const curFpr = fp / neg;
    if (curFpr !== prevFpr) {
      fpr.push(curFpr);
      tpr.push(curTpr);
      area += (curFpr - prevFpr) * (curTpr + prevTpr) / 2;
      prevFpr = curFpr;
      prevTpr = curTpr;
    }
  }
  fpr.push(1);
  tpr.push(1);
  area += (1 - prevFpr) * (1 + prevTpr) / 2;

  return { fpr, tpr, auc: area };
}

export function computePR(probs: { p: number; y: number }[]): PRCurve {
  const sorted = [...probs].sort((a, b) => b.p - a.p);
  const pos = probs.filter((p) => p.y === 1).length;
  if (pos === 0) return { precision: [1, 0], recall: [0, 1], ap: 0 };

  const precision: number[] = [];
  const recall: number[] = [];
  let tp = 0, fp = 0;
  let ap = 0;
  let prevRecall = 0;

  for (const item of sorted) {
    if (item.y === 1) tp++;
    else fp++;
    const p = tp / (tp + fp);
    const r = tp / pos;
    if (r !== prevRecall) {
      precision.push(p);
      recall.push(r);
      ap += (r - prevRecall) * p;
      prevRecall = r;
    }
  }
  precision.push(0);
  recall.push(1);

  return { precision, recall, ap };
}

export function featureImportance(records: BankRecord[], weights: Record<string, number>): FeatureImportance[] {
  const results: FeatureImportance[] = [];

  for (const [field, weight] of Object.entries(weights)) {
    const vals = records.map((r) => Number(r[field as keyof BankRecord] ?? 0));
    if (vals.every((v) => Number.isNaN(v))) continue;
    // Use variance of weight contribution as importance proxy
    const contributions = vals.map((v) => v * weight);
    const variance = stdDev(contributions);
    const direction = weight > 0 ? 'positive' : weight < 0 ? 'negative' : 'mixed';
    results.push({
      feature: field,
      label: field.replace(/([A-Z])/g, ' $1').replace(/^./, (s) => s.toUpperCase()),
      importance: variance,
      direction,
    });
  }

  return results.sort((a, b) => b.importance - a.importance);
}

export function mutualInfoImportance(records: BankRecord[], fields: string[]): FeatureImportance[] {
  const yNum = records.map((r) => (r.y === 'yes' ? 1 : 0));
  const totalY = yNum.reduce((a: number, b) => a + b, 0);
  const pY = totalY / records.length;

  const results: FeatureImportance[] = [];
  for (const field of fields) {
    const vals = records.map((r) => Number(r[field as keyof BankRecord] ?? 0));
    if (vals.every((v) => Number.isNaN(v))) continue;
    // Bin into 5 buckets
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const span = max - min || 1;
    const bins = 5;
    let mi = 0;
    for (let b = 0; b < bins; b++) {
      const lo = min + (b / bins) * span;
      const hi = min + ((b + 1) / bins) * span;
      const inBin = records.filter((_, i) => vals[i] >= lo && vals[i] < (b === bins - 1 ? hi + 1 : hi));
      if (inBin.length === 0) continue;
      const pX = inBin.length / records.length;
      const yesInBin = inBin.filter((r) => r.y === 'yes').length;
      const pYgivenX = yesInBin / inBin.length;
      if (pYgivenX > 0 && pY > 0) {
        mi += pX * pYgivenX * Math.log2(pYgivenX / pY);
      }
      const pNotYgivenX = 1 - pYgivenX;
      const pNotY = 1 - pY;
      if (pNotYgivenX > 0 && pNotY > 0) {
        mi += pX * pNotYgivenX * Math.log2(pNotYgivenX / pNotY);
      }
    }
    results.push({
      feature: field,
      label: field.replace(/([A-Z])/g, ' $1').replace(/^./, (s) => s.toUpperCase()),
      importance: Math.abs(mi),
      direction: mi > 0 ? 'positive' : 'negative',
    });
  }
  return results.sort((a, b) => b.importance - a.importance);
}

// Simple decision-stump model for comparison
export function predictStump(records: BankRecord[]): { p: number; y: number }[] {
  const durations = records.map((r) => r.duration).sort((a, b) => a - b);
  const threshold = durations[Math.floor(durations.length * 0.6)];
  return records.map((r) => {
    let p = 0.11;
    if (r.duration > threshold) p += 0.3;
    if (r.poutcome === 'success') p += 0.35;
    if (r.previous > 0) p += 0.1;
    if (r.month === 'mar' || r.month === 'sep' || r.month === 'oct' || r.month === 'dec') p += 0.15;
    p = Math.min(0.99, p);
    return { p, y: r.y === 'yes' ? 1 : 0 };
  });
}

export function metricsFromProbs(probs: { p: number; y: number }[], threshold = 0.5) {
  let tp = 0, fp = 0, tn = 0, fn = 0;
  for (const item of probs) {
    const pred = item.p >= threshold ? 1 : 0;
    if (pred === 1 && item.y === 1) tp++;
    else if (pred === 1 && item.y === 0) fp++;
    else if (pred === 0 && item.y === 0) tn++;
    else fn++;
  }
  const accuracy = (tp + tn) / probs.length;
  const precision = tp + fp > 0 ? tp / (tp + fp) : 0;
  const recall = tp + fn > 0 ? tp / (tp + fn) : 0;
  const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;
  const roc = computeROC(probs);
  return { accuracy, precision, recall, f1, auc: roc.auc, confusion: { tp, fp, tn, fn } };
}
