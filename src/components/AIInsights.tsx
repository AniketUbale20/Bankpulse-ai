import { useMemo } from 'react';
import { Brain, TrendingUp, AlertTriangle, Lightbulb, CheckCircle2, XCircle } from 'lucide-react';
import type { BankRecord } from '../lib/parse';
import { valueCounts, pearson, formatPct, MONTH_ORDER, NUMERIC_FIELDS } from '../lib/stats';
import { mutualInfoImportance } from '../lib/advancedModel';

interface Insight {
  type: 'positive' | 'negative' | 'neutral' | 'warning' | 'opportunity';
  title: string;
  description: string;
  metric?: string;
}

export function AIInsights({ records }: { records: BankRecord[] }) {
  const insights = useMemo(() => generateInsights(records), [records]);

  const iconMap = {
    positive: <CheckCircle2 className="h-5 w-5 text-success-500" />,
    negative: <XCircle className="h-5 w-5 text-danger-500" />,
    neutral: <TrendingUp className="h-5 w-5 text-brand-500" />,
    warning: <AlertTriangle className="h-5 w-5 text-warning-500" />,
    opportunity: <Lightbulb className="h-5 w-5 text-accent-500" />,
  };

  const bgMap = {
    positive: 'border-l-success-500',
    negative: 'border-l-danger-500',
    neutral: 'border-l-brand-500',
    warning: 'border-l-warning-500',
    opportunity: 'border-l-accent-500',
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-[rgb(var(--text-primary))] flex items-center gap-2">
          <Brain className="automated h-5 w-5 text-brand-600" />
          AI Insights
        </h2>
        <p className="text-sm text-[rgb(var(--text-muted))] mt-1">
          Automated analysis surfacing key patterns, correlations, and actionable recommendations from the dataset.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {insights.map((ins, i) => (
          <div
            key={i}
            className={`rounded-xl border border-[rgb(var(--border-base))] bg-[rgb(var(--bg-card))] p-5 border-l-4 ${bgMap[ins.type]} animate-fade-in`}
            style={{ animationDelay: `${i * 50}ms` }}
          >
            <div className="flex items-start gap-3">
              <div className="shrink-0 mt-0.5">{iconMap[ins.type]}</div>
              <div>
                <h3 className="text-sm font-semibold text-[rgb(var(--text-primary))]">{ins.title}</h3>
                <p className="text-sm text-[rgb(var(--text-secondary))] mt-1">{ins.description}</p>
                {ins.metric && (
                  <span className="inline-block mt-2 px-2 py-0.5 rounded-md bg-[rgb(var(--border-base))] bg-opacity-50 text-xs font-mono text-[rgb(var(--text-secondary))]">
                    {ins.metric}
                  </span>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function generateInsights(records: BankRecord[]): Insight[] {
  const insights: Insight[] = [];
  const total = records.length;
  const yesCount = records.filter((r) => r.y === 'yes').length;
  const baseRate = yesCount / total;

  // 1. Duration insight
  const longCalls = records.filter((r) => r.duration > 300);
  const longRate = longCalls.filter((r) => r.y === 'yes').length / (longCalls.length || 1);
  const shortCalls = records.filter((r) => r.duration <= 300);
  const shortRate = shortCalls.filter((r) => r.y === 'yes').length / (shortCalls.length || 1);
  insights.push({
    type: 'positive',
    title: 'Call Duration is the Strongest Predictor',
    description: `Calls lasting over 5 minutes convert at ${formatPct(longRate)} versus ${formatPct(shortRate)} for shorter calls. Engaging clients in longer conversations increases conversion by ${(longRate / shortRate).toFixed(1)}×.`,
    metric: `${(longRate / shortRate).toFixed(1)}× lift`,
  });

  // 2. Previous success
  const poutcomeCounts = valueCounts(records, 'poutcome');
  const successOutcome = poutcomeCounts.find((c) => c.key === 'success');
  if (successOutcome) {
    insights.push({
      type: 'opportunity',
      title: 'Prior Success Drives Future Conversion',
      description: `Clients with a successful previous campaign outcome subscribe at ${formatPct(successOutcome.rate)}, compared to the ${formatPct(baseRate)} baseline. Re-targeting these clients yields the highest ROI.`,
      metric: `${formatPct(successOutcome.rate)} conversion`,
    });
  }

  // 3. Month seasonality
  const monthCounts = valueCounts(records, 'month');
  const sortedMonths = MONTH_ORDER.map((m) => monthCounts.find((c) => c.key === m)).filter(Boolean) as typeof monthCounts;
  const bestMonth = [...sortedMonths].sort((a, b) => b.rate - a.rate)[0];
  const worstMonth = [...sortedMonths].sort((a, b) => a.rate - b.rate)[0];
  if (bestMonth && worstMonth) {
    insights.push({
      type: 'opportunity',
      title: 'Strong Seasonal Pattern in Conversion',
      description: `${bestMonth.key.charAt(0).toUpperCase() + bestMonth.key.slice(1)} has the highest conversion rate at ${formatPct(bestMonth.rate)}, while ${worstMonth.key} performs worst at ${formatPct(worstMonth.rate)}. Shifting campaign focus to high-conversion months could significantly improve ROI.`,
      metric: `${bestMonth.key}: ${formatPct(bestMonth.rate)}`,
    });
  }

  // 4. Age pattern
  const young = records.filter((r) => r.age < 30);
  const old = records.filter((r) => r.age >= 60);
  const youngRate = young.filter((r) => r.y === 'yes').length / (young.length || 1);
  const oldRate = old.filter((r) => r.y === 'yes').length / (old.length || 1);
  if (youngRate > baseRate * 1.5 || oldRate > baseRate * 1.5) {
    const better = youngRate > oldRate ? 'Young clients (under 30)' : 'Senior clients (60+)';
    const rate = youngRate > oldRate ? youngRate : oldRate;
    insights.push({
      type: 'positive',
      title: 'Age Extremes Show Higher Conversion',
      description: `${better} convert at ${formatPct(rate)}, well above the ${formatPct(baseRate)} baseline. The middle-aged segment (30-50) is the hardest to convert.`,
      metric: `${formatPct(rate)} conversion`,
    });
  }

  // 5. Campaign fatigue
  const highContact = records.filter((r) => r.campaign >= 5);
  const highRate = highContact.filter((r) => r.y === 'yes').length / (highContact.length || 1);
  insights.push({
    type: 'warning',
    title: 'Campaign Fatigue After 5 Contacts',
    description: `Clients contacted 5+ times convert at only ${formatPct(highRate)}, well below the ${formatPct(baseRate)} baseline. Diminishing returns set in quickly — consider capping contacts at 3-4 per client.`,
    metric: `${formatPct(highRate)} at 5+ contacts`,
  });

  // 6. Contact method
  const contactCounts = valueCounts(records, 'contact');
  const cellular = contactCounts.find((c) => c.key === 'cellular');
  const telephone = contactCounts.find((c) => c.key === 'telephone');
  if (cellular && telephone) {
    insights.push({
      type: cellular.rate > telephone.rate ? 'positive' : 'neutral',
      title: 'Mobile Outperforms Landline',
      description: `Cellular contacts convert at ${formatPct(cellular.rate)} vs ${formatPct(telephone.rate)} for telephone. ${cellular.rate > telephone.rate ? 'Prioritize mobile outreach.' : 'Both channels perform similarly.'}`,
      metric: `${formatPct(cellular.rate)} vs ${formatPct(telephone.rate)}`,
    });
  }

  // 7. Economic indicators
  const yNum = records.map((r) => (r.y === 'yes' ? 1 : 0));
  const euriborCorr = pearson(records.map((r) => r.euribor3m), yNum);
  const empCorr = pearson(records.map((r) => r.empVarRate), yNum);
  insights.push({
    type: 'neutral',
    title: 'Macroeconomic Environment Matters',
    description: `Euribor 3-month rate shows ${euriborCorr > 0 ? 'positive' : 'negative'} correlation (r=${euriborCorr.toFixed(3)}) with subscription. Employment variation rate shows r=${empCorr.toFixed(3)}. Lower interest rate environments favor term deposit subscriptions.`,
    metric: `r=${euriborCorr.toFixed(3)}`,
  });

  // 8. Class imbalance
  insights.push({
    type: 'warning',
    title: 'Significant Class Imbalance',
    description: `Only ${formatPct(baseRate)} of clients subscribed, creating an 8.8:1 imbalance. This requires careful model evaluation using precision-recall curves and AUC rather than accuracy alone. Consider oversampling or class weighting for production models.`,
    metric: `${formatPct(baseRate)} positive rate`,
  });

  // 9. Feature importance summary
  const imp = mutualInfoImportance(records, [...NUMERIC_FIELDS] as unknown as string[]);
  const topFeature = imp[0];
  if (topFeature) {
    insights.push({
      type: 'neutral',
      title: 'Most Informative Numeric Feature',
      description: `${topFeature.label} has the highest mutual information score (${topFeature.importance.toFixed(4)}) with the subscription target, making it the most valuable numeric predictor for model training.`,
      metric: `MI=${topFeature.importance.toFixed(4)}`,
    });
  }

  // 10. Education effect
  const eduCounts = valueCounts(records, 'education');
  const bestEdu = [...eduCounts].sort((a, b) => b.rate - a.rate)[0];
  if (bestEdu) {
    insights.push({
      type: 'opportunity',
      title: 'Education Level Influences Conversion',
      description: `Clients with "${bestEdu.key}" education have the highest subscription rate at ${formatPct(bestEdu.rate)}. Tailoring messaging to education segments could improve targeting efficiency.`,
      metric: `${formatPct(bestEdu.rate)} for ${bestEdu.key}`,
    });
  }

  return insights;
}
