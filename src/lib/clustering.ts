import type { BankRecord } from './parse';

export interface Cluster {
  id: number;
  centroid: number[];
  members: number[];
  size: number;
  label: string;
  subscriptionRate: number;
}

export interface ClusterResult {
  clusters: Cluster[];
  labels: number[];
  features: string[];
  iterations: number;
}

const NORMALIZE_FEATURES: (keyof BankRecord)[] = ['age', 'duration', 'campaign', 'previous', 'euribor3m', 'nrEmployed'];

export function kMeans(records: BankRecord[], k: number = 4, maxIter = 50): ClusterResult {
  const features = NORMALIZE_FEATURES;
  const data = records.map((r) => features.map((f) => Number(r[f])));
  const n = data.length;
  const dims = features.length;

  // Normalize
  const mins = Array(dims).fill(Infinity);
  const maxs = Array(dims).fill(-Infinity);
  for (const row of data) {
    for (let d = 0; d < dims; d++) {
      mins[d] = Math.min(mins[d], row[d]);
      maxs[d] = Math.max(maxs[d], row[d]);
    }
  }
  const norm = data.map((row) => row.map((v, d) => (maxs[d] - mins[d] > 0 ? (v - mins[d]) / (maxs[d] - mins[d]) : 0)));

  // Init centroids with k-means++
  const centroids: number[][] = [];
  centroids.push(norm[Math.floor(Math.random() * n)].slice());
  for (let c = 1; c < k; c++) {
    const dists = norm.map((p) => Math.min(...centroids.map((c) => dist(p, c))));
    const total = dists.reduce((a, b) => a + b, 0);
    let r = Math.random() * total;
    let idx = 0;
    for (let i = 0; i < n; i++) {
      r -= dists[i];
      if (r <= 0) { idx = i; break; }
    }
    centroids.push(norm[idx].slice());
  }

  const labels = Array(n).fill(0);
  let iter = 0;
  let changed = true;
  while (changed && iter < maxIter) {
    changed = false;
    iter++;
    // Assign
    for (let i = 0; i < n; i++) {
      let best = 0;
      let bestD = Infinity;
      for (let c = 0; c < k; c++) {
        const d = dist(norm[i], centroids[c]);
        if (d < bestD) { bestD = d; best = c; }
      }
      if (labels[i] !== best) { labels[i] = best; changed = true; }
    }
    // Update
    for (let c = 0; c < k; c++) {
      const sum = Array(dims).fill(0);
      let count = 0;
      for (let i = 0; i < n; i++) {
        if (labels[i] === c) {
          for (let d = 0; d < dims; d++) sum[d] += norm[i][d];
          count++;
        }
      }
      if (count > 0) {
        for (let d = 0; d < dims; d++) centroids[c][d] = sum[d] / count;
      }
    }
  }

  // Build cluster summaries
  const clusters: Cluster[] = [];
  for (let c = 0; c < k; c++) {
    const members: number[] = [];
    let yesCount = 0;
    for (let i = 0; i < n; i++) {
      if (labels[i] === c) {
        members.push(i);
        if (records[i].y === 'yes') yesCount++;
      }
    }
    const subscriptionRate = members.length ? yesCount / members.length : 0;
    clusters.push({
      id: c,
      centroid: centroids[c],
      members,
      size: members.length,
      label: `Segment ${c + 1}`,
      subscriptionRate,
    });
  }

  // Sort clusters by subscription rate for meaningful labels
  clusters.sort((a, b) => b.subscriptionRate - a.subscriptionRate);
  clusters.forEach((c, i) => {
    c.label = `Segment ${i + 1}`;
  });
  // Re-map labels
  const idMap = new Map<number, number>();
  clusters.forEach((c, newIdx) => {
    const oldIdx = c.id;
    idMap.set(oldIdx, newIdx);
  });
  const newLabels = labels.map((l) => idMap.get(l) ?? 0);

  return { clusters, labels: newLabels, features: features.map((f) => f), iterations: iter };
}

function dist(a: number[], b: number[]): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += (a[i] - b[i]) ** 2;
  return s;
}

export function describeCluster(cluster: Cluster, records: BankRecord[], features: string[]): Record<string, { mean: number; label: string }> {
  const out: Record<string, { mean: number; label: string }> = {};
  for (let f = 0; f < features.length; f++) {
    const vals = cluster.members.map((i) => Number(records[i][features[f] as keyof BankRecord]));
    const mean = vals.reduce((a, b) => a + b, 0) / (vals.length || 1);
    const feat = features[f];
    let label = '';
    if (feat === 'age') {
      label = mean < 35 ? 'Young' : mean < 50 ? 'Middle-aged' : 'Senior';
    } else if (feat === 'duration') {
      label = mean < 180 ? 'Short calls' : mean < 400 ? 'Medium calls' : 'Long calls';
    } else if (feat === 'campaign') {
      label = mean <= 2 ? 'Low contact freq' : mean <= 5 ? 'Medium freq' : 'High freq';
    } else if (feat === 'euribor3m') {
      label = mean < 3 ? 'Low rate env' : mean < 5 ? 'Mid rate env' : 'High rate env';
    } else {
      label = mean.toFixed(1);
    }
    out[feat] = { mean, label };
  }
  return out;
}
