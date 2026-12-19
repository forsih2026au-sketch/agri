import { useMemo, useState, type FormEvent } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Brain, Download, Loader2 } from 'lucide-react';
import type {
  AdminStateSnapshot,
  AiInsightResult,
} from '../../types';
import { apiRequest } from '../../lib/api';
import {
  buildCsv,
  computeLossMetrics,
  formatINR,
  formatKg,
} from '../../lib/domain';

interface IntelligenceProps {
  data: AdminStateSnapshot;
  token: string | null;
}

export function PostHarvestIntelligenceView({ data, token }: IntelligenceProps) {
  const [selectedBatchId, setSelectedBatchId] = useState(data.produceBatches[0]?.id || '');
  const [question, setQuestion] = useState('');
  const [mode, setMode] = useState<'auto' | 'simulated'>(data.aiConfigured ? 'auto' : 'simulated');
  const [loading, setLoading] = useState(false);
  const [insight, setInsight] = useState<AiInsightResult | null>(null);
  const [error, setError] = useState('');

  const lossMetrics = computeLossMetrics(data.lossRecords);

  const stageLosses = useMemo(() => {
    const map = new Map<string, { stage: string; physicalLossKg: number; rescuedKg: number }>();
    for (const rec of data.lossRecords) {
      const cur = map.get(rec.stage) || { stage: rec.stage, physicalLossKg: 0, rescuedKg: 0 };
      cur.physicalLossKg += rec.physicalLossKg;
      cur.rescuedKg += rec.rescuedKg;
      map.set(rec.stage, cur);
    }
    return Array.from(map.values());
  }, [data.lossRecords]);

  const handleAnalyze = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<AiInsightResult>('/api/ai/analyze', {
        method: 'POST',
        token,
        body: { batchId: selectedBatchId, question, mode },
      });
      setInsight(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to run post-harvest analysis.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#14231B]">Post-Harvest Intelligence</h1>
          <p className="mt-0.5 text-sm text-[#56645B]">
            Simulated crop quality inspections, shelf-life risk modeling, smart allocation splits, and AI-assisted guidance.
          </p>
        </div>
        <span className="text-xs text-[#56645B]">
          {data.aiConfigured ? 'Gemini API ready (server-side)' : 'Simulated deterministic engine active'}
        </span>
      </div>

      {/* Distinct Loss Accounting KPIs */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-[#E2E6DE] bg-white p-4">
          <p className="text-xs text-[#56645B]">Received basis (unique batches)</p>
          <p className="mt-1 font-display text-2xl font-bold tabular-nums">{formatKg(lossMetrics.totalReceivedBasisKg)}</p>
        </div>
        <div className="rounded-xl border border-[#E2E6DE] bg-white p-4">
          <p className="text-xs text-[#56645B]">Physical quantity lost</p>
          <p className="mt-1 font-display text-2xl font-bold text-[#B91C1C] tabular-nums">{formatKg(lossMetrics.physicalLossKg)}</p>
          <p className="text-[11px] text-[#56645B] tabular-nums">{lossMetrics.physicalLossRatePct}% of basis</p>
        </div>
        <div className="rounded-xl border border-[#E2E6DE] bg-white p-4">
          <p className="text-xs text-[#56645B]">Downgraded (quality tier)</p>
          <p className="mt-1 font-display text-2xl font-bold text-[#B45309] tabular-nums">{formatKg(lossMetrics.downgradedKg)}</p>
        </div>
        <div className="rounded-xl border border-[#E2E6DE] bg-white p-4">
          <p className="text-xs text-[#56645B]">Rescued via redistribution</p>
          <p className="mt-1 font-display text-2xl font-bold text-[#15803D] tabular-nums">{formatKg(lossMetrics.rescuedKg)}</p>
          <p className="text-[11px] text-[#56645B] tabular-nums">Economic loss: {formatINR(lossMetrics.economicLossINR)}</p>
        </div>
      </div>

      {/* Interactive Post-Harvest Advisor */}
      <div className="rounded-xl border border-[#E2E6DE] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E7F3EB] text-[#14532D]">
              <Brain className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-[#14231B]">Batch Risk &amp; Recommendation Advisor</h2>
              <p className="text-xs text-[#56645B]">Analyze any produce batch using live Gemini (when configured) or the clearly labeled simulated engine.</p>
            </div>
          </div>
          <div className="flex items-center gap-1 rounded-lg bg-[#F0F2ED] p-1 text-xs">
            <button
              type="button"
              onClick={() => setMode('simulated')}
              className={`rounded-md px-2.5 py-1 font-medium ${mode === 'simulated' ? 'bg-white shadow-sm text-[#14231B]' : 'text-[#56645B]'}`}
            >
              Simulated Engine
            </button>
            <button
              type="button"
              onClick={() => setMode('auto')}
              className={`rounded-md px-2.5 py-1 font-medium ${mode === 'auto' ? 'bg-white shadow-sm text-[#14231B]' : 'text-[#56645B]'}`}
            >
              Gemini Analysis
            </button>
          </div>
        </div>

        <form onSubmit={handleAnalyze} className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-12">
          <select
            aria-label="Select batch to analyze"
            value={selectedBatchId}
            onChange={(e) => setSelectedBatchId(e.target.value)}
            className="rounded-lg border border-[#D4DAD0] bg-white px-3 py-2 text-xs md:col-span-4"
          >
            {data.produceBatches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.id} — {b.crop} ({b.quantityAvailableKg} kg · {b.status})
              </option>
            ))}
          </select>
          <input
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Optional question (e.g. Should we divert to puree processing?)"
            className="rounded-lg border border-[#D4DAD0] px-3 py-2 text-xs md:col-span-6"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#14532D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F3F22] disabled:opacity-60 md:col-span-2"
          >
            {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Run Analysis
          </button>
        </form>

        {error && (
          <div role="alert" className="mt-4 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-2.5 text-xs text-[#B91C1C]">
            {error}
          </div>
        )}

        {insight && (
          <div className="mt-4 rounded-xl border border-[#DCE6DC] bg-[#F6F9F5] p-4 space-y-2.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-[#14231B]">{insight.summary}</span>
              <span className={`font-semibold uppercase ${insight.riskLevel === 'critical' ? 'text-[#B91C1C]' : insight.riskLevel === 'high' ? 'text-[#C2410C]' : insight.riskLevel === 'moderate' ? 'text-[#B45309]' : 'text-[#15803D]'}`}>
                {insight.riskLevel} risk · {insight.recommendedChannel}
              </span>
            </div>
            <ul className="list-disc pl-5 space-y-1 text-[#14231B]">
              {insight.recommendations.map((rec, i) => (
                <li key={i}>{rec}</li>
              ))}
            </ul>
            <p className="text-[11px] text-[#56645B] border-t border-[#E2E6DE] pt-2">
              {insight.allocationNote} — <em>{insight.modelNote}</em>
            </p>
          </div>
        )}
      </div>

      {/* Inspections + Loss by Stage */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="rounded-xl border border-[#E2E6DE] bg-white p-5 lg:col-span-7">
          <h2 className="font-display text-base font-bold text-[#14231B]">
            Crop Quality Inspections &amp; Allocation Splits
          </h2>
          <p className="mt-0.5 text-xs text-[#56645B]">Simulated visual inspection assessments (no camera defect claim)</p>
          <div className="mt-4 space-y-4">
            {data.qualityInspections.map((q) => {
              const total =
                q.allocationSplit.freshRetailKg +
                q.allocationSplit.processingKg +
                q.allocationSplit.inspectionHoldKg +
                q.allocationSplit.rejectedKg;
              const pct = (v: number) => (total > 0 ? (v / total) * 100 : 0);
              return (
                <div key={q.id} className="border-b border-[#E2E6DE] pb-3.5 last:border-b-0 last:pb-0">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#14231B]">
                      {q.crop} · <span className="font-mono text-[#14532D]">{q.batchId}</span>
                    </span>
                    <span className="font-medium text-[#56645B]">
                      {q.classification} · {q.confidencePct}% (simulated)
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-[#56645B]">{q.recommendedAction}</p>
                  <div className="mt-2 flex h-2 w-full overflow-hidden rounded-full bg-[#ECEFE9]">
                    <div style={{ width: `${pct(q.allocationSplit.freshRetailKg)}%` }} className="bg-[#15803D]" title="Fresh retail" />
                    <div style={{ width: `${pct(q.allocationSplit.processingKg)}%` }} className="bg-[#D97706]" title="Processing" />
                    <div style={{ width: `${pct(q.allocationSplit.inspectionHoldKg)}%` }} className="bg-[#1D4ED8]" title="Inspection hold" />
                    <div style={{ width: `${pct(q.allocationSplit.rejectedKg)}%` }} className="bg-[#B91C1C]" title="Rejected" />
                  </div>
                  <p className="mt-1 text-[10px] text-[#56645B] tabular-nums">
                    Retail {q.allocationSplit.freshRetailKg} kg · Processing {q.allocationSplit.processingKg} kg · Inspect {q.allocationSplit.inspectionHoldKg} kg · Reject {q.allocationSplit.rejectedKg} kg
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-xl border border-[#E2E6DE] bg-white p-5 lg:col-span-5">
          <h2 className="font-display text-base font-bold text-[#14231B]">Loss vs Rescued by Stage</h2>
          <p className="mt-0.5 text-xs text-[#56645B]">Physical loss separated from rescued alternative-channel volume</p>
          <div className="mt-4 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stageLosses} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E8ECE5" />
                <XAxis dataKey="stage" tick={{ fontSize: 11, fill: '#56645B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#56645B' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 10, borderColor: '#E2E6DE', fontSize: 12 }} />
                <Bar dataKey="physicalLossKg" name="Physical Loss (kg)" fill="#B91C1C" radius={[4, 4, 0, 0]} />
                <Bar dataKey="rescuedKg" name="Rescued (kg)" fill="#15803D" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Spoilage Risk Queue */}
      <div className="overflow-x-auto rounded-xl border border-[#E2E6DE] bg-white">
        <table className="w-full min-w-[700px] text-left text-xs">
          <thead>
            <tr className="border-b border-[#E2E6DE] bg-[#F7F8F5] text-[#56645B]">
              <th className="px-4 py-3 font-semibold">Batch ID</th>
              <th className="px-4 py-3 font-semibold">Crop</th>
              <th className="px-4 py-3 font-semibold text-right">Remaining</th>
              <th className="px-4 py-3 font-semibold text-right">Risk Index</th>
              <th className="px-4 py-3 font-semibold">Recommended Channel</th>
              <th className="px-4 py-3 font-semibold">Assessment (Simulated)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E6DE]">
            {data.spoilageAssessments.map((s) => (
              <tr key={s.id} className="hover:bg-[#FAFAF7]">
                <td className="px-4 py-3 font-mono font-semibold text-[#14532D]">{s.batchId}</td>
                <td className="px-4 py-3 font-medium text-[#14231B]">{s.crop}</td>
                <td className="px-4 py-3 text-right font-mono tabular-nums">{s.remainingDays}d</td>
                <td className={`px-4 py-3 text-right font-mono font-semibold tabular-nums ${s.riskLevel === 'critical' ? 'text-[#B91C1C]' : s.riskLevel === 'high' ? 'text-[#C2410C]' : s.riskLevel === 'moderate' ? 'text-[#B45309]' : 'text-[#15803D]'}`}>
                  {s.riskScore}/100
                </td>
                <td className="px-4 py-3 font-medium text-[#14231B]">{s.recommendedChannel}</td>
                <td className="px-4 py-3 text-[#56645B]">{s.rationale}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AnalyticsReportsView({ data }: { data: AdminStateSnapshot }) {
  const [range, setRange] = useState<'today' | '7d' | '30d'>('30d');

  const monthTrend = useMemo(() => {
    const months = ['Sep 2026', 'Oct 2026', 'Nov 2026', 'Dec 2026'];
    return months.map((m) => {
      const recs = data.lossRecords.filter((l) => l.month === m);
      return {
        month: m.replace(' 2026', ''),
        physicalLoss: recs.reduce((s, r) => s + r.physicalLossKg, 0),
        rescued: recs.reduce((s, r) => s + r.rescuedKg, 0),
        downgraded: recs.reduce((s, r) => s + r.downgradedKg, 0),
      };
    });
  }, [data.lossRecords]);

  const orderRevenue = useMemo(() => {
    const totalRev = data.customerOrders
      .filter((o) => o.status !== 'Cancelled')
      .reduce((s, o) => s + o.totalAmount, 0);
    const mult = range === 'today' ? 0.25 : range === '7d' ? 0.65 : 1;
    return [
      { period: 'Wk 1', revenue: Math.round(totalRev * 0.22 * mult), orders: Math.max(2, Math.round(data.customerOrders.length * 0.2 * mult)) },
      { period: 'Wk 2', revenue: Math.round(totalRev * 0.26 * mult), orders: Math.max(3, Math.round(data.customerOrders.length * 0.25 * mult)) },
      { period: 'Wk 3', revenue: Math.round(totalRev * 0.24 * mult), orders: Math.max(2, Math.round(data.customerOrders.length * 0.24 * mult)) },
      { period: 'Wk 4', revenue: Math.round(totalRev * 0.28 * mult), orders: Math.max(3, Math.round(data.customerOrders.length * 0.31 * mult)) },
    ];
  }, [data.customerOrders, range]);

  const downloadCsvFile = (filename: string, csvContent: string) => {
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const exportInventory = () => {
    const csv = buildCsv(
      ['Batch ID', 'Crop', 'Farmer', 'Origin', 'Received kg', 'Available kg', 'Reserved kg', 'Grade', 'Expiry', 'Status'],
      data.produceBatches.map((b) => [
        b.id, b.crop, b.farmerName, `${b.village}, ${b.district}`, b.quantityReceivedKg, b.quantityAvailableKg, b.quantityReservedKg, b.qualityGrade, b.expiryDate, b.status,
      ])
    );
    downloadCsvFile('agrisaathi-inventory-report.csv', csv);
  };

  const exportLosses = () => {
    const csv = buildCsv(
      ['Loss ID', 'Batch ID', 'Crop', 'Stage', 'Month', 'Basis kg', 'Physical Loss kg', 'Downgraded kg', 'Rescued kg', 'Economic Loss INR', 'Reason'],
      data.lossRecords.map((l) => [
        l.id, l.batchId, l.crop, l.stage, l.month, l.receivedBasisKg, l.physicalLossKg, l.downgradedKg, l.rescuedKg, l.economicLossINR, l.reason,
      ])
    );
    downloadCsvFile('agrisaathi-loss-report.csv', csv);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#14231B]">Analytics &amp; Reports</h1>
          <p className="mt-0.5 text-sm text-[#56645B]">
            Exportable operational CSV reports and trends across supply, losses, rescues, and customer revenue.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-lg bg-[#ECEFE9] p-1 text-xs">
            {([['today', 'Today'], ['7d', 'Last 7 days'], ['30d', 'Last 30 days']] as const).map(([k, lbl]) => (
              <button key={k} type="button" onClick={() => setRange(k)} className={`rounded-md px-2.5 py-1 font-medium ${range === k ? 'bg-white shadow-sm text-[#14231B]' : 'text-[#56645B]'}`}>
                {lbl}
              </button>
            ))}
          </div>
          <button type="button" onClick={exportInventory} className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4DAD0] bg-white px-3 py-1.5 text-xs font-medium hover:bg-[#F0F2ED]">
            <Download className="h-3.5 w-3.5" /> Inventory CSV
          </button>
          <button type="button" onClick={exportLosses} className="inline-flex items-center gap-1.5 rounded-lg bg-[#14532D] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0F3F22]">
            <Download className="h-3.5 w-3.5" /> Loss Report CSV
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="rounded-xl border border-[#E2E6DE] bg-white p-5">
          <h2 className="font-display text-base font-bold text-[#14231B]">Revenue Trend (Simulated)</h2>
          <p className="text-xs text-[#56645B]">Customer order value across selected window</p>
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={orderRevenue} margin={{ top: 8, right: 16, left: -8, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E8ECE5" />
                <XAxis dataKey="period" tick={{ fontSize: 11, fill: '#56645B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#56645B' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 10, borderColor: '#E2E6DE', fontSize: 12 }} />
                <Line type="monotone" dataKey="revenue" name="Revenue (₹)" stroke="#14532D" strokeWidth={2.5} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-[#E2E6DE] bg-white p-5">
          <h2 className="font-display text-base font-bold text-[#14231B]">Monthly Loss vs Rescue Trend</h2>
          <p className="text-xs text-[#56645B]">Separated physical loss, downgraded, and rescued quantities (kg)</p>
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthTrend} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E8ECE5" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#56645B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#56645B' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 10, borderColor: '#E2E6DE', fontSize: 12 }} />
                <Bar dataKey="physicalLoss" name="Physical Loss (kg)" fill="#B91C1C" radius={[4, 4, 0, 0]} />
                <Bar dataKey="downgraded" name="Downgraded (kg)" fill="#D97706" radius={[4, 4, 0, 0]} />
                <Bar dataKey="rescued" name="Rescued (kg)" fill="#15803D" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Vehicle Performance Summary */}
      <div className="overflow-x-auto rounded-xl border border-[#E2E6DE] bg-white">
        <div className="border-b border-[#E2E6DE] px-5 py-3.5">
          <h2 className="font-display text-base font-bold text-[#14231B]">Vehicle Fleet Performance</h2>
        </div>
        <table className="w-full min-w-[680px] text-left text-xs">
          <thead>
            <tr className="border-b border-[#E2E6DE] bg-[#F7F8F5] text-[#56645B]">
              <th className="px-4 py-3 font-semibold">Vehicle</th>
              <th className="px-4 py-3 font-semibold">Driver</th>
              <th className="px-4 py-3 font-semibold">Type</th>
              <th className="px-4 py-3 font-semibold text-right">Capacity</th>
              <th className="px-4 py-3 font-semibold">Current Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E6DE]">
            {data.vehicles.map((v) => (
              <tr key={v.id} className="hover:bg-[#FAFAF7]">
                <td className="px-4 py-2.5 font-mono font-semibold text-[#14231B]">{v.registrationNumber}</td>
                <td className="px-4 py-2.5 text-[#14231B]">{v.driverName}</td>
                <td className="px-4 py-2.5 text-[#56645B]">{v.type}</td>
                <td className="px-4 py-2.5 text-right font-mono tabular-nums">{v.capacityKg} kg</td>
                <td className="px-4 py-2.5 font-medium text-[#14532D]">{v.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
