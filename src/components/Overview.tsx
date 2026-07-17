import { Users, Phone, CheckCircle2, Percent, Clock, Repeat } from 'lucide-react';
import type { BankRecord } from '../lib/parse';
import { formatInt, formatPct, mean, median, stdDev, valueCounts, MONTH_ORDER } from '../lib/stats';
import { Card, KPICard } from './Card';
import { BarChart, Donut, LineChart } from './Charts';

interface OverviewProps {
  records: BankRecord[];
}

export function Overview({ records }: OverviewProps) {
  const total = records.length;
  const yesCount = records.filter((r) => r.y === 'yes').length;
  const subscriptionRate = yesCount / total;
  const avgDuration = mean(records.map((r) => r.duration));
  const medCampaign = median(records.map((r) => r.campaign));
  const avgAge = mean(records.map((r) => r.age));
  const ageStd = stdDev(records.map((r) => r.age));

  const jobCounts = valueCounts(records, 'job').slice(0, 8);
  const contactCounts = valueCounts(records, 'contact');
  const monthCounts = valueCounts(records, 'month');
  const sortedMonths = MONTH_ORDER.map((m) => monthCounts.find((c) => c.key === m)).filter(Boolean) as typeof monthCounts;
  const monthData = sortedMonths.map((m) => ({ label: m.key, value: m.count }));
  const monthConvData = sortedMonths.map((m) => ({ label: m.key, value: m.rate * 100 }));

  const poutcomeCounts = valueCounts(records, 'poutcome');

  // Sparkline data (monthly contacts)
  const sparkData = sortedMonths.map((m) => m.count);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-[rgb(var(--text-primary))]">Campaign Overview</h2>
        <p className="text-sm text-[rgb(var(--text-muted))] mt-1">
          End-to-end snapshot of the Portuguese bank's telephone marketing campaign — {formatInt(total)} client contacts across 21 attributes.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <KPICard label="Total Contacts" value={formatInt(total)} icon={<Users className="h-5 w-5 text-brand-600" />} accent="brand" sparkline={sparkData} />
        <KPICard label="Subscriptions" value={formatInt(yesCount)} delta={`${formatPct(subscriptionRate)} of total`} trend="up" icon={<CheckCircle2 className="h-5 w-5 text-success-600" />} accent="success" />
        <KPICard label="Conversion Rate" value={formatPct(subscriptionRate, 2)} delta="baseline" trend="neutral" icon={<Percent className="h-5 w-5 text-accent-600" />} accent="accent" />
        <KPICard label="Avg Call Duration" value={`${avgDuration.toFixed(0)}s`} delta={`median ${median(records.map((r) => r.duration)).toFixed(0)}s`} trend="neutral" icon={<Clock className="h-5 w-5 text-warning-600" />} accent="warning" />
        <KPICard label="Median Contacts" value={medCampaign.toFixed(0)} delta="per client" trend="neutral" icon={<Repeat className="h-5 w-5 text-brand-600" />} accent="brand" />
        <KPICard label="Avg Client Age" value={`${avgAge.toFixed(1)} yrs`} delta={`σ ${ageStd.toFixed(1)}`} trend="neutral" icon={<Users className="h-5 w-5 text-[rgb(var(--text-muted))]" />} accent="ink" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card title="Subscription Outcome" subtitle="Term deposit acceptance across all contacts" className="lg:col-span-1">
          <Donut
            segments={[
              { label: 'Subscribed', value: yesCount, color: '#10b981' },
              { label: 'Declined', value: total - yesCount, color: '#eceef2' },
            ]}
            centerValue={formatPct(subscriptionRate, 1)}
            centerLabel="conversion"
          />
        </Card>

        <Card title="Contacts by Month" subtitle="Seasonality of campaign outreach" className="lg:col-span-2">
          <LineChart data={monthData} height={240} formatValue={(v) => `${formatInt(v)} contacts`} />
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="Top Job Categories" subtitle="Client occupation distribution (top 8)">
          <BarChart
            data={jobCounts.map((c) => ({ label: c.key, value: c.count, secondary: c.yes }))}
            height={240}
            showSecondary
            formatValue={(v) => `${formatInt(v)} clients`}
          />
          <div className="mt-3 flex items-center gap-4 text-xs text-[rgb(var(--text-muted))]">
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-brand-600" /> Total</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-success-500" /> Subscribed</span>
          </div>
        </Card>

        <Card title="Previous Campaign Outcome" subtitle="Effect of prior contact outcomes on subscription">
          <div className="space-y-4">
            {poutcomeCounts.map((c) => {
              const pct = c.count / total;
              return (
                <div key={c.key}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-[rgb(var(--text-secondary))] capitalize">{c.key}</span>
                    <span className="font-mono text-[rgb(var(--text-muted))]">{formatInt(c.count)} · {formatPct(c.rate)} subscribed</span>
                  </div>
                  <div className="h-2.5 bg-[rgb(var(--border-base))] bg-opacity-50 rounded-full overflow-hidden">
                    <div className="h-full rounded-full bg-gradient-to-r from-brand-500 to-brand-700 animate-grow-x origin-left" style={{ width: `${pct * 100}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-4 pt-4 border-t border-[rgb(var(--border-base))] border-opacity-50 text-xs text-[rgb(var(--text-muted))]">
            <Phone className="inline h-3.5 w-3.5 mr-1 -mt-0.5" />
            {contactCounts[0]?.key === 'cellular' ? 'Mobile-first outreach:' : 'Contact method:'}{' '}
            {contactCounts.map((c) => `${c.key} ${formatPct(c.count / total)}`).join(' · ')}
          </div>
        </Card>
      </div>

      <Card title="Monthly Conversion Rate Trend" subtitle="Subscription rate percentage by month">
        <LineChart data={monthConvData} height={200} color="#10b981" formatValue={(v) => `${v.toFixed(1)}% conversion`} />
      </Card>
    </div>
  );
}
