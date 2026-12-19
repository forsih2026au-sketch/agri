import test from 'node:test';
import assert from 'node:assert/strict';
import {
  allocateBatchesFEFO,
  buildCsv,
  calculateCartTotals,
  computeLossMetrics,
  computeShelfLifeRisk,
  evaluateStorageCondition,
  generateBatchId,
} from './domain';
import type { CropStorageProfile, LossRecord, ProduceBatch } from '../types';

const tomatoProfile: CropStorageProfile = {
  crop: 'Tomato',
  category: 'vegetable',
  minTempC: 12,
  maxTempC: 15,
  idealTempC: 13,
  minHumidityPct: 85,
  maxHumidityPct: 90,
  idealHumidityPct: 87,
  baseShelfLifeDays: 10,
  ethyleneSensitive: true,
  notes: 'Avoid chilling below 10°C',
};

const spinachProfile: CropStorageProfile = {
  crop: 'Spinach',
  category: 'vegetable',
  minTempC: 0,
  maxTempC: 2,
  idealTempC: 1,
  minHumidityPct: 95,
  maxHumidityPct: 98,
  idealHumidityPct: 96,
  baseShelfLifeDays: 5,
  ethyleneSensitive: true,
  notes: 'High humidity leafy green profile',
};

test('generateBatchId formats standardized batch identifiers', () => {
  assert.equal(generateBatchId('Tomato', 2026, 1), 'AGR-TOM-2026-001');
  assert.equal(generateBatchId('Green chilli', 2026, 42), 'AGR-GRE-2026-042');
});

test('evaluateStorageCondition applies crop-specific ranges instead of a global range', () => {
  const tomatoOptimal = evaluateStorageCondition(13, 87, 60, tomatoProfile);
  assert.equal(tomatoOptimal.condition, 'optimal');

  // 13°C is optimal for Tomato, but critically warm for Spinach!
  const spinachAt13 = evaluateStorageCondition(13, 87, 60, spinachProfile);
  assert.equal(spinachAt13.condition, 'critical');

  // Occupancy > 90% triggers warning
  const overCapacity = evaluateStorageCondition(13, 87, 92, tomatoProfile);
  assert.equal(overCapacity.condition, 'warning');
});

test('calculateCartTotals computes discount, free delivery threshold, and totals', () => {
  const under = calculateCartTotals([{ unitPrice: 40, originalPrice: 50, quantity: 3 }]);
  assert.equal(under.subtotal, 120);
  assert.equal(under.discount, 30);
  assert.equal(under.deliveryCharge, 29);
  assert.equal(under.freeDeliveryGap, 179);
  assert.equal(under.totalAmount, 149);

  const free = calculateCartTotals([{ unitPrice: 150, originalPrice: 180, quantity: 2 }]);
  assert.equal(free.deliveryCharge, 0);
  assert.equal(free.freeDeliveryGap, 0);
  assert.equal(free.totalAmount, 300);
});

test('allocateBatchesFEFO strictly picks earliest expiring available batches', () => {
  const batches: ProduceBatch[] = [
    {
      id: 'AGR-TOM-2026-002',
      crop: 'Tomato',
      category: 'vegetable',
      farmerId: 'F1',
      farmerName: 'Farmer Two',
      village: 'Nalgonda',
      district: 'Nalgonda',
      collectionCentre: 'CC-2',
      quantityReceivedKg: 200,
      quantityAvailableKg: 200,
      quantityReservedKg: 0,
      quantityDamagedKg: 0,
      qualityGrade: 'Grade A',
      maturityStage: 'Optimal',
      harvestDate: '2026-12-16',
      arrivalDate: '2026-12-17',
      expiryDate: '2026-12-26',
      status: 'Available',
      journey: [],
    },
    {
      id: 'AGR-TOM-2026-001',
      crop: 'Tomato',
      category: 'vegetable',
      farmerId: 'F2',
      farmerName: 'Farmer One',
      village: 'Chevella',
      district: 'Rangareddy',
      collectionCentre: 'CC-1',
      quantityReceivedKg: 100,
      quantityAvailableKg: 60,
      quantityReservedKg: 40,
      quantityDamagedKg: 0,
      qualityGrade: 'Grade A',
      maturityStage: 'Ripe',
      harvestDate: '2026-12-14',
      arrivalDate: '2026-12-15',
      expiryDate: '2026-12-20',
      status: 'Expiring Soon',
      journey: [],
    },
    {
      id: 'AGR-TOM-2026-003',
      crop: 'Tomato',
      category: 'vegetable',
      farmerId: 'F3',
      farmerName: 'Farmer Three',
      village: 'Siddipet',
      district: 'Siddipet',
      collectionCentre: 'CC-3',
      quantityReceivedKg: 100,
      quantityAvailableKg: 100,
      quantityReservedKg: 0,
      quantityDamagedKg: 100,
      qualityGrade: 'Grade C',
      maturityStage: 'Overripe',
      harvestDate: '2026-12-10',
      arrivalDate: '2026-12-11',
      expiryDate: '2026-12-18',
      status: 'Damaged',
      journey: [],
    },
  ];

  const res = allocateBatchesFEFO(batches, 'Tomato', 100);
  assert.equal(res.fulfilledKg, 100);
  assert.equal(res.shortfallKg, 0);
  assert.equal(res.allocations.length, 2);
  assert.equal(res.allocations[0].batchId, 'AGR-TOM-2026-001');
  assert.equal(res.allocations[0].allocatedKg, 60);
  assert.equal(res.allocations[1].batchId, 'AGR-TOM-2026-002');
  assert.equal(res.allocations[1].allocatedKg, 40);
});

test('computeLossMetrics prevents double-counting batch received basis', () => {
  const records: LossRecord[] = [
    {
      id: 'L1',
      batchId: 'AGR-TOM-2026-001',
      crop: 'Tomato',
      stage: 'Transit',
      month: 'Dec 2026',
      receivedBasisKg: 500,
      physicalLossKg: 15,
      downgradedKg: 25,
      rescuedKg: 20,
      economicLossINR: 600,
      reason: 'Bruising',
      recordedAt: '2026-12-17T08:00:00Z',
    },
    {
      id: 'L2',
      batchId: 'AGR-TOM-2026-001',
      crop: 'Tomato',
      stage: 'Warehouse',
      month: 'Dec 2026',
      receivedBasisKg: 500,
      physicalLossKg: 10,
      downgradedKg: 15,
      rescuedKg: 40,
      economicLossINR: 400,
      reason: 'Overripe sorting',
      recordedAt: '2026-12-18T08:00:00Z',
    },
  ];

  const summary = computeLossMetrics(records);
  assert.equal(summary.totalReceivedBasisKg, 500);
  assert.equal(summary.physicalLossKg, 25);
  assert.equal(summary.downgradedKg, 40);
  assert.equal(summary.rescuedKg, 60);
  assert.equal(summary.physicalLossRatePct, 5);
  assert.equal(summary.economicLossINR, 1000);
});

test('computeShelfLifeRisk escalates risk when condition degrades', () => {
  const fresh = computeShelfLifeRisk(9, 10, 'optimal');
  const stressed = computeShelfLifeRisk(2, 10, 'warning');
  assert.equal(fresh.riskLevel, 'low');
  assert.ok(stressed.riskScore > fresh.riskScore);
  assert.ok(['high', 'critical'].includes(stressed.riskLevel));
});

test('buildCsv escapes formulas and quotes cleanly', () => {
  const csv = buildCsv(['Batch', 'Note'], [['AGR-1', '=SUM(A1:A2), "fresh"']]);
  assert.ok(csv.includes('"\'=SUM(A1:A2), ""fresh"""'));
});
