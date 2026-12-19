import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type Request, type Response, type NextFunction } from 'express';
import { GoogleGenAI } from '@google/genai';
import { getDb, resetDb, saveDb } from './server/db.ts';
import {
  allocateBatchesFEFO,
  buildSimulatedAiAnalysis,
  calculateCartTotals,
  computeShelfLifeRisk,
  daysUntil,
  evaluateStorageCondition,
  generateBatchId,
  ORDER_STATUS_STEPS,
} from './src/lib/domain.ts';
import type {
  AuthUser,
  CollectionStatus,
  CustomerOrder,
  OrderStatus,
  ProduceBatch,
  VehicleStatus,
} from './src/types.ts';

const PORT = Number(process.env.PORT) || 3000;
const app = express();
app.use(express.json({ limit: '1mb' }));

// Shared Gemini client (server-side only)
const geminiApiKey = process.env.GEMINI_API_KEY?.trim();
const aiClient =
  geminiApiKey && geminiApiKey !== 'MY_GEMINI_API_KEY'
    ? new GoogleGenAI({
        apiKey: geminiApiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      })
    : null;

// --- Server-verified demonstration authentication ---
// Passwords are hashed at startup with random salt via scrypt (never stored plaintext).
// Note: These are intentionally public demonstration accounts labeled in the login UI.
interface StoredAccount extends AuthUser {
  salt: string;
  passwordHash: string;
}

function hashPassword(plain: string, salt: string): string {
  return crypto.scryptSync(plain, salt, 64).toString('hex');
}

function verifyPassword(plain: string, salt: string, expectedHex: string): boolean {
  const actual = crypto.scryptSync(plain, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

const custSalt = crypto.randomBytes(16).toString('hex');
const adminSalt = crypto.randomBytes(16).toString('hex');

const DEMO_ACCOUNTS: StoredAccount[] = [
  {
    id: 'USR-CUST-1',
    email: 'customer@agrisaathi.demo',
    name: 'Priya Deshmukh',
    role: 'customer',
    phone: '+91 98490 22001',
    location: 'Jubilee Hills, Hyderabad',
    salt: custSalt,
    passwordHash: hashPassword(process.env.DEMO_CUSTOMER_CODE || 'fresh2026', custSalt),
  },
  {
    id: 'USR-ADMIN-1',
    email: 'admin@agrisaathi.demo',
    name: 'Anil Sharma',
    role: 'admin',
    phone: '+91 98480 99001',
    location: 'Hyderabad Operations HQ',
    salt: adminSalt,
    passwordHash: hashPassword(process.env.DEMO_ADMIN_CODE || 'saathi2026', adminSalt),
  },
];

const sessions = new Map<string, { user: AuthUser; expiresAt: number }>();

function toPublicUser(acc: StoredAccount): AuthUser {
  return {
    id: acc.id,
    email: acc.email,
    name: acc.name,
    role: acc.role,
    phone: acc.phone,
    location: acc.location,
  };
}

function extractSession(req: Request): AuthUser | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  if (!token) return null;
  const entry = sessions.get(token);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    sessions.delete(token);
    return null;
  }
  return entry.user;
}

function requireAuth(role?: 'admin' | 'customer') {
  return (req: Request, res: Response, next: NextFunction) => {
    const user = extractSession(req);
    if (!user) {
      res.status(401).json({ error: 'Authentication required. Please sign in.' });
      return;
    }
    if (role && user.role !== role) {
      res.status(403).json({ error: `${role === 'admin' ? 'Administrator' : 'Customer'} access required.` });
      return;
    }
    (req as Request & { user?: AuthUser }).user = user;
    next();
  };
}

function cleanText(val: unknown, maxLen = 240): string {
  return typeof val === 'string' ? val.trim().slice(0, maxLen) : '';
}

function parsePositiveNum(val: unknown, fallback = 0): number {
  const n = Number(val);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

function logAdminActivity(actor: string, action: string, entityType: string, entityId: string) {
  const db = getDb();
  db.activityLogs.unshift({
    id: `LOG-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    actor,
    action,
    entityType,
    entityId,
    timestamp: new Date().toISOString(),
  });
  db.activityLogs = db.activityLogs.slice(0, 60);
}

// --- Auth Routes ---
app.post('/api/auth/login', (req, res) => {
  const email = cleanText(req.body?.email, 120).toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const requestedPortal = req.body?.portal === 'admin' ? 'admin' : 'customer';

  if (!email || !password) {
    res.status(400).json({ error: 'Email and password are required.' });
    return;
  }

  const account = DEMO_ACCOUNTS.find((a) => a.email === email);
  if (!account || !verifyPassword(password, account.salt, account.passwordHash)) {
    res.status(401).json({ error: 'Invalid credentials. Check the demonstration credentials below.' });
    return;
  }

  if (account.role !== requestedPortal) {
    res.status(403).json({
      error:
        account.role === 'admin'
          ? 'Please use the Admin Sign-In tab for administrator accounts.'
          : 'This account is a customer account and cannot access the Admin Portal.',
    });
    return;
  }

  const token = crypto.randomBytes(32).toString('hex');
  const user = toPublicUser(account);
  sessions.set(token, { user, expiresAt: Date.now() + 1000 * 60 * 60 * 12 });
  res.json({ token, user });
});

app.get('/api/auth/me', (req, res) => {
  const user = extractSession(req);
  if (!user) {
    res.status(401).json({ error: 'Not signed in' });
    return;
  }
  res.json({ user });
});

app.post('/api/auth/logout', (req, res) => {
  const header = req.headers.authorization;
  if (header?.startsWith('Bearer ')) {
    sessions.delete(header.slice(7).trim());
  }
  res.json({ ok: true });
});

// --- Public Catalog & Traceability ---
app.get('/api/catalog', (_req, res) => {
  const db = getDb();
  res.json({
    products: db.products,
    cropProfiles: db.cropStorageProfiles,
    batches: db.produceBatches,
    warehouses: db.warehouses,
    storageCompartments: db.storageCompartments,
  });
});

// --- Public/Demo Farmer Request Submission ---
app.post('/api/farmer-requests', (req, res) => {
  const db = getDb();
  const farmerName = cleanText(req.body?.farmerName, 80);
  const village = cleanText(req.body?.village, 80);
  const district = cleanText(req.body?.district, 80);
  const phone = cleanText(req.body?.phone, 24) || '+91 98480 00000';
  const crop = cleanText(req.body?.crop, 60);
  const expectedQuantityKg = parsePositiveNum(req.body?.expectedQuantityKg, 0);
  const harvestReadinessDate = cleanText(req.body?.harvestReadinessDate, 16) || new Date().toISOString().slice(0, 10);
  const harvestTime = cleanText(req.body?.harvestTime, 24) || '06:00 AM';
  const qualityInfo = cleanText(req.body?.qualityInfo, 240) || 'Freshly harvested demonstration lot';
  const gradeEstimate = ['Grade A', 'Grade B', 'Grade C'].includes(req.body?.gradeEstimate)
    ? req.body.gradeEstimate
    : 'Grade A';

  if (!farmerName || !village || !district || !crop || expectedQuantityKg <= 0) {
    res.status(400).json({ error: 'Please complete farmer name, location, crop, and valid quantity (kg).' });
    return;
  }

  let farmer = db.farmers.find((f) => f.name.toLowerCase() === farmerName.toLowerCase());
  if (!farmer) {
    farmer = {
      id: `FRM-${String(db.farmers.length + 1).padStart(3, '0')}`,
      name: farmerName,
      village,
      district,
      state: 'Telangana',
      phone,
      primaryCrops: [crop],
      farmSizeAcres: 5.5,
      registeredAt: new Date().toISOString().slice(0, 10),
      lat: 17.35 + (Math.random() - 0.5) * 0.6,
      lng: 78.4 + (Math.random() - 0.5) * 0.6,
    };
    db.farmers.push(farmer);
  }

  const nextNum = db.farmerRequests.length + 1;
  const newReq = {
    id: `REQ-2026-${String(nextNum).padStart(3, '0')}`,
    farmerId: farmer.id,
    farmerName: farmer.name,
    village,
    district,
    phone,
    crop,
    expectedQuantityKg: Math.round(expectedQuantityKg),
    harvestReadinessDate,
    harvestTime,
    qualityInfo,
    gradeEstimate,
    status: 'Pending' as const,
    createdAt: new Date().toISOString(),
  };

  db.farmerRequests.unshift(newReq);
  db.notifications.unshift({
    id: `NTF-${Date.now()}`,
    audience: 'admin',
    severity: 'info',
    title: `New harvest request: ${farmer.name}`,
    message: `${newReq.expectedQuantityKg} kg ${crop} ready in ${village}, ${district}.`,
    createdAt: new Date().toISOString(),
    read: false,
    linkView: 'requests',
  });
  logAdminActivity(farmer.name, `Submitted harvest request (${crop}, ${newReq.expectedQuantityKg} kg)`, 'FarmerRequest', newReq.id);
  saveDb(db);
  res.status(201).json(newReq);
});

// --- Customer Orders ---
app.get('/api/customer/orders', (req, res) => {
  const db = getDb();
  const user = extractSession(req);
  if (user?.role === 'admin') {
    res.json({ orders: db.customerOrders });
    return;
  }
  // If signed in as customer, show their orders; for public demo tracking lookup allow by orderId query
  const orderIdQuery = cleanText(req.query.orderId, 40);
  if (orderIdQuery) {
    const found = db.customerOrders.filter((o) => o.id.toLowerCase() === orderIdQuery.toLowerCase());
    res.json({ orders: found });
    return;
  }
  const customerId = user?.id || 'USR-CUST-1';
  const orders = db.customerOrders.filter((o) => o.customerId === customerId);
  const notifications = db.notifications.filter((n) => n.audience === 'customer');
  res.json({ orders, notifications });
});

app.post('/api/customer/orders', (req, res) => {
  const db = getDb();
  const user = extractSession(req);
  const customerName = cleanText(req.body?.customerName, 80) || user?.name || '';
  const email = cleanText(req.body?.email, 120) || user?.email || 'customer@agrisaathi.demo';
  const phone = cleanText(req.body?.phone, 24);
  const address = cleanText(req.body?.address, 260);
  const deliverySlot = cleanText(req.body?.deliverySlot, 60) || 'Today · 5:00 PM – 7:00 PM';
  const paymentMethodRaw = cleanText(req.body?.paymentMethod, 40);
  const paymentMethod: CustomerOrder['paymentMethod'] =
    paymentMethodRaw === 'Card (Simulated)'
      ? 'Card (Simulated)'
      : paymentMethodRaw === 'Cash on Delivery (Simulated)'
      ? 'Cash on Delivery (Simulated)'
      : 'UPI (Simulated)';

  const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];
  if (!customerName || !phone || !address || rawItems.length === 0) {
    res.status(400).json({ error: 'Name, phone number, delivery address, and at least one item are required.' });
    return;
  }

  const orderItems: CustomerOrder['items'] = [];
  for (const raw of rawItems) {
    const product = db.products.find((p) => p.id === raw?.productId);
    const qty = Math.floor(Number(raw?.quantity));
    if (!product || !Number.isFinite(qty) || qty <= 0 || qty > 50) {
      res.status(400).json({ error: 'Invalid product or quantity in cart.' });
      return;
    }
    orderItems.push({
      productId: product.id,
      productName: product.name,
      cropKey: product.cropKey,
      unitLabel: product.unitLabel,
      unitKgEquivalent: product.unitKgEquivalent,
      quantity: qty,
      unitPrice: product.pricePerUnit,
      lineTotal: product.pricePerUnit * qty,
    });
  }

  const calc = calculateCartTotals(
    orderItems.map((it) => {
      const p = db.products.find((pr) => pr.id === it.productId)!;
      return { unitPrice: p.pricePerUnit, originalPrice: p.originalPrice, quantity: it.quantity };
    })
  );

  const orderId = `ORD-2026-${String(101 + db.customerOrders.length).padStart(3, '0')}`;
  const allocations: CustomerOrder['allocations'] = [];

  // Allocate stock using FEFO and update produce batches!
  for (const item of orderItems) {
    const requestedKg = item.unitKgEquivalent * item.quantity;
    const fefo = allocateBatchesFEFO(db.produceBatches, item.cropKey, requestedKg);
    for (const alloc of fefo.allocations) {
      const batch = db.produceBatches.find((b) => b.id === alloc.batchId);
      if (batch) {
        batch.quantityAvailableKg = Math.max(0, Math.round((batch.quantityAvailableKg - alloc.allocatedKg) * 100) / 100);
        batch.quantityReservedKg = Math.round((batch.quantityReservedKg + alloc.allocatedKg) * 100) / 100;
        if (batch.quantityAvailableKg === 0 && batch.quantityReservedKg > 0) {
          batch.status = 'Reserved';
        }
      }
      allocations.push({
        orderId,
        productId: item.productId,
        crop: item.cropKey,
        batchId: alloc.batchId,
        farmerName: alloc.farmerName,
        origin: alloc.origin,
        allocatedKg: alloc.allocatedKg,
        allocatedAt: new Date().toISOString(),
      });
    }
  }

  const nowIso = new Date().toISOString();
  const order: CustomerOrder = {
    id: orderId,
    customerId: user?.id || 'USR-CUST-1',
    customerName,
    email,
    phone,
    address,
    deliverySlot,
    paymentMethod,
    paymentStatus: paymentMethod === 'Cash on Delivery (Simulated)' ? 'Pending COD' : 'Simulated Paid',
    items: orderItems,
    subtotal: calc.subtotal,
    discount: calc.discount,
    deliveryCharge: calc.deliveryCharge,
    totalAmount: calc.totalAmount,
    status: 'Order Placed',
    createdAt: nowIso,
    estimatedDelivery: deliverySlot.includes('Morning') ? 'Tomorrow by 9:00 AM' : 'Today by 7:00 PM',
    allocations,
    timeline: [
      {
        status: 'Order Placed',
        timestamp: nowIso,
        note: `Order submitted (${paymentMethod}) with ${allocations.length} FEFO batch link(s).`,
      },
    ],
  };

  db.customerOrders.unshift(order);
  db.notifications.unshift({
    id: `NTF-ADM-${Date.now()}`,
    audience: 'admin',
    severity: 'info',
    title: `New customer order: ${order.id}`,
    message: `${customerName} ordered ${orderItems.length} item(s) worth ₹${Math.round(order.totalAmount)}.`,
    createdAt: nowIso,
    read: false,
    linkView: 'orders',
  });
  db.notifications.unshift({
    id: `NTF-CST-${Date.now() + 1}`,
    audience: 'customer',
    userId: order.customerId,
    severity: 'success',
    title: `Order ${order.id} placed`,
    message: `Reserved farm-fresh stock with traceable batch history.`,
    createdAt: nowIso,
    read: false,
  });
  logAdminActivity(customerName, `Placed customer order (₹${Math.round(order.totalAmount)})`, 'CustomerOrder', order.id);
  saveDb(db);
  res.status(201).json(order);
});

// --- Admin Protected State & Operations ---
app.get('/api/admin/state', requireAuth('admin'), (_req, res) => {
  const db = getDb();
  res.json({
    ...db,
    aiConfigured: Boolean(aiClient),
  });
});

app.post('/api/admin/farmer-requests/:id/accept', requireAuth('admin'), (req, res) => {
  const db = getDb();
  const r = db.farmerRequests.find((item) => item.id === req.params.id);
  if (!r) {
    res.status(404).json({ error: 'Farmer request not found.' });
    return;
  }
  r.status = 'Accepted';
  const refId = r.collectionRefId || `COL-2026-${String(db.harvestRecords.length + 14).padStart(3, '0')}`;
  r.collectionRefId = refId;

  const existingHarvest = db.harvestRecords.find((h) => h.requestId === r.id);
  if (!existingHarvest) {
    db.harvestRecords.unshift({
      id: `HRV-${String(db.harvestRecords.length + 1).padStart(3, '0')}`,
      requestId: r.id,
      collectionRefId: refId,
      farmerId: r.farmerId,
      farmerName: r.farmerName,
      village: r.village,
      district: r.district,
      crop: r.crop,
      acceptedQuantityKg: r.expectedQuantityKg,
      collectedQuantityKg: 0,
      harvestDate: r.harvestReadinessDate,
      scheduledDate: r.harvestReadinessDate,
      status: 'Scheduled',
      updatedAt: new Date().toISOString(),
    });
  }

  db.notifications.unshift({
    id: `NTF-${Date.now()}`,
    audience: 'admin',
    severity: 'success',
    title: `Accepted request ${r.id}`,
    message: `${r.farmerName} (${r.crop}, ${r.expectedQuantityKg} kg) added to Harvest Management (${refId}).`,
    createdAt: new Date().toISOString(),
    read: false,
    linkView: 'harvests',
  });
  logAdminActivity('Admin', `Accepted farmer request (${r.crop} ${r.expectedQuantityKg} kg)`, 'FarmerRequest', r.id);
  saveDb(db);
  res.json(r);
});

app.post('/api/admin/farmer-requests/:id/reject', requireAuth('admin'), (req, res) => {
  const db = getDb();
  const r = db.farmerRequests.find((item) => item.id === req.params.id);
  if (!r) {
    res.status(404).json({ error: 'Farmer request not found.' });
    return;
  }
  const reason = cleanText(req.body?.reason, 240);
  if (!reason) {
    res.status(400).json({ error: 'Please provide a rejection reason.' });
    return;
  }
  r.status = 'Rejected';
  r.rejectionReason = reason;
  logAdminActivity('Admin', `Rejected request: ${reason}`, 'FarmerRequest', r.id);
  saveDb(db);
  res.json(r);
});

app.post('/api/admin/farmer-requests/:id/schedule', requireAuth('admin'), (req, res) => {
  const db = getDb();
  const r = db.farmerRequests.find((item) => item.id === req.params.id);
  if (!r) {
    res.status(404).json({ error: 'Farmer request not found.' });
    return;
  }
  const vehicleId = cleanText(req.body?.vehicleId, 40);
  const collectionDate = cleanText(req.body?.collectionDate, 20) || r.harvestReadinessDate;
  const operatorName = cleanText(req.body?.operatorName, 80) || 'Field Operator';
  const vehicle = db.vehicles.find((v) => v.id === vehicleId);
  if (!vehicle) {
    res.status(400).json({ error: 'Please select a valid vehicle.' });
    return;
  }

  const refId = r.collectionRefId || `COL-2026-${String(db.harvestRecords.length + 14).padStart(3, '0')}`;
  r.status = 'Scheduled';
  r.collectionRefId = refId;
  r.assignedVehicleId = vehicle.id;
  r.collectionDate = collectionDate;
  r.collectionOperator = operatorName;
  vehicle.status = 'Assigned';

  let harvest = db.harvestRecords.find((h) => h.requestId === r.id);
  if (!harvest) {
    harvest = {
      id: `HRV-${String(db.harvestRecords.length + 1).padStart(3, '0')}`,
      requestId: r.id,
      collectionRefId: refId,
      farmerId: r.farmerId,
      farmerName: r.farmerName,
      village: r.village,
      district: r.district,
      crop: r.crop,
      acceptedQuantityKg: r.expectedQuantityKg,
      collectedQuantityKg: 0,
      harvestDate: r.harvestReadinessDate,
      scheduledDate: collectionDate,
      vehicleId: vehicle.id,
      operatorName,
      status: 'Vehicle Assigned',
      updatedAt: new Date().toISOString(),
    };
    db.harvestRecords.unshift(harvest);
  } else {
    harvest.scheduledDate = collectionDate;
    harvest.vehicleId = vehicle.id;
    harvest.operatorName = operatorName;
    harvest.status = 'Vehicle Assigned';
    harvest.updatedAt = new Date().toISOString();
  }

  logAdminActivity('Admin', `Scheduled pickup ${refId} with ${vehicle.registrationNumber}`, 'FarmerRequest', r.id);
  saveDb(db);
  res.json({ request: r, harvest });
});

app.post('/api/admin/harvests/:id/status', requireAuth('admin'), (req, res) => {
  const db = getDb();
  const harvest = db.harvestRecords.find((h) => h.id === req.params.id);
  if (!harvest) {
    res.status(404).json({ error: 'Harvest record not found.' });
    return;
  }
  const status = cleanText(req.body?.status, 40) as CollectionStatus;
  const allowed: CollectionStatus[] = [
    'Scheduled',
    'Vehicle Assigned',
    'Collection Started',
    'Collected',
    'Received at Collection Centre',
  ];
  if (!allowed.includes(status)) {
    res.status(400).json({ error: 'Invalid collection status.' });
    return;
  }

  harvest.status = status;
  harvest.updatedAt = new Date().toISOString();

  let createdBatch: ProduceBatch | undefined;
  if ((status === 'Collected' || status === 'Received at Collection Centre') && !harvest.batchId) {
    const qty = parsePositiveNum(req.body?.collectedQuantityKg, harvest.acceptedQuantityKg);
    harvest.collectedQuantityKg = Math.round(qty);

    const sameCropCount = db.produceBatches.filter(
      (b) => b.crop.toLowerCase() === harvest.crop.toLowerCase()
    ).length;
    const batchId = generateBatchId(harvest.crop, 2026, sameCropCount + 1);
    const profile = db.cropStorageProfiles.find((p) => p.crop.toLowerCase() === harvest.crop.toLowerCase());
    const targetCmp =
      db.storageCompartments.find((c) => c.crop.toLowerCase() === harvest.crop.toLowerCase()) ||
      db.storageCompartments[0];
    const wh = db.warehouses.find((w) => w.id === targetCmp.warehouseId) || db.warehouses[0];
    const farmer = db.farmers.find((f) => f.id === harvest.farmerId);
    const shelfDays = profile?.baseShelfLifeDays ?? 10;
    const expiry = new Date();
    expiry.setUTCDate(expiry.getUTCDate() + shelfDays);

    createdBatch = {
      id: batchId,
      crop: harvest.crop,
      category: profile?.category ?? 'vegetable',
      requestId: harvest.requestId,
      farmerId: harvest.farmerId,
      farmerName: harvest.farmerName,
      village: harvest.village,
      district: harvest.district,
      collectionCentre: `${harvest.village} Collection Centre`,
      quantityReceivedKg: Math.round(qty),
      quantityAvailableKg: Math.round(qty),
      quantityReservedKg: 0,
      quantityDamagedKg: 0,
      qualityGrade: 'Grade A',
      maturityStage: 'Optimal',
      harvestDate: harvest.harvestDate,
      arrivalDate: new Date().toISOString().slice(0, 10),
      expiryDate: expiry.toISOString().slice(0, 10),
      warehouseId: wh.id,
      compartmentId: targetCmp.id,
      status: 'In Transit',
      journey: [
        {
          stage: 'Harvested at Farm',
          timestamp: new Date().toISOString(),
          location: `${harvest.village}, ${harvest.district}`,
          details: `Collected ${Math.round(qty)} kg under reference ${harvest.collectionRefId}.`,
          recordType: 'demonstration',
        },
        {
          stage: 'Vehicle Dispatch',
          timestamp: new Date().toISOString(),
          location: `${harvest.village} → ${wh.city}`,
          details: `Assigned to vehicle ${harvest.vehicleId || 'Fleet Pool'} for transfer to ${wh.name}.`,
          recordType: 'demonstration',
        },
      ],
    };

    db.produceBatches.unshift(createdBatch);
    harvest.batchId = batchId;

    const reqRec = db.farmerRequests.find((r) => r.id === harvest.requestId);
    if (reqRec) reqRec.status = 'Collected';

    // Spawn a simulated transport assignment!
    const veh = db.vehicles.find((v) => v.id === harvest.vehicleId) || db.vehicles.find((v) => v.status === 'Available') || db.vehicles[0];
    veh.status = 'In Transit';
    const originLat = farmer?.lat ?? 17.31;
    const originLng = farmer?.lng ?? 78.14;
    db.transportAssignments.unshift({
      id: `TRN-${String(db.transportAssignments.length + 1).padStart(3, '0')}`,
      vehicleId: veh.id,
      vehicleNumber: veh.registrationNumber,
      driverName: veh.driverName,
      driverPhone: veh.driverPhone,
      batchId,
      crop: harvest.crop,
      quantityKg: Math.round(qty),
      origin: harvest.village,
      originLat,
      originLng,
      destination: wh.name,
      destLat: wh.lat,
      destLng: wh.lng,
      currentLat: originLat + (wh.lat - originLat) * 0.2,
      currentLng: originLng + (wh.lng - originLng) * 0.2,
      progressPct: 20,
      distanceKm: 52,
      distanceRemainingKm: 41,
      departureTime: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      eta: '2 hr 10 min',
      estimatedDuration: '2 hr 30 min',
      tempC: profile?.idealTempC ?? 10,
      status: 'In Transit',
      events: [
        {
          timestamp: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
          location: `${harvest.village} Collection Centre`,
          note: `Batch ${batchId} (${Math.round(qty)} kg ${harvest.crop}) dispatched.`,
          tempC: profile?.idealTempC ?? 10,
        },
      ],
    });

    db.notifications.unshift({
      id: `NTF-${Date.now()}`,
      audience: 'admin',
      severity: 'success',
      title: `Batch ${batchId} created`,
      message: `${harvest.crop} (${Math.round(qty)} kg) collected and added to Transportation Tracking.`,
      createdAt: new Date().toISOString(),
      read: false,
      linkView: 'transport',
    });
  }

  logAdminActivity('Admin', `Updated harvest status to ${status}`, 'HarvestRecord', harvest.id);
  saveDb(db);
  res.json({ harvest, batch: createdBatch });
});

app.post('/api/admin/transport/:id/update', requireAuth('admin'), (req, res) => {
  const db = getDb();
  const assignment = db.transportAssignments.find((t) => t.id === req.params.id);
  if (!assignment) {
    res.status(404).json({ error: 'Transport assignment not found.' });
    return;
  }

  const nextStatus = req.body?.status as VehicleStatus | undefined;
  const progress = Number.isFinite(Number(req.body?.progressPct))
    ? Math.max(0, Math.min(100, Number(req.body.progressPct)))
    : assignment.progressPct;
  const tempC = Number.isFinite(Number(req.body?.tempC)) ? Number(req.body.tempC) : assignment.tempC;
  const note = cleanText(req.body?.note, 180) || 'Simulated checkpoint update logged.';

  assignment.progressPct = progress;
  assignment.distanceRemainingKm = Math.max(0, Math.round(assignment.distanceKm * (1 - progress / 100)));
  assignment.currentLat = assignment.originLat + (assignment.destLat - assignment.originLat) * (progress / 100);
  assignment.currentLng = assignment.originLng + (assignment.destLng - assignment.originLng) * (progress / 100);
  assignment.tempC = Number(tempC.toFixed(1));
  if (nextStatus) {
    assignment.status = nextStatus;
  }
  if (req.body?.delayReason !== undefined) {
    assignment.delayReason = cleanText(req.body.delayReason, 180) || undefined;
  }
  assignment.events.push({
    timestamp: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
    location: progress >= 100 ? assignment.destination : `En route (${Math.round(progress)}%)`,
    note,
    tempC: assignment.tempC,
  });

  if (nextStatus === 'Completed' || progress >= 100) {
    assignment.progressPct = 100;
    assignment.distanceRemainingKm = 0;
    assignment.status = 'Completed';
    const veh = db.vehicles.find((v) => v.id === assignment.vehicleId);
    if (veh) veh.status = 'Available';
    const batch = db.produceBatches.find((b) => b.id === assignment.batchId);
    if (batch && batch.status === 'In Transit') {
      batch.status = 'Fresh';
      batch.journey.push({
        stage: 'Received at Storage Facility',
        timestamp: new Date().toISOString(),
        location: assignment.destination,
        details: `Delivered by ${assignment.vehicleNumber} at ${assignment.tempC}°C (simulated).`,
        recordType: 'demonstration',
      });
      const cmp = db.storageCompartments.find((c) => c.id === batch.compartmentId);
      if (cmp) {
        cmp.quantityKg = Math.min(cmp.capacityKg, cmp.quantityKg + batch.quantityReceivedKg);
        const profile = db.cropStorageProfiles.find((p) => p.crop === cmp.crop);
        if (profile) {
          const ev = evaluateStorageCondition(cmp.temperatureC, cmp.humidityPct, (cmp.quantityKg / cmp.capacityKg) * 100, profile);
          cmp.condition = ev.condition;
          cmp.conditionReasons = ev.reasons;
        }
      }
    }
  }

  logAdminActivity('Admin', `Updated vehicle ${assignment.vehicleNumber} (${assignment.status}, ${Math.round(assignment.progressPct)}%)`, 'Transport', assignment.id);
  saveDb(db);
  res.json(assignment);
});

app.post('/api/admin/storage/:id/reading', requireAuth('admin'), (req, res) => {
  const db = getDb();
  const cmp = db.storageCompartments.find((c) => c.id === req.params.id);
  if (!cmp) {
    res.status(404).json({ error: 'Storage compartment not found.' });
    return;
  }
  const tempC = Number(req.body?.temperatureC);
  const humidityPct = Number(req.body?.humidityPct);
  if (!Number.isFinite(tempC) || !Number.isFinite(humidityPct)) {
    res.status(400).json({ error: 'Valid temperature (°C) and humidity (%) readings are required.' });
    return;
  }

  const profile = db.cropStorageProfiles.find((p) => p.crop === cmp.crop)!;
  cmp.temperatureC = Number(tempC.toFixed(1));
  cmp.humidityPct = Math.round(Math.max(10, Math.min(100, humidityPct)));
  cmp.lastReadingAt = new Date().toISOString();

  const ev = evaluateStorageCondition(cmp.temperatureC, cmp.humidityPct, (cmp.quantityKg / cmp.capacityKg) * 100, profile);
  cmp.condition = ev.condition;
  cmp.conditionReasons = ev.reasons;

  db.storageReadings.push({
    id: `RD-${cmp.id}-${Date.now()}`,
    compartmentId: cmp.id,
    timestamp: cmp.lastReadingAt,
    temperatureC: cmp.temperatureC,
    humidityPct: cmp.humidityPct,
    condition: cmp.condition,
  });

  if (cmp.condition === 'warning' || cmp.condition === 'critical') {
    db.storageAlerts.unshift({
      id: `ALT-${Date.now()}`,
      compartmentId: cmp.id,
      compartmentName: cmp.name,
      warehouseName: cmp.warehouseName,
      crop: cmp.crop,
      severity: cmp.condition,
      title: `${cmp.condition === 'critical' ? 'Critical' : 'Warning'} reading in ${cmp.name}`,
      message: ev.reasons.join('; '),
      createdAt: cmp.lastReadingAt,
      acknowledged: false,
    });
    db.notifications.unshift({
      id: `NTF-${Date.now()}`,
      audience: 'admin',
      severity: cmp.condition === 'critical' ? 'critical' : 'warning',
      title: `Storage ${cmp.condition}: ${cmp.name} (${cmp.crop})`,
      message: `${cmp.temperatureC}°C / ${cmp.humidityPct}% RH — ${ev.reasons[0]}`,
      createdAt: cmp.lastReadingAt,
      read: false,
      linkView: 'storage',
    });
  }

  logAdminActivity('Admin', `Updated simulated reading for ${cmp.name}: ${cmp.temperatureC}°C / ${cmp.humidityPct}%`, 'StorageCompartment', cmp.id);
  saveDb(db);
  res.json(cmp);
});

app.post('/api/admin/storage-alerts/:id/acknowledge', requireAuth('admin'), (req, res) => {
  const db = getDb();
  const alert = db.storageAlerts.find((a) => a.id === req.params.id);
  if (!alert) {
    res.status(404).json({ error: 'Alert not found.' });
    return;
  }
  const action = cleanText(req.body?.correctiveAction, 240);
  if (!action) {
    res.status(400).json({ error: 'Please record the corrective action taken.' });
    return;
  }
  alert.acknowledged = true;
  alert.correctiveAction = action;
  alert.acknowledgedAt = new Date().toISOString();
  logAdminActivity('Admin', `Acknowledged storage alert: ${action}`, 'StorageAlert', alert.id);
  saveDb(db);
  res.json(alert);
});

app.post('/api/admin/inventory/:id/transfer', requireAuth('admin'), (req, res) => {
  const db = getDb();
  const batch = db.produceBatches.find((b) => b.id === req.params.id);
  const targetCmp = db.storageCompartments.find((c) => c.id === cleanText(req.body?.compartmentId, 40));
  if (!batch || !targetCmp) {
    res.status(404).json({ error: 'Batch or target compartment not found.' });
    return;
  }
  const prevCmp = db.storageCompartments.find((c) => c.id === batch.compartmentId);
  if (prevCmp && prevCmp.id !== targetCmp.id) {
    prevCmp.quantityKg = Math.max(0, prevCmp.quantityKg - batch.quantityAvailableKg);
    targetCmp.quantityKg = Math.min(targetCmp.capacityKg, targetCmp.quantityKg + batch.quantityAvailableKg);
  }
  batch.compartmentId = targetCmp.id;
  batch.warehouseId = targetCmp.warehouseId;
  batch.journey.push({
    stage: 'Compartment Transfer',
    timestamp: new Date().toISOString(),
    location: `${targetCmp.warehouseName} · ${targetCmp.name}`,
    details: `Batch relocated for optimal storage climate alignment.`,
    recordType: 'demonstration',
  });
  logAdminActivity('Admin', `Transferred ${batch.id} to ${targetCmp.name}`, 'ProduceBatch', batch.id);
  saveDb(db);
  res.json(batch);
});

app.post('/api/admin/inventory/:id/damage', requireAuth('admin'), (req, res) => {
  const db = getDb();
  const batch = db.produceBatches.find((b) => b.id === req.params.id);
  if (!batch) {
    res.status(404).json({ error: 'Batch not found.' });
    return;
  }
  const kg = Math.round(parsePositiveNum(req.body?.damagedKg, 0));
  const rescuedKg = Math.max(0, Math.round(Number(req.body?.rescuedKg) || 0));
  const reason = cleanText(req.body?.reason, 180) || 'Manual quality culling';
  if (kg <= 0 || kg > batch.quantityAvailableKg) {
    res.status(400).json({ error: `Enter a valid quantity between 1 and ${batch.quantityAvailableKg} kg.` });
    return;
  }

  batch.quantityAvailableKg -= kg;
  batch.quantityDamagedKg += kg;
  if (batch.quantityAvailableKg === 0) batch.status = 'Damaged';

  const product = db.products.find((p) => p.cropKey === batch.crop);
  const wh = db.warehouses.find((w) => w.id === batch.warehouseId);
  db.lossRecords.unshift({
    id: `LOS-${Date.now()}`,
    batchId: batch.id,
    crop: batch.crop,
    stage: 'Warehouse',
    warehouseName: wh?.name,
    month: 'Dec 2026',
    receivedBasisKg: batch.quantityReceivedKg,
    physicalLossKg: Math.max(0, kg - rescuedKg),
    downgradedKg: 0,
    rescuedKg,
    economicLossINR: Math.round(Math.max(0, kg - rescuedKg) * (product ? product.pricePerUnit * 0.65 : 30)),
    reason,
    recordedAt: new Date().toISOString(),
  });
  logAdminActivity('Admin', `Logged ${kg} kg quality loss on ${batch.id} (${rescuedKg} kg rescued)`, 'ProduceBatch', batch.id);
  saveDb(db);
  res.json(batch);
});

app.post('/api/admin/orders/:id/status', requireAuth('admin'), (req, res) => {
  const db = getDb();
  const order = db.customerOrders.find((o) => o.id === req.params.id);
  if (!order) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }
  const nextStatus = cleanText(req.body?.status, 40) as OrderStatus;
  if (![...ORDER_STATUS_STEPS, 'Cancelled'].includes(nextStatus)) {
    res.status(400).json({ error: 'Invalid order status.' });
    return;
  }

  const prevStatus = order.status;
  order.status = nextStatus;
  if (req.body?.assignedDriver) {
    order.assignedDriver = cleanText(req.body.assignedDriver, 80);
  }
  if (nextStatus === 'Delivered') {
    order.estimatedDelivery = 'Delivered';
    if (order.paymentStatus === 'Pending COD') order.paymentStatus = 'Simulated Paid';
    // Move reserved inventory to finalized sold state
    for (const alloc of order.allocations) {
      const batch = db.produceBatches.find((b) => b.id === alloc.batchId);
      if (batch) {
        batch.quantityReservedKg = Math.max(0, Math.round((batch.quantityReservedKg - alloc.allocatedKg) * 100) / 100);
        if (batch.quantityAvailableKg === 0 && batch.quantityReservedKg === 0) {
          batch.status = 'Sold';
        }
      }
    }
  } else if (nextStatus === 'Cancelled' && prevStatus !== 'Cancelled') {
    order.paymentStatus = 'Refunded (Simulated)';
    for (const alloc of order.allocations) {
      const batch = db.produceBatches.find((b) => b.id === alloc.batchId);
      if (batch) {
        batch.quantityReservedKg = Math.max(0, Math.round((batch.quantityReservedKg - alloc.allocatedKg) * 100) / 100);
        batch.quantityAvailableKg = Math.round((batch.quantityAvailableKg + alloc.allocatedKg) * 100) / 100;
        if (batch.status === 'Reserved') batch.status = 'Available';
      }
    }
  }

  order.timeline.push({
    status: nextStatus,
    timestamp: new Date().toISOString(),
    note: cleanText(req.body?.note, 180) || `Order updated to ${nextStatus} by Operations.`,
  });

  db.notifications.unshift({
    id: `NTF-${Date.now()}`,
    audience: 'customer',
    userId: order.customerId,
    severity: nextStatus === 'Cancelled' ? 'warning' : 'success',
    title: `Order ${order.id}: ${nextStatus}`,
    message: `Your farm-fresh order is now ${nextStatus.toLowerCase()}.`,
    createdAt: new Date().toISOString(),
    read: false,
  });
  logAdminActivity('Admin', `Updated order status to ${nextStatus}`, 'CustomerOrder', order.id);
  saveDb(db);
  res.json(order);
});

app.post('/api/admin/notifications/read-all', requireAuth('admin'), (_req, res) => {
  const db = getDb();
  for (const n of db.notifications) {
    if (n.audience === 'admin') n.read = true;
  }
  saveDb(db);
  res.json({ ok: true });
});

app.post('/api/admin/reset-demo', requireAuth('admin'), (_req, res) => {
  const fresh = resetDb();
  res.json({ ok: true, count: fresh.produceBatches.length });
});

// --- AI Post-Harvest Intelligence (Gemini server-side + transparent simulated mode) ---
app.post('/api/ai/analyze', requireAuth('admin'), async (req, res) => {
  const db = getDb();
  const batchId = cleanText(req.body?.batchId, 40);
  const question = cleanText(req.body?.question, 300);
  const mode = req.body?.mode === 'simulated' ? 'simulated' : 'auto';

  const batch = db.produceBatches.find((b) => b.id === batchId) || db.produceBatches[0];
  const profile = db.cropStorageProfiles.find((p) => p.crop === batch.crop);
  const cmp = db.storageCompartments.find((c) => c.id === batch.compartmentId);
  const tempC = cmp?.temperatureC ?? profile?.idealTempC ?? 10;
  const humidityPct = cmp?.humidityPct ?? profile?.idealHumidityPct ?? 88;
  const remainingDays = Math.max(0, daysUntil(batch.expiryDate, new Date('2026-12-18T00:00:00Z')));

  if (mode === 'simulated' || !aiClient) {
    const simulated = buildSimulatedAiAnalysis({
      crop: batch.crop,
      batchId: batch.id,
      quantityKg: batch.quantityAvailableKg || batch.quantityReceivedKg,
      tempC,
      humidityPct,
      remainingDays,
      profile,
      question,
    });
    res.json(simulated);
    return;
  }

  try {
    const prompt = [
      `Analyze this post-harvest produce batch (demonstration data):`,
      `- Batch ID: ${batch.id}`,
      `- Crop: ${batch.crop} (${batch.category})`,
      `- Origin: ${batch.village}, ${batch.district}`,
      `- Available Qty: ${batch.quantityAvailableKg} kg (Received: ${batch.quantityReceivedKg} kg)`,
      `- Storage Reading (simulated): ${tempC}°C, ${humidityPct}% RH`,
      `- Recommended Range: ${profile?.minTempC}–${profile?.maxTempC}°C, ${profile?.minHumidityPct}–${profile?.maxHumidityPct}% RH`,
      `- Estimated Remaining Shelf Life: ${remainingDays} days`,
      question ? `- Operator Question: ${question}` : '',
      `Provide concise, practical post-harvest loss reduction guidance in JSON.`,
    ]
      .filter(Boolean)
      .join('\n');

    const interaction = await aiClient.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      system_instruction:
        'You are a post-harvest agricultural operations advisor for AgriSaathi. Respond concisely and practically in JSON strictly matching the requested schema. Always remind clearly that sensor readings are demonstration values when citing them.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            summary: { type: 'string' },
            riskLevel: { type: 'string', enum: ['low', 'moderate', 'high', 'critical'] },
            estimatedShelfLifeDays: { type: 'integer' },
            recommendedChannel: { type: 'string' },
            recommendations: { type: 'array', items: { type: 'string' } },
            allocationNote: { type: 'string' },
          },
          required: ['summary', 'riskLevel', 'estimatedShelfLifeDays', 'recommendedChannel', 'recommendations', 'allocationNote'],
        },
      },
    });

    const rawJson = interaction.output_text?.trim();
    if (!rawJson) {
      res.status(502).json({ error: 'Gemini returned an empty response. Try the Simulated Engine option.' });
      return;
    }
    const parsed = JSON.parse(rawJson);
    const risk = computeShelfLifeRisk(remainingDays, profile?.baseShelfLifeDays ?? 10, cmp?.condition ?? 'optimal');
    res.json({
      summary: String(parsed.summary || ''),
      riskLevel: ['low', 'moderate', 'high', 'critical'].includes(parsed.riskLevel) ? parsed.riskLevel : risk.riskLevel,
      estimatedShelfLifeDays: Number.isFinite(Number(parsed.estimatedShelfLifeDays))
        ? Number(parsed.estimatedShelfLifeDays)
        : remainingDays,
      recommendedChannel: String(parsed.recommendedChannel || risk.channel),
      recommendations: Array.isArray(parsed.recommendations) ? parsed.recommendations.map(String).slice(0, 5) : [],
      allocationNote: String(parsed.allocationNote || ''),
      source: 'gemini',
      modelNote: 'Generated by Gemini (gemini-helium) on simulated demonstration telemetry.',
      generatedAt: new Date().toISOString(),
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unable to reach Gemini API.';
    res.status(502).json({
      error: `Gemini analysis unavailable: ${msg}`,
      canUseSimulated: true,
    });
  }
});

// Health endpoint
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'agrisaathi', aiConfigured: Boolean(aiClient) });
});

// --- Serve Vite in dev or built SPA in production ---
async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AgriSaathi server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
