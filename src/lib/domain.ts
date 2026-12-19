import type {
  CollectionStatus,
  CropStorageProfile,
  LossRecord,
  OrderStatus,
  ProduceBatch,
  StorageCondition,
} from '../types';

export const ORDER_STATUS_STEPS: OrderStatus[] = [
  'Order Placed',
  'Order Confirmed',
  'Processing',
  'Packed',
  'Out for Delivery',
  'Delivered',
];

export const COLLECTION_STATUS_STEPS: CollectionStatus[] = [
  'Scheduled',
  'Vehicle Assigned',
  'Collection Started',
  'Collected',
  'Received at Collection Centre',
];

export function getCropCode(cropName: string): string {
  const cleaned = cropName.replace(/[^a-zA-Z]/g, '').toUpperCase();
  return (cleaned.slice(0, 3) || 'CRP').padEnd(3, 'X');
}

export function generateBatchId(cropName: string, year: number, sequence: number): string {
  const code = getCropCode(cropName);
  const seq = String(Math.max(1, Math.floor(sequence))).padStart(3, '0');
  return `AGR-${code}-${year}-${seq}`;
}

export interface StorageEvaluation {
  condition: StorageCondition;
  reasons: string[];
}

/**
 * Evaluates a storage compartment against its crop-specific recommended profile.
 * Never uses a one-size-fits-all temperature threshold.
 */
export function evaluateStorageCondition(
  tempC: number,
  humidityPct: number,
  occupancyPct: number,
  profile: CropStorageProfile
): StorageEvaluation {
  const reasons: string[] = [];
  let severity = 0; // 0=optimal, 1=moderate, 2=warning, 3=critical

  const tempSpan = Math.max(1, profile.maxTempC - profile.minTempC);
  const humSpan = Math.max(2, profile.maxHumidityPct - profile.minHumidityPct);
  const tempBuffer = Math.min(0.8, tempSpan * 0.2);
  const humBuffer = Math.min(2, humSpan * 0.2);

  if (tempC > profile.maxTempC + 3 || tempC < profile.minTempC - 3) {
    severity = Math.max(severity, 3);
    reasons.push(
      `Temperature ${tempC.toFixed(1)}°C is critically outside ${profile.minTempC}–${profile.maxTempC}°C`
    );
  } else if (tempC > profile.maxTempC || tempC < profile.minTempC) {
    severity = Math.max(severity, 2);
    reasons.push(
      `Temperature ${tempC.toFixed(1)}°C is outside recommended ${profile.minTempC}–${profile.maxTempC}°C`
    );
  } else if (tempC > profile.maxTempC - tempBuffer || tempC < profile.minTempC + tempBuffer) {
    severity = Math.max(severity, 1);
    reasons.push(`Temperature ${tempC.toFixed(1)}°C is approaching range limit`);
  }

  if (humidityPct > profile.maxHumidityPct + 7 || humidityPct < profile.minHumidityPct - 10) {
    severity = Math.max(severity, 3);
    reasons.push(
      `Humidity ${Math.round(humidityPct)}% is critically outside ${profile.minHumidityPct}–${profile.maxHumidityPct}%`
    );
  } else if (humidityPct > profile.maxHumidityPct || humidityPct < profile.minHumidityPct) {
    severity = Math.max(severity, 2);
    reasons.push(
      `Humidity ${Math.round(humidityPct)}% is outside recommended ${profile.minHumidityPct}–${profile.maxHumidityPct}%`
    );
  } else if (
    humidityPct > profile.maxHumidityPct - humBuffer ||
    humidityPct < profile.minHumidityPct + humBuffer
  ) {
    severity = Math.max(severity, 1);
    reasons.push(`Humidity ${Math.round(humidityPct)}% is approaching limit`);
  }

  if (occupancyPct >= 95) {
    severity = Math.max(severity, 3);
    reasons.push(`Capacity utilization at ${Math.round(occupancyPct)}% risks airflow restriction`);
  } else if (occupancyPct > 90) {
    severity = Math.max(severity, 2);
    reasons.push(`Storage capacity exceeds 90% (${Math.round(occupancyPct)}%)`);
  }

  const map: StorageCondition[] = ['optimal', 'moderate', 'warning', 'critical'];
  if (reasons.length === 0) {
    reasons.push(`Within ideal profile (${profile.idealTempC}°C · ${profile.idealHumidityPct}% RH)`);
  }

  return { condition: map[severity], reasons };
}

export interface CartCalculationInput {
  unitPrice: number;
  originalPrice: number;
  quantity: number;
}

export interface CartCalculationResult {
  subtotal: number;
  mrpTotal: number;
  discount: number;
  deliveryCharge: number;
  freeDeliveryGap: number;
  totalAmount: number;
}

export function calculateCartTotals(
  items: CartCalculationInput[],
  freeDeliveryThreshold = 299,
  standardDeliveryFee = 29
): CartCalculationResult {
  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * Math.max(0, item.quantity), 0);
  const mrpTotal = items.reduce(
    (sum, item) => sum + Math.max(item.unitPrice, item.originalPrice) * Math.max(0, item.quantity),
    0
  );
  const discount = Math.max(0, mrpTotal - subtotal);
  const deliveryCharge = subtotal === 0 || subtotal >= freeDeliveryThreshold ? 0 : standardDeliveryFee;
  const freeDeliveryGap = subtotal >= freeDeliveryThreshold ? 0 : Math.max(0, freeDeliveryThreshold - subtotal);
  const totalAmount = subtotal + deliveryCharge;

  return {
    subtotal: round2(subtotal),
    mrpTotal: round2(mrpTotal),
    discount: round2(discount),
    deliveryCharge: round2(deliveryCharge),
    freeDeliveryGap: round2(freeDeliveryGap),
    totalAmount: round2(totalAmount),
  };
}

export interface FefoAllocationResult {
  allocations: Array<{
    batchId: string;
    farmerName: string;
    origin: string;
    allocatedKg: number;
    expiryDate: string;
  }>;
  fulfilledKg: number;
  shortfallKg: number;
}

/**
 * First Expiring, First Out (FEFO) stock allocation across available produce batches.
 */
export function allocateBatchesFEFO(
  batches: ProduceBatch[],
  cropName: string,
  requestedKg: number
): FefoAllocationResult {
  const normalizedCrop = cropName.trim().toLowerCase();
  const eligible = batches
    .filter(
      (b) =>
        b.crop.trim().toLowerCase() === normalizedCrop &&
        b.quantityAvailableKg > 0 &&
        b.status !== 'Damaged' &&
        b.status !== 'Discarded' &&
        b.status !== 'Sold'
    )
    .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate) || a.arrivalDate.localeCompare(b.arrivalDate));

  let remaining = Math.max(0, requestedKg);
  const allocations: FefoAllocationResult['allocations'] = [];

  for (const batch of eligible) {
    if (remaining <= 0) break;
    const take = round2(Math.min(batch.quantityAvailableKg, remaining));
    if (take > 0) {
      allocations.push({
        batchId: batch.id,
        farmerName: batch.farmerName,
        origin: `${batch.village}, ${batch.district}`,
        allocatedKg: take,
        expiryDate: batch.expiryDate,
      });
      remaining = round2(remaining - take);
    }
  }

  const fulfilledKg = round2(Math.max(0, requestedKg) - remaining);
  return {
    allocations,
    fulfilledKg,
    shortfallKg: round2(remaining),
  };
}

export interface LossAnalyticsSummary {
  totalReceivedBasisKg: number;
  physicalLossKg: number;
  downgradedKg: number;
  rescuedKg: number;
  physicalLossRatePct: number;
  rescueRatePct: number;
  economicLossINR: number;
}

/**
 * Aggregates post-harvest loss records without double-counting physical loss,
 * downgraded quantity, and rescued quantity. Uses max receivedBasis per batchId.
 */
export function computeLossMetrics(records: LossRecord[]): LossAnalyticsSummary {
  const batchBasis = new Map<string, number>();
  let physicalLossKg = 0;
  let downgradedKg = 0;
  let rescuedKg = 0;
  let economicLossINR = 0;

  for (const rec of records) {
    const prevBasis = batchBasis.get(rec.batchId) ?? 0;
    if (rec.receivedBasisKg > prevBasis) {
      batchBasis.set(rec.batchId, rec.receivedBasisKg);
    }
    physicalLossKg += Math.max(0, rec.physicalLossKg);
    downgradedKg += Math.max(0, rec.downgradedKg);
    rescuedKg += Math.max(0, rec.rescuedKg);
    economicLossINR += Math.max(0, rec.economicLossINR);
  }

  const totalReceivedBasisKg = Array.from(batchBasis.values()).reduce((sum, val) => sum + val, 0);
  const physicalLossRatePct =
    totalReceivedBasisKg > 0 ? round2((physicalLossKg / totalReceivedBasisKg) * 100) : 0;
  const diversionPool = physicalLossKg + downgradedKg + rescuedKg;
  const rescueRatePct = diversionPool > 0 ? round2((rescuedKg / diversionPool) * 100) : 0;

  return {
    totalReceivedBasisKg: round2(totalReceivedBasisKg),
    physicalLossKg: round2(physicalLossKg),
    downgradedKg: round2(downgradedKg),
    rescuedKg: round2(rescuedKg),
    physicalLossRatePct,
    rescueRatePct,
    economicLossINR: Math.round(economicLossINR),
  };
}

export function daysUntil(isoDate: string, referenceDate: Date = new Date()): number {
  const target = new Date(isoDate);
  const ref = new Date(referenceDate.toISOString().slice(0, 10));
  const targetMid = new Date(target.toISOString().slice(0, 10));
  const diffMs = targetMid.getTime() - ref.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

export function computeShelfLifeRisk(
  remainingDays: number,
  baseShelfLifeDays: number,
  storageCondition: StorageCondition = 'optimal'
): { riskLevel: 'low' | 'moderate' | 'high' | 'critical'; riskScore: number; channel: string } {
  const ratio = baseShelfLifeDays > 0 ? Math.max(0, remainingDays) / baseShelfLifeDays : 0;
  let score = Math.round((1 - Math.min(1, ratio)) * 75);
  if (storageCondition === 'moderate') score += 10;
  if (storageCondition === 'warning') score += 20;
  if (storageCondition === 'critical') score += 30;
  if (remainingDays <= 1) score = Math.max(score, 90);
  score = Math.max(5, Math.min(99, score));

  if (score >= 80) {
    return {
      riskLevel: 'critical',
      riskScore: score,
      channel: remainingDays <= 0 ? 'Safe Disposal' : 'Immediate Sale',
    };
  }
  if (score >= 58) {
    return { riskLevel: 'high', riskScore: score, channel: 'Food Processing' };
  }
  if (score >= 34) {
    return { riskLevel: 'moderate', riskScore: score, channel: 'Wholesale Market' };
  }
  return { riskLevel: 'low', riskScore: score, channel: 'Fresh Retail' };
}

export function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatKg(kg: number): string {
  if (kg >= 1000) {
    return `${(kg / 1000).toFixed(2)} t`;
  }
  return `${Math.round(kg).toLocaleString('en-IN')} kg`;
}

export function formatDateShort(iso: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function formatDateTimeShort(iso: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function csvEscape(value: string | number | boolean | null | undefined): string {
  const str = String(value ?? '');
  const formulaSafe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${formulaSafe.replace(/"/g, '""')}"`;
}

export function buildCsv(headers: string[], rows: Array<Array<string | number | boolean | null | undefined>>): string {
  const head = headers.map(csvEscape).join(',');
  const body = rows.map((r) => r.map(csvEscape).join(','));
  return [head, ...body].join('\n');
}

export function buildSimulatedAiAnalysis(params: {
  crop: string;
  batchId: string;
  quantityKg: number;
  tempC: number;
  humidityPct: number;
  remainingDays: number;
  profile?: CropStorageProfile;
  question?: string;
}) {
  const { crop, batchId, quantityKg, tempC, humidityPct, remainingDays, profile, question } = params;
  const evalResult = profile
    ? evaluateStorageCondition(tempC, humidityPct, 72, profile)
    : { condition: 'optimal' as StorageCondition, reasons: ['Standard crop profile applied'] };
  const risk = computeShelfLifeRisk(remainingDays, profile?.baseShelfLifeDays ?? 10, evalResult.condition);

  const retailShare = risk.riskLevel === 'low' ? 0.85 : risk.riskLevel === 'moderate' ? 0.65 : risk.riskLevel === 'high' ? 0.42 : 0.15;
  const procShare = risk.riskLevel === 'low' ? 0.1 : risk.riskLevel === 'moderate' ? 0.25 : risk.riskLevel === 'high' ? 0.42 : 0.55;
  const inspectShare = 0.06;

  const retailKg = Math.round(quantityKg * retailShare);
  const procKg = Math.round(quantityKg * procShare);
  const inspectKg = Math.round(quantityKg * inspectShare);
  const rejectedKg = Math.max(0, quantityKg - retailKg - procKg - inspectKg);

  const recommendations: string[] = [
    risk.riskLevel === 'critical' || risk.riskLevel === 'high'
      ? `Prioritize batch ${batchId} for ${risk.channel} within the next 24 hours to minimize avoidable spoilage.`
      : `Maintain FEFO queue positioning for ${batchId}; keep prioritizing older retail allocations first.`,
    ...evalResult.reasons.map((r) =>
      evalResult.condition === 'optimal'
        ? `Condition check passed: ${r}.`
        : `Corrective check needed: ${r}. Inspect airflow dampers and recalibrate compartment setpoint.`
    ),
    `Suggested split for ${Math.round(quantityKg)} kg of ${crop}: ${retailKg} kg fresh retail, ${procKg} kg processing channel, ${inspectKg} kg visual inspection hold, ${rejectedKg} kg allowance for reject sorting.`,
  ];

  if (question && question.trim().length > 0) {
    recommendations.unshift(
      `Regarding "${question.trim().slice(0, 90)}": Based on ${tempC}°C / ${humidityPct}% RH telemetry (simulated) and ${remainingDays} estimated days left, ${risk.channel} offers the strongest freshness recovery.`
    );
  }

  return {
    summary: `Simulated post-harvest assessment for ${crop} (${batchId}): ${risk.riskLevel} spoilage risk (${risk.riskScore}/100 simulated risk index) with ~${Math.max(0, remainingDays)} days remaining under current ${tempC}°C / ${humidityPct}% RH conditions.`,
    riskLevel: risk.riskLevel,
    estimatedShelfLifeDays: Math.max(0, remainingDays),
    recommendedChannel: risk.channel,
    recommendations,
    allocationNote: `Illustrative split: ${retailKg} kg retail · ${procKg} kg processing · ${inspectKg} kg inspection · ${rejectedKg} kg discard review`,
    source: 'simulated_engine' as const,
    modelNote: 'Simulated deterministic post-harvest engine (demonstration estimate).',
    generatedAt: new Date().toISOString(),
  };
}
