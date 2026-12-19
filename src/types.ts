export type UserRole = 'customer' | 'admin';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  phone?: string;
  location?: string;
}

export interface CropStorageProfile {
  crop: string;
  category: 'vegetable' | 'fruit';
  minTempC: number;
  maxTempC: number;
  idealTempC: number;
  minHumidityPct: number;
  maxHumidityPct: number;
  idealHumidityPct: number;
  baseShelfLifeDays: number;
  ethyleneSensitive: boolean;
  notes: string;
}

export interface Product {
  id: string;
  name: string;
  category: 'vegetable' | 'fruit';
  pricePerUnit: number;
  originalPrice: number;
  unitLabel: string; // e.g., "1 kg", "500 g", "1 bunch", "1 pc"
  unitKgEquivalent: number;
  description: string;
  imageUrl?: string;
  imagePosition?: string;
  accentTone: string; // subtle botanical fallback card tint
  featuredGroup: 'featured_veg' | 'featured_fruit' | 'seasonal' | 'best_seller' | 'fresh_arrival';
  nutrition: {
    calories: string;
    fiber: string;
    vitamin: string;
    minerals: string;
  };
  cropKey: string; // matches CropStorageProfile.crop and ProduceBatch.crop
}

export interface Farmer {
  id: string;
  name: string;
  village: string;
  district: string;
  state: string;
  phone: string;
  primaryCrops: string[];
  farmSizeAcres: number;
  registeredAt: string;
  lat: number;
  lng: number;
}

export type RequestStatus = 'Pending' | 'Accepted' | 'Scheduled' | 'Collected' | 'Rejected';

export interface FarmerRequest {
  id: string;
  farmerId: string;
  farmerName: string;
  village: string;
  district: string;
  phone: string;
  crop: string;
  expectedQuantityKg: number;
  harvestReadinessDate: string; // YYYY-MM-DD
  harvestTime: string;
  qualityInfo: string;
  gradeEstimate: 'Grade A' | 'Grade B' | 'Grade C';
  status: RequestStatus;
  createdAt: string;
  rejectionReason?: string;
  collectionRefId?: string;
  assignedVehicleId?: string;
  collectionDate?: string;
  collectionOperator?: string;
}

export type CollectionStatus =
  | 'Scheduled'
  | 'Vehicle Assigned'
  | 'Collection Started'
  | 'Collected'
  | 'Received at Collection Centre';

export interface HarvestRecord {
  id: string;
  requestId: string;
  collectionRefId: string;
  farmerId: string;
  farmerName: string;
  village: string;
  district: string;
  crop: string;
  acceptedQuantityKg: number;
  collectedQuantityKg: number;
  harvestDate: string;
  scheduledDate: string;
  vehicleId?: string;
  operatorName?: string;
  status: CollectionStatus;
  batchId?: string;
  updatedAt: string;
}

export type InventoryStatus =
  | 'Fresh'
  | 'Available'
  | 'Reserved'
  | 'In Transit'
  | 'Expiring Soon'
  | 'Damaged'
  | 'Sold'
  | 'Discarded';

export interface BatchJourneyEvent {
  stage: string;
  timestamp: string;
  location: string;
  details: string;
  recordType: 'demonstration' | 'estimated';
}

export interface ProduceBatch {
  id: string; // e.g. AGR-TOM-2026-001
  crop: string;
  category: 'vegetable' | 'fruit';
  requestId?: string;
  farmerId: string;
  farmerName: string;
  village: string;
  district: string;
  collectionCentre: string;
  quantityReceivedKg: number;
  quantityAvailableKg: number;
  quantityReservedKg: number;
  quantityDamagedKg: number;
  qualityGrade: 'Grade A' | 'Grade B' | 'Grade C';
  maturityStage: 'Under-ripe' | 'Optimal' | 'Ripe' | 'Overripe';
  harvestDate: string;
  arrivalDate: string;
  expiryDate: string;
  warehouseId?: string;
  compartmentId?: string;
  status: InventoryStatus;
  journey: BatchJourneyEvent[];
}

export type VehicleStatus = 'On Time' | 'In Transit' | 'Loading' | 'Minor Delay' | 'Critical Delay' | 'Completed';

export interface Vehicle {
  id: string;
  registrationNumber: string; // e.g. TS09-AB-1234
  driverName: string;
  driverPhone: string;
  type: 'Refrigerated Van' | 'Insulated Truck' | 'Mini Reefer' | 'Crate Pickup';
  capacityKg: number;
  status: 'Available' | 'Assigned' | 'In Transit' | 'Maintenance';
}

export interface TransportEvent {
  timestamp: string;
  location: string;
  note: string;
  tempC?: number;
}

export interface TransportAssignment {
  id: string;
  vehicleId: string;
  vehicleNumber: string;
  driverName: string;
  driverPhone: string;
  batchId: string;
  crop: string;
  quantityKg: number;
  origin: string;
  originLat: number;
  originLng: number;
  destination: string;
  destLat: number;
  destLng: number;
  currentLat: number;
  currentLng: number;
  progressPct: number;
  distanceKm: number;
  distanceRemainingKm: number;
  departureTime: string;
  eta: string;
  estimatedDuration: string;
  tempC: number;
  status: VehicleStatus;
  delayReason?: string;
  events: TransportEvent[];
}

export interface Warehouse {
  id: string;
  name: string;
  city: string;
  district: string;
  totalCapacityKg: number;
  managerName: string;
  lat: number;
  lng: number;
}

export type StorageCondition = 'optimal' | 'moderate' | 'warning' | 'critical' | 'normal';

export interface StorageCompartment {
  id: string;
  warehouseId: string;
  warehouseName: string;
  name: string;
  crop: string;
  quantityKg: number;
  capacityKg: number;
  temperatureC: number;
  humidityPct: number;
  storageDurationDays: number;
  condition: StorageCondition;
  conditionReasons: string[];
  lastReadingAt: string;
}

export interface StorageReading {
  id: string;
  compartmentId: string;
  timestamp: string;
  temperatureC: number;
  humidityPct: number;
  condition: StorageCondition;
}

export interface StorageAlert {
  id: string;
  compartmentId: string;
  compartmentName: string;
  warehouseName: string;
  crop: string;
  severity: 'moderate' | 'warning' | 'critical';
  title: string;
  message: string;
  createdAt: string;
  acknowledged: boolean;
  correctiveAction?: string;
  acknowledgedAt?: string;
}

export type QualityClassification =
  | 'Healthy'
  | 'Overripe'
  | 'Under-ripe'
  | 'Bruised'
  | 'Pest-damaged'
  | 'Diseased/Rotten';

export interface QualityInspection {
  id: string;
  batchId: string;
  crop: string;
  inspectorName: string;
  inspectedAt: string;
  classification: QualityClassification;
  confidencePct: number;
  recommendedAction: string;
  allocationSplit: {
    freshRetailKg: number;
    processingKg: number;
    inspectionHoldKg: number;
    rejectedKg: number;
  };
  source: 'simulated_engine' | 'gemini';
}

export interface SpoilageAssessment {
  id: string;
  batchId: string;
  crop: string;
  remainingDays: number;
  riskLevel: 'low' | 'moderate' | 'high' | 'critical';
  riskScore: number; // 0-100 simulated
  recommendedChannel:
    | 'Fresh Retail'
    | 'Wholesale Market'
    | 'Food Processing'
    | 'Immediate Sale'
    | 'Continued Storage'
    | 'Safe Disposal';
  rationale: string;
  assessedAt: string;
  source: 'simulated_engine' | 'gemini';
}

export type OrderStatus =
  | 'Order Placed'
  | 'Order Confirmed'
  | 'Processing'
  | 'Packed'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Cancelled';

export interface OrderItem {
  productId: string;
  productName: string;
  cropKey: string;
  unitLabel: string;
  unitKgEquivalent: number;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface OrderBatchAllocation {
  orderId: string;
  productId: string;
  crop: string;
  batchId: string;
  farmerName: string;
  origin: string;
  allocatedKg: number;
  allocatedAt: string;
}

export interface OrderTimelineEntry {
  status: OrderStatus;
  timestamp: string;
  note: string;
}

export interface CustomerOrder {
  id: string;
  customerId: string;
  customerName: string;
  email: string;
  phone: string;
  address: string;
  deliverySlot: string;
  paymentMethod: 'UPI (Simulated)' | 'Card (Simulated)' | 'Cash on Delivery (Simulated)';
  paymentStatus: 'Simulated Paid' | 'Pending COD' | 'Refunded (Simulated)';
  items: OrderItem[];
  subtotal: number;
  discount: number;
  deliveryCharge: number;
  totalAmount: number;
  status: OrderStatus;
  createdAt: string;
  estimatedDelivery: string;
  assignedDriver?: string;
  allocations: OrderBatchAllocation[];
  timeline: OrderTimelineEntry[];
}

export interface LossRecord {
  id: string;
  batchId: string;
  crop: string;
  stage: 'Farm' | 'Collection' | 'Transit' | 'Warehouse' | 'Retail';
  warehouseName?: string;
  month: string; // e.g., "Dec 2026"
  receivedBasisKg: number;
  physicalLossKg: number;
  downgradedKg: number;
  rescuedKg: number;
  economicLossINR: number;
  reason: string;
  recordedAt: string;
}

export interface AppNotification {
  id: string;
  audience: 'admin' | 'customer';
  userId?: string;
  severity: 'info' | 'warning' | 'critical' | 'success';
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
  linkView?: string;
}

export interface AdminActivityLog {
  id: string;
  actor: string;
  action: string;
  entityType: string;
  entityId: string;
  timestamp: string;
}

export interface AiInsightResult {
  summary: string;
  riskLevel: 'low' | 'moderate' | 'high' | 'critical';
  estimatedShelfLifeDays: number;
  recommendedChannel: string;
  recommendations: string[];
  allocationNote: string;
  source: 'gemini' | 'simulated_engine';
  modelNote: string;
  generatedAt: string;
}

export interface PublicCatalogResponse {
  products: Product[];
  cropProfiles: CropStorageProfile[];
  batches: ProduceBatch[];
  warehouses: Warehouse[];
}

export interface AdminStateSnapshot {
  farmers: Farmer[];
  farmerRequests: FarmerRequest[];
  harvestRecords: HarvestRecord[];
  produceBatches: ProduceBatch[];
  vehicles: Vehicle[];
  transportAssignments: TransportAssignment[];
  warehouses: Warehouse[];
  storageCompartments: StorageCompartment[];
  storageReadings: StorageReading[];
  storageAlerts: StorageAlert[];
  cropStorageProfiles: CropStorageProfile[];
  qualityInspections: QualityInspection[];
  spoilageAssessments: SpoilageAssessment[];
  customerOrders: CustomerOrder[];
  lossRecords: LossRecord[];
  notifications: AppNotification[];
  activityLogs: AdminActivityLog[];
  products: Product[];
  aiConfigured: boolean;
}
